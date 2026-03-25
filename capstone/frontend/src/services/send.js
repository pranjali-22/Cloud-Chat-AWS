const BASE_URL = "http://localhost:3001";

export async function sendMessage({ sender_id, receiver_id, content }) {
  const res = await fetch("http://localhost:3001/message", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender_id,
      receiver_id,
      content,
    }),
  });

  const data = await res.json();

  if (!res.ok) throw new Error(data.error || "Failed to send message");

  return data;
}