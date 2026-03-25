import {
    DynamoDBClient,
    GetItemCommand,
} from "@aws-sdk/client-dynamodb";
import {
    KMSClient,
    DecryptCommand,
} from "@aws-sdk/client-kms";
import { createDecipheriv } from "crypto";

// ── Resource names ────────────────────────────────────────────────────────────
const DYNAMODB_TABLE = "ghost_messages";

// ── AWS clients ───────────────────────────────────────────────────────────────
const dynamo = new DynamoDBClient({});
const kms    = new KMSClient({});

// ── Helpers ───────────────────────────────────────────────────────────────────

/** AES-256-GCM decrypt. Returns plaintext string. */
function decryptContent(ciphertext, nonce, authTag, dataKey) {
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

function resp(statusCode, body) {
    return {
        statusCode,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    };
}

// ── Handler ───────────────────────────────────────────────────────────────────

/**
 * GET /message/{id}
 *
 * Claim 1a : blocks access if content_expires_at has passed → 404
 * Claim 1b : returns 404 if KMS key has been deleted
 * Claim 4  : any DB or KMS failure returns 503 — nothing is leaked
 */
export const handler = async (event) => {
    try {
        const messageId = event.pathParameters?.id;
        if (!messageId) {
            return resp(400, { error: "message_id is required" });
        }

        // Fetch record from DynamoDB
        let item;
        try {
            const result = await dynamo.send(new GetItemCommand({
                TableName: DYNAMODB_TABLE,
                Key: { message_id: { S: messageId } },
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

        // Claim 1a — application-layer expiry check before doing anything else
        const contentExpiresAt = Number(item.content_expires_at.N);
        const now              = Math.floor(Date.now() / 1000);

        if (now > contentExpiresAt) {
            return resp(404, { error: "Content has expired and been deleted" });
        }

        // Claim 1b — decrypt the data key via KMS
        let plaintextKey;
        try {
            const kmsResp = await kms.send(new DecryptCommand({
                CiphertextBlob: Buffer.from(item.encrypted_key.S, "base64"),
                KeyId:          item.kms_key_id.S,
            }));
            plaintextKey = Buffer.from(kmsResp.Plaintext);
        } catch (kmsErr) {
            // Key deleted or pending deletion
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

        // Decrypt the message
        const plaintext = decryptContent(
            item.ciphertext.S,
            item.nonce.S,
            item.auth_tag.S,
            plaintextKey
        );
        plaintextKey.fill(0); // zero out immediately

        return resp(200, {
            message_id:  messageId,
            sender_id:   item.sender_id?.S   ?? null,   // ← added
            receiver_id: item.receiver_id?.S ?? null,   // ← added
            content:     plaintext,
            created_at:  Number(item.created_at.N),
            expires_at:  contentExpiresAt,
            type:        item.type?.S ?? "text",
        });

    } catch (err) {
        // Claim 4 — catch-all, never leak internals
        console.error("[ERROR] get_message:", err);
        return resp(503, { error: "Service unavailable" });
    }
};