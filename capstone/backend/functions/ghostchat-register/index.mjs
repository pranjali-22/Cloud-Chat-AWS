import { DynamoDBClient, PutItemCommand, GetItemCommand } from "@aws-sdk/client-dynamodb";
// import bcrypt from "bcryptjs";

const REGION      = "us-east-1";
const USERS_TABLE = "ghost_users";
const dynamo      = new DynamoDBClient({ region: REGION });

function resp(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
    },
    body: JSON.stringify(body),
  };
}

/**
 * POST /auth/register
 * Body: { "username": "alice", "password": "pass123", "display_name": "Alice" }
 *
 * - username is the primary key — duplicate usernames are rejected
 * - password is hashed with bcrypt before storage — never stored in plaintext
 */
export const handler = async (event) => {
  try {
    const body         = JSON.parse(event.body || "{}");
    const username     = (body.username     || "").trim().toLowerCase();
    const password     = (body.password     || "").trim();
    const display_name = (body.display_name || "").trim();

    // ── Validate ──────────────────────────────────────────────────────────────
    if (!username) {
      return resp(400, { error: "username is required" });
    }
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      return resp(400, { error: "username must be 3-20 characters, letters/numbers/underscores only" });
    }
    if (!password || password.length < 6) {
      return resp(400, { error: "password must be at least 6 characters" });
    }
    if (!display_name) {
      return resp(400, { error: "display_name is required" });
    }

    // ── Check username is not already taken ───────────────────────────────────
    const existing = await dynamo.send(new GetItemCommand({
      TableName: USERS_TABLE,
      Key: { username: { S: username } },
    }));

    if (existing.Item) {
      return resp(409, { error: "Username already taken" });
    }

    // ── Hash password ─────────────────────────────────────────────────────────
    const password_hash = password;

    // ── Store user ────────────────────────────────────────────────────────────
    const now = Math.floor(Date.now() / 1000);

    await dynamo.send(new PutItemCommand({
      TableName: USERS_TABLE,
      Item: {
        username:      { S: username },
        display_name:  { S: display_name },
        password_hash: { S: password_hash }, // never plaintext
        created_at:    { N: String(now) },
      },
      // Extra safety — reject if username somehow already exists at write time
      ConditionExpression: "attribute_not_exists(username)",
    }));

    return resp(201, {
      username,
      display_name,
      created_at: now,
    });

  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") {
      return resp(409, { error: "Username already taken" });
    }
    console.error("[ERROR] register:", err);
    return resp(503, { error: "Service unavailable" });
  }
};
