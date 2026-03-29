import { DynamoDBClient, QueryCommand } from "@aws-sdk/client-dynamodb";

const REGION = process.env.AWS_REGION || "us-east-1";
const DYNAMODB_TABLE = process.env.MESSAGES_TABLE || "ghost_messages";
const GSI_NAME       = "receiver_id-index";           // ← fixed: was "receiver_id"
const dynamo         = new DynamoDBClient({ region: REGION });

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

/**
 * GET /messages/received?user={username}
 *
 * Returns list of active message_ids where receiver_id = username
 * Requires GSI: receiver_id-index (partition key: receiver_id, sort key: created_at)
 */
export const handler = async (event) => {
  try {
    const username = event.queryStringParameters?.user;

    if (!username) {
      return resp(400, { error: "user query parameter is required" });
    }

    const now = Math.floor(Date.now() / 1000);

    let result;
    try {
      result = await dynamo.send(new QueryCommand({
        TableName:                 DYNAMODB_TABLE,
        IndexName:                 GSI_NAME,
        KeyConditionExpression:    "receiver_id = :uid",  // ← fixed: was "receiver_id-index = :uid"
        FilterExpression:          "content_expires_at > :now",
        ProjectionExpression:      "message_id",
        ExpressionAttributeValues: {
          ":uid": { S: username },
          ":now": { N: String(now) },
        },
      }));
    } catch (dbErr) {
      console.error("[ERROR] DynamoDB query failed:", dbErr);
      return resp(503, { error: "Service unavailable" });
    }

    const messageIds = (result.Items ?? []).map((item) => item.message_id.S);

    return resp(200, {
      user:        username,
      type:        "received",
      message_ids: messageIds,
      count:       messageIds.length,
    });

  } catch (err) {
    console.error("[ERROR] list_received:", err);
    return resp(503, { error: "Service unavailable" });
  }
};
