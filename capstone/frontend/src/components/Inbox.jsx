import { useEffect, useState } from "react";
import { getReceivedMessages, getMessageById } from "../services/messages";
import MessageDetail from "./MessageDetail";

export default function Inbox({ user }) {
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    async function fetchInbox() {
      try {
        const ids = await getReceivedMessages(user.username);

        // fetch full details for each message
        const fullMessages = await Promise.all(
            ids.map((id) => getMessageById(id))
        );

        setMessages(fullMessages);
      } catch (err) {
        console.error(err);
      }
    }

    fetchInbox();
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
        <h2>Inbox</h2>

        {messages.map((msg) => (
            <div
                key={msg.message_id}
                onClick={() => setSelected(msg)}
                style={{ border: "1px solid black", margin: "5px", cursor: "pointer" }}
            >
              <strong>From:</strong> {msg.sender_id}
              <p>{msg.content}</p>
            </div>
        ))}
      </div>
  );
}