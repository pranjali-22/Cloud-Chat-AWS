export default function MessageDetail({ message, onBack }) {
  return (
    <div>
      <button onClick={onBack}>⬅ Back</button>

      <h2>Message Detail</h2>

      <p><strong>From:</strong> {message.sender}</p>
      <p><strong>To:</strong> {message.receiver}</p>
      <p><strong>Message:</strong> {message.content}</p>
      <p><strong>Date Sent:</strong> {message.date}</p>
      <p><strong>Expiry Date:</strong> {message.expiry}</p>
    </div>
  );
}