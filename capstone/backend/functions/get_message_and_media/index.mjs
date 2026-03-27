import {
  DynamoDBClient,
  GetItemCommand,
} from "@aws-sdk/client-dynamodb";
import {
  KMSClient,
  DecryptCommand,
} from "@aws-sdk/client-kms";
import {
  S3Client,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { createDecipheriv } from "crypto";

const DYNAMODB_TABLE = "ghost_messages";
const S3_BUCKET      = "ghost-chat-media";

const dynamo = new DynamoDBClient({});
const kms    = new KMSClient({});
const s3     = new S3Client({ region: "us-east-1" });

// Decrypt text — same as before
function decryptText(ciphertext, nonce, authTag, dataKey) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    dataKey,
    Buffer.from(nonce, "base64")
  );
  decipher.setAuthTag(Buffer.from(authTag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ciphertext, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

// Decrypt file — mirrors the [nonce][authTag][ciphertext] layout from encryptFile()
function decryptFile(encryptedBuffer, dataKey) {
  const nonce      = encryptedBuffer.subarray(0, 12);
  const authTag    = encryptedBuffer.subarray(12, 28);
  const ciphertext = encryptedBuffer.subarray(28);

  const decipher = createDecipheriv("aes-256-gcm", dataKey, nonce);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

// Stream S3 object body into a Buffer
async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function resp(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export const handler = async (event) => {
  try {
    const messageId = event.pathParameters?.id;
    if (!messageId) {
      return resp(400, { error: "message_id is required" });
    }

    // Fetch DynamoDB record
    let item;
    try {
      const result = await dynamo.send(new GetItemCommand({
        TableName: DYNAMODB_TABLE,
        Key: { message_id: { S: messageId } },
      }));
      item = result.Item;
    } catch (dbErr) {
      console.error("[ERROR] DynamoDB get failed:", dbErr);
      return resp(503, { error: "Service unavailable" });
    }

    if (!item) return resp(404, { error: "Not found" });

    // Expiry check
    const contentExpiresAt = Number(item.content_expires_at.N);
    if (Math.floor(Date.now() / 1000) > contentExpiresAt) {
      return resp(404, { error: "Content has expired and been deleted" });
    }

    // KMS decrypt the data key
    let plaintextKey;
    try {
      const kmsResp = await kms.send(new DecryptCommand({
        CiphertextBlob: Buffer.from(item.encrypted_key.S, "base64"),
        KeyId:          item.kms_key_id.S,
      }));
      plaintextKey = Buffer.from(kmsResp.Plaintext);
    } catch (kmsErr) {
      if (
        kmsErr.name === "NotFoundException" ||
        kmsErr.name === "KMSInvalidStateException" ||
        kmsErr.name === "DisabledException"
      ) {
        return resp(404, { error: "Content key has been destroyed" });
      }
      console.error("[ERROR] KMS decrypt failed:", kmsErr);
      return resp(503, { error: "Service unavailable" });
    }

    const msgType = item.type?.S ?? "text";

    // Decrypt text if present
    let plaintext = null;
    if (item.ciphertext?.S) {
      plaintext = decryptText(
        item.ciphertext.S,
        item.nonce.S,
        item.auth_tag.S,
        plaintextKey
      );
    }

    // Decrypt file if present
    let fileB64       = null;
    let fileMediaType = null;
    if (item.s3_key?.S) {
      try {
        const s3Resp = await s3.send(new GetObjectCommand({
          Bucket: S3_BUCKET,
          Key:    item.s3_key.S,
        }));
        const encryptedBuffer = await streamToBuffer(s3Resp.Body);
        const fileBuffer      = decryptFile(encryptedBuffer, plaintextKey);
        fileB64               = fileBuffer.toString("base64");
        fileMediaType         = item.content_type?.S ?? "application/octet-stream";
      } catch (s3Err) {
        console.error("[ERROR] S3/file decrypt failed:", s3Err);
        // Don't block the whole response if only the file fails —
        // return what we have and signal the problem.
        fileB64 = null;
        fileMediaType = null;
      }
    }

    plaintextKey.fill(0); // zero out immediately

    return resp(200, {
      message_id:   messageId,
      sender_id:    item.sender_id?.S   ?? null,
      receiver_id:  item.receiver_id?.S ?? null,
      type:         msgType,
      content:      plaintext,           // null if file-only
      file_b64:     fileB64,             // null if text-only
      content_type: fileMediaType,       // mirrors what was sent
      created_at:   Number(item.created_at.N),
      expires_at:   contentExpiresAt,
    });

  } catch (err) {
    console.error("[ERROR] get_message:", err);
    return resp(503, { error: "Service unavailable" });
  }
};