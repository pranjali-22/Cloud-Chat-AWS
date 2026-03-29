const { DynamoDBClient, PutItemCommand } = require("@aws-sdk/client-dynamodb");
const { randomUUID } = require("crypto");

const API = "https://uxkun3pslj.execute-api.us-east-1.amazonaws.com/Prod";

const SENDER   = "testuser_sender";
const RECEIVER = "testuser_receiver";
const PASSWORD = "testpass123";

const dynamo = new DynamoDBClient({ region: "us-east-1" });

// ── Helpers ───────────────────────────────────────────────────────────────────
async function register(username) {
  const res = await fetch(`${API}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username,
      password: PASSWORD,
      display_name: username,
    }),
  });
  return res;
}

async function sendMessage(sender_id, receiver_id, content) {
  const res = await fetch(`${API}/message`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sender_id, receiver_id, content }),
  });
  return res.json();
}

async function getMessage(messageId, user) {
  const res = await fetch(`${API}/message/${messageId}?user=${user}`);
  return { status: res.status, body: await res.json() };
}

async function listSent(user) {
  const res = await fetch(`${API}/messages/sent?user=${user}`);
  return res.json();
}

async function listReceived(user) {
  const res = await fetch(`${API}/messages/received?user=${user}`);
  return res.json();
}

// ── Tests ─────────────────────────────────────────────────────────────────────
describe("GhostChat Message Tests", () => {

  beforeAll(async () => {
    await register(SENDER);
    await register(RECEIVER);
  }, 15000);

  // ── Test 1: Send a message ─────────────────────────────────────────────────
  test("should send a text message successfully", async () => {
    const data = await sendMessage(SENDER, RECEIVER, "Hello from test!");

    expect(data.message_id).toBeDefined();
    expect(data.sender_id).toBe(SENDER);
    expect(data.receiver_id).toBe(RECEIVER);
    expect(data.has_text).toBe(true);
    expect(data.expires_at).toBeDefined();

    console.log(" Message sent:", data.message_id);
  }, 15000);

  // ── Test 2: Message appears in sent/received lists ─────────────────────────
  test("should appear in sender sent list and receiver received list", async () => {
    const data = await sendMessage(SENDER, RECEIVER, "List test message");
    const messageId = data.message_id;

    const sent = await listSent(SENDER);
    expect(sent.message_ids).toContain(messageId);
    console.log(" Found in sent list");

    const received = await listReceived(RECEIVER);
    expect(received.message_ids).toContain(messageId);
    console.log(" Found in received list");
  }, 15000);

  // ── Test 3: Message can be retrieved ──────────────────────────────────────
  test("should retrieve a sent message successfully", async () => {
    const sent = await sendMessage(SENDER, RECEIVER, "Retrieve me!");
    const messageId = sent.message_id;

    const { status, body } = await getMessage(messageId, SENDER);
    expect(status).toBe(200);
    expect(body.content).toBe("Retrieve me!");
    expect(body.sender_id).toBe(SENDER);
    expect(body.receiver_id).toBe(RECEIVER);
    console.log(" Message retrieved successfully");
  }, 15000);

  // ── Test 4: Unauthorized user cannot retrieve message ─────────────────────
  test("should return 403 if user is not sender or receiver", async () => {
    const sent = await sendMessage(SENDER, RECEIVER, "Secret message");
    const messageId = sent.message_id;

    const { status } = await getMessage(messageId, "randomuser");
    expect(status).toBe(403);
    console.log("Unauthorized access correctly blocked");
  }, 15000);

  // ── Test 5: Expiry field is set to 48 hours ────────────────────────────────
  test("should set expiry to ~48 hours from now", async () => {
    const data = await sendMessage(SENDER, RECEIVER, "Expiry check");

    const now     = Math.floor(Date.now() / 1000);
    const expires = data.expires_at;
    const diff    = expires - now;

    expect(diff).toBeGreaterThan(47 * 3600);
    expect(diff).toBeLessThan(49 * 3600);

    console.log(" Expiry set correctly:", data.expires_at_human);
  }, 15000);

  const { execSync } = require("child_process");
// Test 6: Message with file sent successfully
  test("should send a message with a file attachment", async () => {
    const tiny_png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const res = await fetch(`${API}/message`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sender_id:    SENDER,
        receiver_id:  RECEIVER,
        content_type: "image/png",
        file_b64:     tiny_png,
      }),
    });
    const data = await res.json();
    expect(res.status).toBe(201);
    expect(data.has_file).toBe(true);
    console.log("✅ File message sent:", data.message_id);
    const { status, body } = await getMessage(data.message_id, RECEIVER);
    expect(status).toBe(200);
    expect(body.file_b64).toBe(tiny_png);
    expect(body.content_type).toBe("image/png");
    console.log("✅ File retrieved and decrypted correctly");
  }, 20000);
test("should return 404 for a message that expired 49 hours ago", async () => {
  const messageId  = randomUUID();
  const now        = Math.floor(Date.now() / 1000);
  const expired49h = now - 49 * 3600;

  const item = {
    message_id:         { S: messageId },
    sender_id:          { S: SENDER },
    receiver_id:        { S: RECEIVER },
    type:               { S: "text" },
    encrypted_key:      { S: "fake_encrypted_key" },
    kms_key_id:         { S: "fake_kms_key_id" },
    ip_hash:            { S: "fake_ip_hash" },
    content_expires_at: { N: String(expired49h) },
    ttl:                { N: String(expired49h) },
    created_at:         { N: String(expired49h) },
    nonce:              { S: "fake_nonce" },
    ciphertext:         { S: "fake_ciphertext" },
    auth_tag:           { S: "fake_auth_tag" },
  };

  // Write to temp file to avoid PowerShell quote stripping
  const fs       = require("fs");
  const tempFile = "tests/temp_item.json";
  fs.writeFileSync(tempFile, JSON.stringify(item));

  execSync(
    `aws dynamodb put-item --table-name ghost_messages --region us-east-1 --item file://${tempFile}`,
    { stdio: "pipe" }
  );

  // Clean up temp file
  fs.unlinkSync(tempFile);

  console.log(" Inserted expired message:", messageId);

  const { status, body } = await getMessage(messageId, SENDER);
  expect(status).toBe(404);
  expect(body.error).toBe("Content has expired");
  console.log(" Expired message correctly blocked with 404");
}, 20000);


});

