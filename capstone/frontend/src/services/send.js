const BASE_URL = "https://uxkun3pslj.execute-api.us-east-1.amazonaws.com/Prod";




export async function sendMessage({
  sender_id,
  receiver_id,
  content,
  file_b64,
  content_type,
}) {
  try {
    const body = {
      sender_id,
      receiver_id,
    };

    // optional fields
    if (content) body.content = content;
    if (file_b64) body.file_b64 = file_b64;
    if (content_type) body.content_type = content_type;

    const res = await fetch(`${BASE_URL}/message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Failed to send message");
    }

    return data;

  } catch (err) {
    throw err;
  }
}