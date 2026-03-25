import {
    DynamoDBClient,
    PutItemCommand,
} from "@aws-sdk/client-dynamodb";
import {
    KMSClient,
    GenerateDataKeyCommand,
} from "@aws-sdk/client-kms";
import {
    SSMClient,
    GetParameterCommand,
} from "@aws-sdk/client-ssm";
import { createCipheriv, randomBytes, createHash } from "crypto";
import { randomUUID } from "crypto";

// ── Resource names ────────────────────────────────────────────────────────────
const DYNAMODB_TABLE = "ghost_messages";
const KMS_KEY_ALIAS = "arn:aws:kms:us-east-1:460003211740:key/29fea248-15ff-4d20-8507-73dc7f3b6f82";

// ── AWS clients ───────────────────────────────────────────────────────────────
const REGION = "us-east-1";

const dynamo = new DynamoDBClient({ region: REGION });
const kms    = new KMSClient({ region: REGION });
const ssm    = new SSMClient({ region: REGION });

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Fetch daily-rotated salt from Parameter Store (Claim 5) */
async function getRotatingSalt() {
    const cmd  = new GetParameterCommand({ Name: "/ghostchat/ip_salt", WithDecryption: true });
    const resp = await ssm.send(cmd);
    return resp.Parameter.Value;
}

/** One-way hash of caller IP — never store plaintext (Claim 5) */
async function hashIp(rawIp) {
    const salt = await getRotatingSalt();
    return createHash("sha256").update(`${rawIp}${salt}`).digest("hex");
}

/** AES-256-GCM encrypt. Returns { nonce, ciphertext, authTag } as base64 strings */
function encryptContent(plaintext, dataKey) {
    const nonce  = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", dataKey, nonce);
    const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const authTag   = cipher.getAuthTag();
    return {
        nonce:      nonce.toString("base64"),
        ciphertext: encrypted.toString("base64"),
        authTag:    authTag.toString("base64"),
    };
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
 * POST /message
 * Body: { "sender_id": "<id>", "receiver_id": "<id>", "content": "<text>" }
 *
 * Claim 1a : content_expires_at = now + 48 h
 * Claim 1b : unique KMS data key per message; encrypted key stored, plaintext discarded
 * Claim 3  : expires_at (DynamoDB TTL) = now + 7 days
 * Claim 5  : raw IP never stored — only its SHA-256 hash
 */
export const handler = async (event) => {
    try {
        const body        = JSON.parse(event.body || "{}");
        const content     = (body.content     || "").trim();
        const sender_id   = (body.sender_id   || "").trim();   // ← added
        const receiver_id = (body.receiver_id || "").trim();   // ← added

        // ── Validate required fields ───────────────────────────────────────────────
        if (!content) {
            return resp(400, { error: "content is required" });
        }
        if (!sender_id) {
            return resp(400, { error: "sender_id is required" });
        }
        if (!receiver_id) {
            return resp(400, { error: "receiver_id is required" });
        }
        if (sender_id === receiver_id) {
            return resp(400, { error: "sender_id and receiver_id must be different" });
        }

        // Claim 5 — hash the caller IP
        const rawIp  = event.requestContext?.identity?.sourceIp ?? "unknown";
        const ipHash = await hashIp(rawIp);

        // Claim 1b — generate a per-message AES-256 data key via KMS
        const kmsResp = await kms.send(
            new GenerateDataKeyCommand({ KeyId: KMS_KEY_ALIAS, KeySpec: "AES_256" })
        );
        const plaintextKey = Buffer.from(kmsResp.Plaintext); // used once, then cleared
        const encryptedKey = Buffer.from(kmsResp.CiphertextBlob).toString("base64");
        const kmsKeyId     = kmsResp.KeyId;

        // Encrypt the message content
        const { nonce, ciphertext, authTag } = encryptContent(content, plaintextKey);
        plaintextKey.fill(0); // zero out — never persisted

        const now        = Math.floor(Date.now() / 1000);
        const messageId  = randomUUID();
        const expires48h = now + 48 * 3600;
        const expires7d  = now + 7  * 86400;

        // Persist to DynamoDB
        await dynamo.send(new PutItemCommand({
            TableName: DYNAMODB_TABLE,
            Item: {
                message_id:         { S: messageId },
                sender_id:          { S: sender_id },           // ← added
                receiver_id:        { S: receiver_id },         // ← added
                nonce:              { S: nonce },
                ciphertext:         { S: ciphertext },
                auth_tag:           { S: authTag },
                encrypted_key:      { S: encryptedKey },
                kms_key_id:         { S: kmsKeyId },
                ip_hash:            { S: ipHash },              // Claim 5
                content_expires_at: { N: String(expires48h) }, // Claim 1a
                expires_at:         { N: String(expires7d) },  // Claim 3 — DynamoDB TTL field
                created_at:         { N: String(now) },
                type:               { S: "text" },
            },
        }));

        return resp(201, {
            message_id:       messageId,
            sender_id,                                        // ← added
            receiver_id,                                      // ← added
            expires_at:       expires48h,
            expires_at_human: formatTime(expires48h),
        });

    } catch (err) {
        // Claim 4 — never leak internal details
        console.error("[ERROR] post_message:", err);
        return resp(503, { error: "Service unavailable" });
    }
};