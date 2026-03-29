import {
  DynamoDBClient,
  PutItemCommand,
  GetItemCommand,
  UpdateItemCommand,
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
const REGION         = process.env.AWS_REGION || "us-east-1";
const DYNAMODB_TABLE = process.env.MESSAGES_TABLE || "ghost_messages";
const USERS_TABLE    = process.env.USERS_TABLE || "ghost_users";
const RATE_TABLE     = process.env.RATE_TABLE || "ghost_rate_limits";
const S3_BUCKET      = process.env.MEDIA_BUCKET;
const KMS_KEY_ALIAS  = process.env.KMS_KEY_ALIAS;

// ── Rate limit config ─────────────────────────────────────────────────────────
const RATE_LIMIT_MAX      = 10;   // max messages per window
const RATE_LIMIT_WINDOW_S = 3600; // 1 hour window in seconds

// ── AWS clients ───────────────────────────────────────────────────────────────
const dynamo = new DynamoDBClient({ region: REGION });
const kms    = new KMSClient({ region: REGION });
const s3     = new S3Client({ region: REGION });
const ssm    = new SSMClient({ region: REGION });

// ── Allowed MIME types ────────────────────────────────────────────────────────
const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/gif", "image/webp",
  "video/mp4", "video/quicktime",
  "application/pdf",
]);

// ── Helpers ───────────────────────────────────────────────────────────────────

let cachedSalt = null;
async function getRotatingSalt() {
  if (cachedSalt) return cachedSalt;
  const cmd = new GetParameterCommand({ Name: "/ghostchat/ip_salt", WithDecryption: true });
  const res = await ssm.send(cmd);
  cachedSalt = res.Parameter.Value;
  return cachedSalt;
}

async function hashIp(rawIp) {
  const salt = await getRotatingSalt();
  return createHash("sha256").update(`${rawIp}${salt}`).digest("hex");
}

/**
 * Rate limit by hashed IP using DynamoDB atomic counter.
 *
 * TRADEOFF: We rate limit by hashed IP, not by username, because we have
 * no auth tokens — anyone can claim any sender_id. This means users sharing
 * a NAT gateway or VPN exit node are treated as one sender and may hit the
 * limit unfairly. We deliberately sacrificed per-user fairness to preserve
 * sender anonymity — storing a username-based rate limit would create a
 * persistent activity log tied to identity, which contradicts the privacy
 * model of this system.
 *
 * Returns { allowed: bool, count: number, retryAfter: number }
 */
async function checkRateLimit(ipHash) {
  const now       = Math.floor(Date.now() / 1000);
  const windowKey = Math.floor(now / RATE_LIMIT_WINDOW_S); // changes every hour
  const pk        = `${ipHash}#${windowKey}`;
  const ttl       = now + RATE_LIMIT_WINDOW_S * 2; // keep record for 2 windows

  try {
    const result = await dynamo.send(new UpdateItemCommand({
      TableName: RATE_TABLE,
      Key: { pk: { S: pk } },
      UpdateExpression:          "ADD #count :one SET #ttl = if_not_exists(#ttl, :ttl)",
      ExpressionAttributeNames:  { "#count": "count", "#ttl": "ttl" },
      ExpressionAttributeValues: {
        ":one": { N: "1" },
        ":ttl": { N: String(ttl) },
      },
      ReturnValues: "ALL_NEW",
    }));

    const count = Number(result.Attributes.count.N);
    const retryAfter = RATE_LIMIT_WINDOW_S - (now % RATE_LIMIT_WINDOW_S);

    return {
      allowed:    count <= RATE_LIMIT_MAX,
      count,
      retryAfter, // seconds until window resets
    };
  } catch (err) {
    // If rate limit check fails, fail open — don't block legitimate traffic
    // due to a rate limit table outage
    console.error("[WARN] Rate limit check failed, failing open:", err);
    return { allowed: true, count: 0, retryAfter: 0 };
  }
}

async function verifyUserExists(username) {
  const result = await dynamo.send(new GetItemCommand({
    TableName: USERS_TABLE,
    Key: { username: { S: username } },
  }));
  return !!result.Item;
}

function encryptText(plaintext, dataKey) {
  const nonce     = randomBytes(12);
  const cipher    = createCipheriv("aes-256-gcm", dataKey, nonce);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag   = cipher.getAuthTag();
  return {
    nonce:      nonce.toString("base64"),
    ciphertext: encrypted.toString("base64"),
    authTag:    authTag.toString("base64"),
  };
}

function encryptFile(fileBuffer, dataKey) {
  const nonce     = randomBytes(12);
  const cipher    = createCipheriv("aes-256-gcm", dataKey, nonce);
  const encrypted = Buffer.concat([cipher.update(fileBuffer), cipher.final()]);
  const authTag   = cipher.getAuthTag();
  return Buffer.concat([nonce, authTag, encrypted]);
}

