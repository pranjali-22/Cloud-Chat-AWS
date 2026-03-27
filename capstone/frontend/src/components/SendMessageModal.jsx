import { useState } from "react";
import { sendMessage } from "../services/send";

export default function SendMessageModal({ onClose, currentUser }) {
  const [receiver, setReceiver] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);

  // convert file → base64
  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onload = () => {
        const base64 = reader.result.split(",")[1];
        resolve(base64);
      };

      reader.onerror = reject;
    });
  };

  const handleSend = async () => {
    if (!receiver || (!message && !file)) {
      alert("Please add message or file");
      return;
    }

    try {
      let file_b64 = null;
      let content_type = null;

      if (file) {
        file_b64 = await fileToBase64(file);
        content_type = file.type;
      }

      const res = await sendMessage({
        sender_id: currentUser.username,
        receiver_id: receiver,
        content: message || undefined,
        file_b64,
        content_type,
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