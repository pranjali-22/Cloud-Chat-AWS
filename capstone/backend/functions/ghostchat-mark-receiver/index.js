import { DynamoDBClient, UpdateItemCommand } from "@aws-sdk/client-dynamodb";

const REGION         = process.env.AWS_REGION || "us-east-1";
const DYNAMODB_TABLE = process.env.MESSAGES_TABLE || "ghost_messages";

const dynamo = new DynamoDBClient({ region: REGION });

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
    const messageId = event.pathParameters?.id;

    if (!messageId) {
      return resp(400, { error: "Message ID is required" });
    }

    await dynamo.send(new UpdateItemCommand({
      TableName: DYNAMODB_TABLE,
      Key: { message_id: { S: messageId } },
      UpdateExpression: "SET receiver_seen = :val",
      ExpressionAttributeValues: { ":val": { BOOL: true } },
      ConditionExpression: "attribute_exists(message_id)",
    }));

    return resp(200, { message_id: messageId, receiver_seen: true });

  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") {
      return resp(404, { error: "Message not found" });
    }
    console.error("[ERROR] mark-receiver:", err);
    return resp(503, { error: "Service unavailable" });
  }
};