function formatTime(ts) {
  return new Date(ts * 1000).toISOString();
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

// ── Handler ───────────────────────────────────────────────────────────────────
export const handler = async (event) => {
  try {
    const body        = JSON.parse(event.body || "{}");
    const sender_id   = (body.sender_id   || "").trim().toLowerCase();
    const receiver_id = (body.receiver_id || "").trim().toLowerCase();
    const content     = (body.content     || "").trim();
    const fileB64     = body.file_b64     || null;
    const contentType = body.content_type || "application/octet-stream";

    // ── Validate input fields ─────────────────────────────────────────────────
    if (!sender_id) {
      return resp(400, { error: "sender_id is required" });
    }
    if (!/^[a-z0-9_]{3,20}$/.test(sender_id)) {
      return resp(400, { error: "sender_id must be 3-20 alphanumeric characters" });
    }
    if (!receiver_id) {
      return resp(400, { error: "receiver_id is required" });
    }
    if (!/^[a-z0-9_]{3,20}$/.test(receiver_id)) {
      return resp(400, { error: "receiver_id must be 3-20 alphanumeric characters" });
    }
    if (sender_id === receiver_id) {
      return resp(400, { error: "sender_id and receiver_id must be different" });
    }
    if (!content && !fileB64) {
      return resp(400, { error: "content or file_b64 is required" });
    }
    if (content && content.length > 2000) {
      return resp(400, { error: "content must be 2000 characters or fewer" });
    }
    if (fileB64 && Buffer.byteLength(fileB64, "base64") > 10 * 1024 * 1024) {
      return resp(413, { error: "File too large (max 10MB)" });
    }
    if (fileB64 && !ALLOWED_TYPES.has(contentType)) {
      return resp(415, { error: `Unsupported media type: ${contentType}` });
    }

    // ── Rate limit check ──────────────────────────────────────────────────────
    const rawIp  = event.requestContext?.identity?.sourceIp ?? "unknown";
    const ipHash = await hashIp(rawIp);

    const { allowed, count, retryAfter } = await checkRateLimit(ipHash);
    if (!allowed) {
      return {
        statusCode: 429,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Retry-After": String(retryAfter),
          "X-RateLimit-Limit":     String(RATE_LIMIT_MAX),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset":     String(Math.floor(Date.now() / 1000) + retryAfter),
        },
        body: JSON.stringify({
          error:       "Too many messages — rate limit exceeded",
          limit:       RATE_LIMIT_MAX,
          window:      "1 hour",
          retry_after: retryAfter,
        }),
      };
    }

    // ── Verify sender and receiver both exist ─────────────────────────────────
    const [senderExists, receiverExists] = await Promise.all([
      verifyUserExists(sender_id),
      verifyUserExists(receiver_id),
    ]);

    if (!senderExists)   return resp(403, { error: "Sender does not exist" });
    if (!receiverExists) return resp(404, { error: "Receiver does not exist" });

    // ── Shared setup ──────────────────────────────────────────────────────────
    const now        = Math.floor(Date.now() / 1000);
    const messageId  = randomUUID();
    const expires48h = now + 48 * 3600;

    // ── Determine type ────────────────────────────────────────────────────────
    const msgType = content && fileB64 ? "mixed" : fileB64 ? "media" : "text";

    // ── Generate one KMS data key for this message ────────────────────────────
    const kmsResp      = await kms.send(
      new GenerateDataKeyCommand({ KeyId: KMS_KEY_ALIAS, KeySpec: "AES_256" })
    );
    const plaintextKey = Buffer.from(kmsResp.Plaintext);
    const encryptedKey = Buffer.from(kmsResp.CiphertextBlob).toString("base64");
    const kmsKeyId     = kmsResp.KeyId;

    // ── Encrypt text (if provided) ────────────────────────────────────────────
    let nonce = null, ciphertext = null, authTag = null;
    if (content) {
      ({ nonce, ciphertext, authTag } = encryptText(content, plaintextKey));
    }

    // ── Encrypt + upload file (if provided) ───────────────────────────────────
    let s3Key    = null;
    let fileHash = null;
    if (fileB64) {
      const fileBuffer    = Buffer.from(fileB64, "base64");
      fileHash            = createHash("sha256").update(fileBuffer).digest("hex");
      const encryptedBlob = encryptFile(fileBuffer, plaintextKey);
      s3Key               = `media/${messageId}`;

      await s3.send(new PutObjectCommand({
        Bucket:      S3_BUCKET,
        Key:         s3Key,
        Body:        encryptedBlob,
        ContentType: "application/octet-stream",
        Metadata: {
          "expires-at":   String(expires48h),
          "content-type": contentType,
        },
      }));
    }

    // Zero out plaintext key — never persisted
    plaintextKey.fill(0);

    // ── Build DynamoDB item ───────────────────────────────────────────────────
    const item = {
      message_id:         { S: messageId },
      sender_id:          { S: sender_id },
      receiver_id:        { S: receiver_id },
      type:               { S: msgType },
      encrypted_key:      { S: encryptedKey },
      kms_key_id:         { S: kmsKeyId },
      ip_hash:            { S: ipHash },
      content_expires_at: { N: String(expires48h) },
      ttl:                { N: String(expires48h) },
      created_at:         { N: String(now) },
    };

    if (nonce)      item.nonce      = { S: nonce };
    if (ciphertext) item.ciphertext = { S: ciphertext };
    if (authTag)    item.auth_tag   = { S: authTag };

    if (s3Key)    item.s3_key       = { S: s3Key };
    if (fileHash) item.file_hash    = { S: fileHash };
    if (fileB64)  item.content_type = { S: contentType };
    if (fileB64)  item.file_size    = { N: String(Buffer.from(fileB64, "base64").byteLength) };

    await dynamo.send(new PutItemCommand({
      TableName: DYNAMODB_TABLE,
      Item:      item,
    }));

    // ── Response ──────────────────────────────────────────────────────────────
    return resp(201, {
      message_id:       messageId,
      sender_id,
      receiver_id,
      sender_seen: false,
      receiver_seen: false,
      type:             msgType,
      has_text:         !!content,
      has_file:         !!fileB64,
      expires_at:       expires48h,
      expires_at_human: formatTime(expires48h),
      rate_limit: {
        remaining: Math.max(0, RATE_LIMIT_MAX - count),
        limit:     RATE_LIMIT_MAX,
        window:    "1 hour",
      },
    });

  } catch (err) {
    console.error("[ERROR] post_send:", err);
    return resp(503, { error: "Service unavailable" });
  }
};