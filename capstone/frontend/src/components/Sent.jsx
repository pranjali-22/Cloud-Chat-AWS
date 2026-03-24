import { useState } from "react";
import { messages } from "../data/messages";
import MessageDetail from "./MessageDetail";

export default function Sent({ user }) {
  const [selectedMessage, setSelectedMessage] = useState(null);

  const sentMessages = messages.filter(
    (msg) => msg.sender === user.username
  );

  if (selectedMessage) {
    return (
      <MessageDetail
        message={selectedMessage}
        onBack={() => setSelectedMessage(null)}
      />
    );
  }

  return (
    <div>
      <h2>Sent</h2>

      {sentMessages.map((msg) => (
        <div
          key={msg.id}
          onClick={() => setSelectedMessage(msg)}
          style={{ cursor: "pointer", border: "1px solid black", margin: "5px" }}
        >
          <strong>To:</strong> {msg.receiver}
          <p>{msg.content}</p>
        </div>
      ))}
    </div>
  );
}