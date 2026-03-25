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

// ── Resource names ────────────────────────────────────────────────────────────
const DYNAMODB_TABLE = "ghost_messages";
const S3_BUCKET      = "ghost-chat-media";

// ── AWS clients ───────────────────────────────────────────────────────────────
const dynamo = new DynamoDBClient({});
const kms    = new KMSClient({});
const s3     = new S3Client({});

// ── Helpers ───────────────────────────────────────────────────────────────────

/** AES-256-GCM decrypt for text. Returns plaintext string. */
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

/** AES-256-GCM decrypt for file. Expects [12-byte nonce][16-byte authTag][ciphertext] */
function decryptFile(encryptedBlob, dataKey) {
  const nonce      = encryptedBlob.subarray(0,  12);
  const authTag    = encryptedBlob.subarray(12, 28);
  const ciphertext = encryptedBlob.subarray(28);
  const decipher   = createDecipheriv("aes-256-gcm", dataKey, nonce);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/** Stream S3 body to a Buffer */
async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function resp(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
    body: JSON.stringify(body),
  };
}

// ── Handler ───────────────────────────────────────────────────────────────────

/**
 * GET /message/{id}
 *
 * Handles all three message types from post_send:
 *   type = "text"  → decrypts and returns content string
 *   type = "media" → fetches S3, decrypts, returns file_b64 + content_type
 *   type = "mixed" → does both, returns content + file_b64 + content_type
 *
 * Claim 1a : blocks access if content_expires_at has passed → 404
 * Claim 1b : returns 404 if KMS key has been deleted
 * Claim 4  : any DB, KMS, or S3 failure returns 503 — nothing leaked
 */
export const handler = async (event) => {
  try {
    const messageId = event.pathParameters?.id;
    if (!messageId) {
      return resp(400, { error: "message_id is required" });
    }

    // ── 1. Fetch metadata from DynamoDB ──────────────────────────────────────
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

    if (!item) {
      return resp(404, { error: "Not found" });
    }

    // ── 2. Claim 1a — expiry check ────────────────────────────────────────────
    const contentExpiresAt = Number(item.content_expires_at.N);
    const now              = Math.floor(Date.now() / 1000);

    if (now > contentExpiresAt) {
      return resp(404, { error: "Content has expired and been deleted" });
    }

    // ── 3. Claim 1b — decrypt KMS data key ───────────────────────────────────
    let plaintextKey;
    try {
      const kmsResp = await kms.send(new DecryptCommand({
        CiphertextBlob: Buffer.from(item.encrypted_key.S, "base64"),
        KeyId:          item.kms_key_id.S,
      }));
      plaintextKey = Buffer.from(kmsResp.Plaintext);
    } catch (kmsErr) {
      if (
        kmsErr.name === "NotFoundException"        ||
        kmsErr.name === "KMSInvalidStateException" ||
        kmsErr.name === "DisabledException"
      ) {
        return resp(404, { error: "Content key has been destroyed" });
      }
      console.error("[ERROR] KMS decrypt failed:", kmsErr);
      return resp(503, { error: "Service unavailable" });
    }

    const msgType = item.type?.S ?? "text";

    // ── 4. Decrypt text (if type is text or mixed) ────────────────────────────
    let plaintext = null;
    if ((msgType === "text" || msgType === "mixed") && item.ciphertext?.S) {
      plaintext = decryptText(
        item.ciphertext.S,
        item.nonce.S,
        item.auth_tag.S,
        plaintextKey
      );
    }

    // ── 5. Fetch + decrypt file (if type is media or mixed) ───────────────────
    let fileB64      = null;
    let contentType  = null;
    if ((msgType === "media" || msgType === "mixed") && item.s3_key?.S) {
      let encryptedBlob;
      try {
        const s3Resp = await s3.send(new GetObjectCommand({
          Bucket: S3_BUCKET,
          Key:    item.s3_key.S,
        }));
        encryptedBlob = await streamToBuffer(s3Resp.Body);
      } catch (s3Err) {
        if (s3Err.name === "NoSuchKey") {
          return resp(404, { error: "File has been deleted" });
        }
        console.error("[ERROR] S3 get failed:", s3Err);
        return resp(503, { error: "Service unavailable" });
      }

      const fileBuffer = decryptFile(encryptedBlob, plaintextKey);
      fileB64          = fileBuffer.toString("base64");
      contentType      = item.content_type?.S ?? "application/octet-stream";
    }

    // Zero out key immediately after all decryption is done
    plaintextKey.fill(0);

    // ── 6. Return ─────────────────────────────────────────────────────────────
    return resp(200, {
      message_id:   messageId,
      sender_id:    item.sender_id?.S   ?? null,
      receiver_id:  item.receiver_id?.S ?? null,
      type:         msgType,
      // text fields — null if media only
      content:      plaintext,
      // file fields — null if text only
      file_b64:     fileB64,
      content_type: contentType,
      // metadata
      created_at:   Number(item.created_at.N),
      expires_at:   contentExpiresAt,
    });

  } catch (err) {
    console.error("[ERROR] get_message:", err);
    return resp(503, { error: "Service unavailable" });
  }
};
