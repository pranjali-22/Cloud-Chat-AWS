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

const REGION         = process.env.AWS_REGION || "us-east-1";
const DYNAMODB_TABLE = process.env.MESSAGES_TABLE || "ghost_messages";
const S3_BUCKET      = process.env.MEDIA_BUCKET;

const dynamo = new DynamoDBClient({ region: REGION });
const kms    = new KMSClient({ region: REGION });
const s3     = new S3Client({ region: REGION });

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

function decryptFile(encryptedBuffer, dataKey) {
  const nonce      = encryptedBuffer.subarray(0, 12);
  const authTag    = encryptedBuffer.subarray(12, 28);
  const ciphertext = encryptedBuffer.subarray(28);

  const decipher = createDecipheriv("aes-256-gcm", dataKey, nonce);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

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
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Access-Control-Allow-Methods": "OPTIONS,POST,GET",
    },
    body: JSON.stringify(body),
  };
}

export const handler = async (event) => {
  try {
    const messageId = event.pathParameters?.id;
    if (!messageId) {
      return resp(400, { error: "message_id is required" });
    }

    // ── Fetch DynamoDB record ────────────────────────────────────────────────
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

    if (!item) return resp(404, { error: "Message not found" });

    // ── Expiry check ─────────────────────────────────────────────────────────
    const contentExpiresAt = Number(item.ttl?.N ?? item.content_expires_at?.N ?? 0);
    if (Math.floor(Date.now() / 1000) > contentExpiresAt) {
      return resp(404, { error: "Content has expired" });
    }

    // ── Auth check — caller must be sender or receiver ────────────────────────
    const requestingUser = event.queryStringParameters?.user;
    if (!requestingUser) {
      return resp(400, { error: "user query parameter is required" });
    }
    const senderId   = item.sender_id?.S;
    const receiverId = item.receiver_id?.S;
    if (requestingUser !== senderId && requestingUser !== receiverId) {
      return resp(403, { error: "Forbidden" });
    }

    // ── KMS decrypt the data key ──────────────────────────────────────────────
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

    // ── Decrypt text if present ───────────────────────────────────────────────
    let plaintext = null;
    if (item.ciphertext?.S) {
      try {
        plaintext = decryptText(
          item.ciphertext.S,
          item.nonce.S,
          item.auth_tag.S,
          plaintextKey
        );
      } catch (decErr) {
        console.error("[ERROR] Text decrypt failed:", decErr);
        return resp(503, { error: "Failed to decrypt message content" });
      }
    }

    // ── Decrypt file if present ───────────────────────────────────────────────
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
        // Return text portion if available, signal file failure
        fileB64       = null;
        fileMediaType = null;
      }
    }

    // ── Zero out plaintext key immediately ────────────────────────────────────
    plaintextKey.fill(0);

    return resp(200, {
      message_id:   messageId,
      sender_id:    senderId   ?? null,
      receiver_id:  receiverId ?? null,
      type:         msgType,
      content:      plaintext,
      file_b64:     fileB64,
      content_type: fileMediaType,
      created_at:   Number(item.created_at.N),
      expires_at:   contentExpiresAt,
      receiver_seen: item.receiver_seen?.BOOL ?? false,
  sender_seen:   item.sender_seen?.BOOL   ?? false,
    });

  } catch (err) {
    console.error("[ERROR] get_message:", err);
    return resp(503, { error: "Service unavailable" });
  }
};