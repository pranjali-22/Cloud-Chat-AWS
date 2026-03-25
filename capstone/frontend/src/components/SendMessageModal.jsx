import { useState } from "react";
import { sendMessage } from "../services/send";

export default function SendMessageModal({ onClose, currentUser }) {
  const [receiver, setReceiver] = useState("");
  const [message, setMessage] = useState("");

  const handleSend = async () => {
    if (!receiver || !message) {
      alert("Please fill all fields");
      return;
    }

    try {
      const res = await sendMessage({
        sender_id: currentUser.username,
        receiver_id: receiver,
        content: message,
      });

      console.log("Sent:", res);

      alert("Message sent ✅");
      onClose();

    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <h2>Send Message</h2>

        <input
          placeholder="Receiver username"
          onChange={(e) => setReceiver(e.target.value)}
        />
        <br />

        <textarea
          placeholder="Type your message..."
          onChange={(e) => setMessage(e.target.value)}
        />
        <br />

        <button onClick={handleSend}>Send</button>
        <button onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    background: "white",
    padding: "20px",
    borderRadius: "8px",
    width: "300px",
  },
};