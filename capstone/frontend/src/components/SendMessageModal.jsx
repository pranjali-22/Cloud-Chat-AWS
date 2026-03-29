import {useState} from "react";
import {sendMessage} from "../services/send";
import {isUserExists} from "../services/auth.js";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300&family=Geist+Mono:wght@300;400&display=swap');

  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.7);
    backdrop-filter: blur(6px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 200;
    animation: overlayIn 0.2s ease both;
  }

  @keyframes overlayIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }

  .modal-card {
    width: 440px;
    background: #0d0d0d;
    border: 1px solid rgba(212,175,55,0.18);
    padding: 40px 40px 36px;
    position: relative;
    font-family: 'Geist Mono', monospace;
    color: #f0ebe0;
    animation: cardIn 0.25s ease both;
  }

  .modal-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(212,175,55,0.5), transparent);
  }

  .modal-corner {
    position: absolute;
    bottom: -1px; right: -1px;
    width: 16px; height: 16px;
    border-bottom: 1px solid rgba(212,175,55,0.4);
    border-right: 1px solid rgba(212,175,55,0.4);
  }

  @keyframes cardIn {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .modal-eyebrow {
    font-size: 10px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(212,175,55,0.6);
    margin-bottom: 8px;
  }

  .modal-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 30px;
    font-weight: 300;
    color: #f0ebe0;
    letter-spacing: -0.01em;
    margin: 0 0 32px 0;
  }

  .modal-title em {
    font-style: italic;
    color: rgba(212,175,55,0.9);
  }

  .modal-close {
    position: absolute;
    top: 20px; right: 20px;
    background: none;
    border: none;
    font-size: 16px;
    color: rgba(240,235,224,0.25);
    cursor: pointer;
    line-height: 1;
    padding: 4px;
    transition: color 0.2s;
    font-family: 'Geist Mono', monospace;
  }

  .modal-close:hover { color: rgba(212,175,55,0.7); }

  .modal-field {
    margin-bottom: 22px;
  }

  .modal-label {
    display: block;
    font-size: 9px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.35);
    margin-bottom: 10px;
  }

  .modal-input,
  .modal-textarea {
    width: 100%;
    background: rgba(255,255,255,0.02);
    border: none;
    border-bottom: 1px solid rgba(212,175,55,0.25);
    color: #f0ebe0;
    font-family: 'Geist Mono', monospace;
    font-size: 13px;
    padding: 12px 0;
    outline: none;
    transition: border-color 0.2s, background 0.2s;
    box-sizing: border-box;
    letter-spacing: 0.04em;
    resize: none;
  }

  .modal-input::placeholder,
  .modal-textarea::placeholder {
    color: rgba(240,235,224,0.18);
  }

  .modal-input:focus,
  .modal-textarea:focus {
    border-bottom-color: rgba(212,175,55,0.7);
    background: rgba(212,175,55,0.02);
  }

  .modal-textarea {
    min-height: 88px;
    line-height: 1.6;
  }

  .modal-file-label {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    border: 1px dashed rgba(212,175,55,0.2);
    cursor: pointer;
    transition: border-color 0.2s, background 0.2s;
  }

  .modal-file-label:hover {
    border-color: rgba(212,175,55,0.4);
    background: rgba(212,175,55,0.03);
  }

  .modal-file-icon {
    font-size: 14px;
    color: rgba(212,175,55,0.5);
    flex-shrink: 0;
  }

  .modal-file-text {
    font-size: 11px;
    letter-spacing: 0.08em;
    color: rgba(240,235,224,0.3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .modal-file-text.has-file {
    color: rgba(212,175,55,0.75);
  }

  .modal-file-input {
    display: none;
  }

  .modal-error {
    font-size: 11px;
    color: rgba(224,112,112,0.8);
    letter-spacing: 0.06em;
    margin-bottom: 16px;
    min-height: 16px;
  }

  .modal-actions {
    display: flex;
    gap: 10px;
    margin-top: 28px;
  }

  .modal-send-btn {
    flex: 1;
    padding: 14px;
    background: rgba(212,175,55,0.12);
    border: 1px solid rgba(212,175,55,0.35);
    color: rgba(212,175,55,0.95);
    font-family: 'Geist Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    cursor: pointer;
    transition: background 0.2s, border-color 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .modal-send-btn:hover:not(:disabled) {
    background: rgba(212,175,55,0.2);
    border-color: rgba(212,175,55,0.55);
  }

  .modal-send-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .modal-cancel-btn {
    padding: 14px 22px;
    background: none;
    border: 1px solid rgba(240,235,224,0.08);
    color: rgba(240,235,224,0.3);
    font-family: 'Geist Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    cursor: pointer;
    transition: border-color 0.2s, color 0.2s;
  }

  .modal-cancel-btn:hover {
    border-color: rgba(240,235,224,0.2);
    color: rgba(240,235,224,0.55);
  }

  .modal-spinner {
    width: 11px; height: 11px;
    border: 1px solid rgba(212,175,55,0.3);
    border-top-color: rgba(212,175,55,0.9);
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    display: inline-block;
  }

  @keyframes spin { to { transform: rotate(360deg); } }
`;

const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
    });

export default function SendMessageModal({onClose, currentUser}) {
  const [receiver, setReceiver] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    setError("");

    if (!receiver.trim()) {
      setError("Please enter a recipient.");
      return;
    }

    if (!message.trim() && !file) {
      setError("Add a message or attach a file.");
      return;
    }

    setLoading(true);

    try {
      const exists = await isUserExists(receiver.trim());

      if (!exists) {
        setError("The receiver you entered does not exist.");
        setLoading(false);
        return;
      }

      if (receiver.trim() === currentUser.username) {
        setError("You cannot send a message to yourself.");
        setLoading(false);
        return;
      }

      let file_b64 = null;
      let content_type = null;

      if (file) {
        file_b64 = await fileToBase64(file);
        content_type = file.type;
      }

      await sendMessage({
        sender_id: currentUser.username,
        receiver_id: receiver.trim(),
        content: message.trim() || undefined,
        file_b64,
        content_type,
      });

      onClose();
    } catch (err) {
      setError(err.message || "Failed to send message.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") onClose();
  };

  return (
      <>
        <style>{styles}</style>
        <div className="modal-overlay" onKeyDown={handleKeyDown}
             onClick={(e) => e.target === e.currentTarget && onClose()}>
          <div className="modal-card">
            <div className="modal-corner"/>

            <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>

            <p className="modal-eyebrow">New message</p>
            <h2 className="modal-title">Com<em>pose</em></h2>

            <div className="modal-field">
              <label className="modal-label">To</label>
              <input
                  className="modal-input"
                  placeholder="recipient_username"
                  value={receiver}
                  onChange={(e) => setReceiver(e.target.value)}
                  autoFocus
              />
            </div>

            <div className="modal-field">
              <label className="modal-label">Message</label>
              <textarea
                  className="modal-textarea"
                  placeholder="Write something…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="modal-field">
              <label className="modal-label">Attachment</label>
              <label className="modal-file-label">
                <span className="modal-file-icon">↑</span>
                <span className={`modal-file-text ${file ? "has-file" : ""}`}>
                                {file ? file.name : "Choose a file…"}
                            </span>
                <input
                    className="modal-file-input"
                    type="file"
                    onChange={(e) => setFile(e.target.files[0] || null)}
                />
              </label>
            </div>

            {error && <div className="modal-error">{error}</div>}

            <div className="modal-actions">
              <button className="modal-send-btn" onClick={handleSend} disabled={loading}>
                {loading ? <span className="modal-spinner"/> : "✦"}
                {loading ? "Sending" : "Send"}
              </button>
              <button className="modal-cancel-btn" onClick={onClose}>Cancel</button>
            </div>
          </div>
        </div>
      </>
  );
}