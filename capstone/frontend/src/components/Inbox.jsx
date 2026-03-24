import { useState } from "react";
import { messages } from "../data/messages";
import MessageDetail from "./MessageDetail";

export default function Inbox({ user }) {
  const [selectedMessage, setSelectedMessage] = useState(null);

  const inboxMessages = messages.filter(
    (msg) => msg.receiver === user.username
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
      <h2>Inbox</h2>

      {inboxMessages.map((msg) => (
        <div
          key={msg.id}
          onClick={() => setSelectedMessage(msg)}
          style={{ cursor: "pointer", border: "1px solid black", margin: "5px" }}
        >
          <strong>From:</strong> {msg.sender}
          <p>{msg.content}</p>
        </div>
      ))}
    </div>
  );
}