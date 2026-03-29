import { DynamoDBClient, GetItemCommand } from "@aws-sdk/client-dynamodb";

const REGION      = process.env.AWS_REGION || "us-east-1";
const USERS_TABLE = process.env.USERS_TABLE || "ghost_users";

const dynamo = new DynamoDBClient({ region: REGION });

function resp(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Access-Control-Allow-Methods": "OPTIONS,GET",
    },
    body: JSON.stringify(body),
  };
}

export const handler = async (event) => {
  try {
    const username = (event.queryStringParameters?.username || "").trim().toLowerCase();

    if (!username) {
      return resp(400, { error: "username query parameter is required" });
    }

    const result = await dynamo.send(new GetItemCommand({
      TableName: USERS_TABLE,
      Key: { username: { S: username } },
    }));

    return resp(200, { username, exists: !!result.Item });

  } catch (err) {
    console.error("[ERROR] get_user_exists:", err);
    return resp(503, { error: "Service unavailable" });
  }
};
