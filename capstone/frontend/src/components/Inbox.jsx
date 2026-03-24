import { messages } from "../data/messages";

export default function Inbox({ user }) {
  const inboxMessages = messages.filter(
    (msg) => msg.receiver === user.username
  );

  return (
    <div>
      <h2>Inbox</h2>

      {inboxMessages.length === 0 ? (
        <p>No messages</p>
      ) : (
        inboxMessages.map((msg, index) => (
          <div key={index}>
            <strong>From:</strong> {msg.sender}
            <p>{msg.content}</p>
            <hr />
          </div>
        ))
      )}
    </div>
  );
}