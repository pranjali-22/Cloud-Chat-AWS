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

/**
 * AES-256-GCM decrypt.
 * Expects blob layout: [12-byte nonce][16-byte authTag][ciphertext]
 * This matches exactly what post_upload stores.
 */
function decryptFile(encryptedBlob, dataKey) {
    const nonce      = encryptedBlob.subarray(0,  12);
    const authTag    = encryptedBlob.subarray(12, 28);
    const ciphertext = encryptedBlob.subarray(28);

    const decipher = createDecipheriv("aes-256-gcm", dataKey, nonce);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/** Stream S3 body to a Buffer */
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

// ── Handler ───────────────────────────────────────────────────────────────────

/**
 * GET /media/{id}
 *
 * Claim 1a : blocks access if content_expires_at has passed → 404
 * Claim 1b : returns 404 if KMS key has been deleted or is pending deletion
 * Claim 4  : any DB, KMS, or S3 failure returns 503 — nothing is leaked
 */
export const handler = async (event) => {
    try {
        const fileId = event.pathParameters?.id;
        if (!fileId) {
            return resp(400, { error: "file_id is required" });
        }

        // ── 1. Fetch metadata from DynamoDB ──────────────────────────────────────
        let item;
        try {
            const result = await dynamo.send(new GetItemCommand({
                TableName: DYNAMODB_TABLE,
                Key: { message_id: { S: fileId } },
            }));
            item = result.Item;
        } catch (dbErr) {
            // Claim 4 — DB failure → block, return 503
            console.error("[ERROR] DynamoDB get failed:", dbErr);
            return resp(503, { error: "Service unavailable" });
        }

        if (!item) {
            return resp(404, { error: "Not found" });
        }

        if (item.type?.S !== "media") {
            return resp(404, { error: "Not found" });
        }

        // ── 2. Claim 1a — application-layer expiry check ─────────────────────────
        const contentExpiresAt = Number(item.content_expires_at.N);
        const now              = Math.floor(Date.now() / 1000);

        if (now > contentExpiresAt) {
            // Return 404 even if S3 object still physically exists
            return resp(404, { error: "Content has expired and been deleted" });
        }

        // ── 3. Claim 1b — decrypt the data key via KMS ───────────────────────────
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

        // ── 4. Fetch encrypted blob from S3 ──────────────────────────────────────
        let encryptedBlob;
        try {
            const s3Resp = await s3.send(new GetObjectCommand({
                Bucket: S3_BUCKET,
                Key:    item.s3_key.S,
            }));
            encryptedBlob = await streamToBuffer(s3Resp.Body);
        } catch (s3Err) {
            if (s3Err.name === "NoSuchKey") {
                // S3 lifecycle may have already removed the object
                return resp(404, { error: "Content has been deleted" });
            }
            console.error("[ERROR] S3 get failed:", s3Err);
            return resp(503, { error: "Service unavailable" });
        }

        // ── 5. Decrypt the file ───────────────────────────────────────────────────
        const fileBuffer = decryptFile(encryptedBlob, plaintextKey);
        plaintextKey.fill(0); // zero out immediately after use

        const contentType = item.content_type?.S ?? "application/octet-stream";

        // Return base64-encoded binary — API Gateway binary passthrough required
        return {
            statusCode: 200,
            headers: {
                "Content-Type":  contentType,
                "X-Expires-At":  String(contentExpiresAt),
                "X-Sender-Id":   item.sender_id?.S   ?? "",   // ← added
                "X-Receiver-Id": item.receiver_id?.S ?? "",   // ← added
                "Cache-Control": "no-store, no-cache, must-revalidate",
            },
            body:            fileBuffer.toString("base64"),
            isBase64Encoded: true,
        };

    } catch (err) {
        // Claim 4 — catch-all, never leak internals
        console.error("[ERROR] get_media:", err);
        return resp(503, { error: "Service unavailable" });
    }
};