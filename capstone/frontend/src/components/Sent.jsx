import { useEffect, useState } from "react";
import { getSentMessages, getMessageById, markMessageSeenBySender } from "../services/messages";
import MessageDetail from "./MessageDetail";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300&family=Geist+Mono:wght@300;400&display=swap');

  .sent-root {
    font-family: 'Geist Mono', monospace;
    color: #f0ebe0;
  }

  .sent-header {
    display: flex;
    align-items: baseline;
    gap: 14px;
    margin-bottom: 24px;
  }

  .sent-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 28px;
    font-weight: 300;
    color: #f0ebe0;
    letter-spacing: -0.01em;
  }

  .sent-count {
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(212,175,55,0.6);
  }

  .sent-state {
    padding: 48px 0;
    text-align: center;
    font-size: 11px;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.2);
  }

  .sent-loading-dots {
    display: inline-flex;
    gap: 5px;
    margin-bottom: 10px;
  }

  .sent-loading-dots span {
    width: 4px; height: 4px;
    border-radius: 50%;
    background: rgba(212,175,55,0.4);
    animation: dotPulse 1.2s ease-in-out infinite;
  }

  .sent-loading-dots span:nth-child(2) { animation-delay: 0.2s; }
  .sent-loading-dots span:nth-child(3) { animation-delay: 0.4s; }

  @keyframes dotPulse {
    0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
    40%           { opacity: 1;   transform: scale(1); }
  }

  .sent-list {
    display: flex;
    flex-direction: column;
    gap: 1px;
    border-top: 1px solid rgba(240,235,224,0.07);
  }

  .sent-item {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 16px;
    padding: 18px 20px;
    border-bottom: 1px solid rgba(240,235,224,0.07);
    cursor: pointer;
    transition: background 0.15s;
    animation: slideIn 0.3s ease both;
  }

  .sent-item:nth-child(1) { animation-delay: 0.04s; }
  .sent-item:nth-child(2) { animation-delay: 0.08s; }
  .sent-item:nth-child(3) { animation-delay: 0.12s; }
  .sent-item:nth-child(4) { animation-delay: 0.16s; }
  .sent-item:nth-child(5) { animation-delay: 0.20s; }

  @keyframes slideIn {
    from { opacity: 0; transform: translateX(-8px); }
    to   { opacity: 1; transform: translateX(0); }
  }

  .sent-item:hover {
    background: rgba(212,175,55,0.04);
  }

  .sent-item:hover .sent-item-arrow {
    opacity: 1;
    transform: translateX(0);
  }

  .sent-item-icon {
    width: 6px; height: 6px;
    border: 1px solid rgba(240,235,224,0.2);
    border-radius: 50%;
    flex-shrink: 0;
  }

  .sent-item-icon.seen {
    background: rgba(212,175,55,0.5);
    border-color: rgba(212,175,55,0.5);
    box-shadow: 0 0 6px rgba(212,175,55,0.3);
  }

  .sent-item-body {
    min-width: 0;
  }

  .sent-item-recipient {
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.5);
    margin-bottom: 5px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .sent-item-recipient::before {
    content: '↗';
    font-size: 10px;
    color: rgba(212,175,55,0.4);
  }

  .sent-item-preview {
    font-size: 12px;
    color: rgba(240,235,224,0.35);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    letter-spacing: 0.02em;
    line-height: 1.5;
  }

  .sent-item-arrow {
    font-size: 12px;
    color: rgba(212,175,55,0.5);
    opacity: 0;
    transform: translateX(-4px);
    transition: opacity 0.15s, transform 0.15s;
    flex-shrink: 0;
  }

  .sent-error {
    padding: 16px 20px;
    border: 1px solid rgba(224,112,112,0.2);
    background: rgba(224,112,112,0.05);
    font-size: 11px;
    letter-spacing: 0.08em;
    color: rgba(224,112,112,0.7);
  }
`;

export default function Sent({ user, refresh }) {
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchSent() {
      setLoading(true);
      setError("");
      try {
        const ids = await getSentMessages(user.username);
        const fullMessages = await Promise.all(ids.map((id) => getMessageById(id, user.username)));
        fullMessages.sort((a, b) => b.created_at - a.created_at);
        setMessages(fullMessages);
      } catch (err) {
        console.error(err);
        setError("Could not load sent messages.");
      } finally {
        setLoading(false);
      }
    }
    fetchSent();
  }, [user, refresh]);

  if (selected) {
    return <MessageDetail message={selected} onBack={() => setSelected(null)} />;
  }

  return (
      <>
        <style>{styles}</style>
        <div className="sent-root">
          <div className="sent-header">
            <h2 className="sent-title">Sent</h2>
            {!loading && !error && (
                <span className="sent-count">
              {messages.length} message{messages.length !== 1 ? "s" : ""}
            </span>
            )}
          </div>

          {loading && (
              <div className="sent-state">
                <div className="sent-loading-dots">
                  <span /><span /><span />
                </div>
                <div>Fetching messages</div>
              </div>
          )}

          {error && !loading && (
              <div className="sent-error">{error}</div>
          )}

          {!loading && !error && messages.length === 0 && (
              <div className="sent-state">Nothing sent yet</div>
          )}

          {!loading && !error && messages.length > 0 && (
              <div className="sent-list">
                {messages.map((msg) => (
                    <div
                        key={msg.message_id}
                        className="sent-item"
                        onClick={() => {
                          if (!msg.receiver_seen) markMessageSeenBySender(msg.message_id);
                          setSelected(msg);
                        }}
                    >
                      <div className={`sent-item-icon ${msg.receiver_seen ? "seen" : ""}`} />
                      <div className="sent-item-body">
                        <div className="sent-item-recipient">{msg.receiver_id}</div>
                        <div className="sent-item-preview">{msg.content}</div>
                      </div>
                      <div className="sent-item-arrow">→</div>
                    </div>
                ))}
              </div>
          )}
        </div>
      </>
  );
}