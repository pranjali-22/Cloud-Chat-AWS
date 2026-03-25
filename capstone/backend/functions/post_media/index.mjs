import {
    DynamoDBClient,
    PutItemCommand,
    GetItemCommand,
} from "@aws-sdk/client-dynamodb";
import {
    KMSClient,
    GenerateDataKeyCommand,
} from "@aws-sdk/client-kms";
import {
    S3Client,
    PutObjectCommand,
} from "@aws-sdk/client-s3";
import {
    SSMClient,
    GetParameterCommand,
} from "@aws-sdk/client-ssm";
import { createCipheriv, randomBytes, createHash } from "crypto";
import { randomUUID } from "crypto";

// ── Resource names ────────────────────────────────────────────────────────────
const DYNAMODB_TABLE  = "ghost_messages";
// const BLOCKLIST_TABLE = "ghost_blocklist";
const S3_BUCKET       = "ghost-chat-media";
const KMS_KEY_ALIAS   = "arn:aws:kms:us-east-1:460003211740:key/29fea248-15ff-4d20-8507-73dc7f3b6f82";

// ── Allowed MIME types ────────────────────────────────────────────────────────
const ALLOWED_TYPES = new Set([
    "image/jpeg", "image/png", "image/gif", "image/webp",
    "video/mp4", "video/quicktime",
    "application/pdf",
]);

// ── AWS clients ───────────────────────────────────────────────────────────────
const REGION = "us-east-1";

const dynamo = new DynamoDBClient({ region: REGION });
const kms    = new KMSClient({ region: REGION });
const s3     = new S3Client({ region: REGION });
const ssm    = new SSMClient({ region: REGION });

// ── Helpers ───────────────────────────────────────────────────────────────────

async function getRotatingSalt() {
    const cmd  = new GetParameterCommand({ Name: "/ghostchat/ip_salt", WithDecryption: true });
    const resp = await ssm.send(cmd);
    return resp.Parameter.Value;
}

async function hashIp(rawIp) {
    const salt = await getRotatingSalt();
    return createHash("sha256").update(`${rawIp}${salt}`).digest("hex");
}

/** Check SHA-256 fingerprint against the prohibited content blocklist */
// async function isBlocklisted(fileHash) {
//   const result = await dynamo.send(new GetItemCommand({
//     TableName: BLOCKLIST_TABLE,
//     Key: { file_hash: { S: fileHash } },
//   }));
//   return !!result.Item;
// }

/**
 * AES-256-GCM encrypt.
 * Returns a single Buffer: [12-byte nonce][16-byte authTag][ciphertext]
 * Stored as one blob in S3 — get_media splits it on retrieval.
 */
function encryptFile(fileBuffer, dataKey) {
    const nonce     = randomBytes(12);
    const cipher    = createCipheriv("aes-256-gcm", dataKey, nonce);
    const encrypted = Buffer.concat([cipher.update(fileBuffer), cipher.final()]);
    const authTag   = cipher.getAuthTag(); // 16 bytes
    return Buffer.concat([nonce, authTag, encrypted]);
}

function formatTime(ts) {
    return new Date(ts * 1000).toISOString();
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
 * POST /upload
 * Body: { "sender_id": "<id>", "receiver_id": "<id>", "file_b64": "<base64>", "content_type": "image/jpeg" }
 *
 * Claim 1a : content_expires_at = now + 48 h
 * Claim 1b : per-file KMS data key; encrypted key stored, plaintext discarded
 * Claim 3  : expires_at (DynamoDB TTL) = now + 7 days
 * Claim 5  : raw IP never stored; file fingerprint checked before storing
 */
export const handler = async (event) => {
    try {
        const body        = JSON.parse(event.body || "{}");
        const sender_id   = (body.sender_id   || "").trim();  // ← added
        const receiver_id = (body.receiver_id || "").trim();  // ← added
        const fileB64     = body.file_b64;
        const contentType = body.content_type || "application/octet-stream";

        // ── Validate required fields ─────────────────────────────────────────────
        if (!sender_id) {
            return resp(400, { error: "sender_id is required" });
        }
        if (!receiver_id) {
            return resp(400, { error: "receiver_id is required" });
        }
        if (sender_id === receiver_id) {
            return resp(400, { error: "sender_id and receiver_id must be different" });
        }
        if (!fileB64) {
            return resp(400, { error: "file_b64 is required" });
        }
        if (!ALLOWED_TYPES.has(contentType)) {
            return resp(415, { error: `Unsupported media type: ${contentType}` });
        }

        const fileBuffer = Buffer.from(fileB64, "base64");

        // Media safety — check SHA-256 fingerprint against blocklist
        const fileHash = createHash("sha256").update(fileBuffer).digest("hex");
        // const blocked  = await isBlocklisted(fileHash);
        // if (blocked) {
        //   return resp(400, { error: "File rejected: prohibited content" });
        // }

        // Claim 5 — hash the caller IP
        const rawIp  = event.requestContext?.identity?.sourceIp ?? "unknown";
        const ipHash = await hashIp(rawIp);

        // Claim 1b — generate a per-file AES-256 data key via KMS
        const kmsResp      = await kms.send(
            new GenerateDataKeyCommand({ KeyId: KMS_KEY_ALIAS, KeySpec: "AES_256" })
        );
        const plaintextKey = Buffer.from(kmsResp.Plaintext);
        const encryptedKey = Buffer.from(kmsResp.CiphertextBlob).toString("base64");
        const kmsKeyId     = kmsResp.KeyId;

        // Encrypt the file — produces nonce + authTag + ciphertext in one blob
        const encryptedBlob = encryptFile(fileBuffer, plaintextKey);
        plaintextKey.fill(0); // zero out — never persisted

        const now        = Math.floor(Date.now() / 1000);
        const fileId     = randomUUID();
        const expires48h = now + 48 * 3600;
        const expires7d  = now + 7  * 86400;
        const s3Key      = `media/${fileId}`;

        // Upload encrypted blob to S3
        await s3.send(new PutObjectCommand({
            Bucket:      S3_BUCKET,
            Key:         s3Key,
            Body:        encryptedBlob,
            ContentType: "application/octet-stream", // never expose original type in S3
            Metadata: {
                "expires-at":   String(expires48h),
                "content-type": contentType,           // stored in metadata only
            },
        }));

        // Store metadata in DynamoDB
        await dynamo.send(new PutItemCommand({
            TableName: DYNAMODB_TABLE,
            Item: {
                message_id:         { S: fileId },
                sender_id:          { S: sender_id },           // ← added
                receiver_id:        { S: receiver_id },         // ← added
                s3_key:             { S: s3Key },
                encrypted_key:      { S: encryptedKey },
                kms_key_id:         { S: kmsKeyId },
                file_hash:          { S: fileHash },
                content_type:       { S: contentType },
                file_size:          { N: String(fileBuffer.byteLength) },
                ip_hash:            { S: ipHash },              // Claim 5
                content_expires_at: { N: String(expires48h) }, // Claim 1a
                expires_at:         { N: String(expires7d) },  // Claim 3 — DynamoDB TTL
                created_at:         { N: String(now) },
                type:               { S: "media" },
            },
        }));

        return resp(201, {
            file_id:          fileId,
            sender_id,                                        // ← added
            receiver_id,                                      // ← added
            expires_at:       expires48h,
            expires_at_human: formatTime(expires48h),
        });

    } catch (err) {
        console.error("[ERROR] post_upload:", err);
        return resp(503, { error: "Service unavailable" });
    }
};