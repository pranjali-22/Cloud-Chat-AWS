import { messages } from "../data/messages";

export default function Sent({ user }) {
  const sentMessages = messages.filter(
    (msg) => msg.sender === user.username
  );

  return (
    <div>
      <h2>Sent</h2>

      {sentMessages.length === 0 ? (
        <p>No messages</p>
      ) : (
        sentMessages.map((msg, index) => (
          <div key={index}>
            <strong>To:</strong> {msg.receiver}
            <p>{msg.content}</p>
            <hr />
          </div>
        ))
      )}
    </div>
  );
}