import { useState } from "react";

export default function SendMessageModal({ onClose, currentUser }) {
  const [receiver, setReceiver] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);

  const handleSend = () => {
    if (!receiver || !message) {
      alert("Please fill all fields");
      return;
    }

    // Simulate sending
    console.log({
      sender: currentUser.username,
      receiver,
      message,
      file,
    });

    alert("Message sent ✅");
    onClose();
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

        <input
          type="file"
          onChange={(e) => setFile(e.target.files[0])}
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