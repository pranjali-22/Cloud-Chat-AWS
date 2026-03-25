import { useEffect, useState } from "react";
import { getSentMessages, getMessageById } from "../services/messages";
import MessageDetail from "./MessageDetail";

export default function Sent({ user }) {
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    async function fetchSent() {
      try {
        const ids = await getSentMessages(user.username);

        const fullMessages = await Promise.all(
            ids.map((id) => getMessageById(id))
        );

        setMessages(fullMessages);
      } catch (err) {
        console.error(err);
      }
    }

    fetchSent();
  }, [user]);

  if (selected) {
    return (
        <MessageDetail
            message={selected}
            onBack={() => setSelected(null)}
        />
    );
  }

  return (
      <div>
        <h2>Sent</h2>

        {messages.map((msg) => (
            <div
                key={msg.message_id}
                onClick={() => setSelected(msg)}
                style={{ border: "1px solid black", margin: "5px", cursor: "pointer" }}
            >
              <strong>To:</strong> {msg.receiver_id}
              <p>{msg.content}</p>
            </div>
        ))}
      </div>
  );
}