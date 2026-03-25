export default function MessageDetail({ message, onBack }) {
  return (
    <div>
      <button onClick={onBack}>⬅ Back</button>

      <h2>Message Detail</h2>

      <p><strong>From:</strong> {message.sender_id}</p>
      <p><strong>To:</strong> {message.receiver_id}</p>
      <p><strong>Message:</strong> {message.content}</p>
      <p><strong>Created:</strong> {message.created_at}</p>
      <p><strong>Expires:</strong> {message.expires_at}</p>
      <p><strong>Type:</strong> {message.type}</p>
    </div>
  );
}