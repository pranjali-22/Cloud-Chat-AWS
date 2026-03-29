import { BASE_URL } from "./config.js";

// Get received message IDs
export async function getReceivedMessages(user) {

    console.log(user)
    const res = await fetch(`${BASE_URL}/messages/received?user=${user}`);
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Failed to fetch received");
    return data.message_ids;
}

// Get sent message IDs
export async function getSentMessages(user) {
    console.log(user);
    const res = await fetch(`${BASE_URL}/messages/sent?user=${user}`);
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Failed to fetch sent");
    return data.message_ids;
}

export async function getMessageById(id,user) {
    const res = await fetch(`${BASE_URL}/message/${id}?user=${user}`);
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Failed to fetch message");
    return data;
}

export async function markMessageSeenBySender(messageId) {
    const response = await fetch(
        `${BASE_URL}/message/mark/sender/${messageId}`,
        {
            method: "POST",
        }
    );

    if (!response.ok) {
        throw new Error(`Failed to mark message as seen: ${response.status}`);
    }

    return response.json();
}

export async function markMessageSeenByReceiver(messageId) {
    const response = await fetch(
        `${BASE_URL}/message/mark/receiver/${messageId}`,
        {
            method: "POST",
        }
    );

    if (!response.ok) {
        throw new Error(`Failed to mark message as seen: ${response.status}`);
    }

    return response.json();
}