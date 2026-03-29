import { DynamoDBClient, GetItemCommand } from "@aws-sdk/client-dynamodb";
import { scryptSync } from "crypto"; // <-- Using built-in Node.js crypto!

const REGION = process.env.AWS_REGION || "us-east-1";
const USERS_TABLE = process.env.USERS_TABLE || "ghost_users";
const dynamo      = new DynamoDBClient({ region: REGION });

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
    const body     = JSON.parse(event.body || "{}");
    const username = (body.username || "").trim().toLowerCase();
    const password = (body.password || "").trim();

    // Validate
    if (!username || !password) {
      return resp(400, { error: "username and password are required" });
    }

    // Get user
    const result = await dynamo.send(new GetItemCommand({
      TableName: USERS_TABLE,
      Key: { username: { S: username } },
    }));

    const item = result.Item;

    if (!item) {
      return resp(401, { error: "Invalid username or password" });
    }

    // ── Compare hashed passwords natively (CLAIM 5: USER PRIVACY) ─────────────
    // Extract the salt and the stored hash from the database string
    const [salt, storedKey] = item.password_hash.S.split(":");
    
    // Hash the incoming password with the exact same salt
    const derivedKey = scryptSync(password, salt, 64).toString("hex");
    
    // If they don't match, the password was wrong
    if (derivedKey !== storedKey) {
      return resp(401, { error: "Invalid username or password" });
    }

    // Success
    return resp(200, {
      username:     item.username.S,
      display_name: item.display_name.S,
      created_at:   Number(item.created_at.N),
    });

  } catch (err) {
    console.error("[ERROR] login:", err);
    return resp(503, { error: "Service unavailable" });
  }
};