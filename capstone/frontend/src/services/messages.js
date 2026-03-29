const BASE_URL = "https://uxkun3pslj.execute-api.us-east-1.amazonaws.com/Prod";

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

// Get full message details
// services/auth.js
export async function isUserExists(username) {
    const res = await fetch(`${BASE_URL}/user/exists?username=${username}`);
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Failed to check user");
    return data.exists; // must return the boolean directly
}