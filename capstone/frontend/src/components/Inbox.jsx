import { useEffect, useState } from "react";
import { getReceivedMessages, getMessageById, markMessageSeenByReceiver } from "../services/messages";
import MessageDetail from "./MessageDetail";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300&family=Geist+Mono:wght@300;400&display=swap');

  .inbox-root {
    font-family: 'Geist Mono', monospace;
    color: #f0ebe0;
  }

  .inbox-header {
    display: flex;
    align-items: baseline;
    gap: 14px;
    margin-bottom: 24px;
  }

  .inbox-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 28px;
    font-weight: 300;
    color: #f0ebe0;
    letter-spacing: -0.01em;
  }

  .inbox-count {
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(212,175,55,0.6);
  }

  .inbox-state {
    padding: 48px 0;
    text-align: center;
    font-size: 11px;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.2);
  }

  .inbox-loading-dots {
    display: inline-flex;
    gap: 5px;
    margin-bottom: 10px;
  }

  .inbox-loading-dots span {
    width: 4px; height: 4px;
    border-radius: 50%;
    background: rgba(212,175,55,0.4);
    animation: dotPulse 1.2s ease-in-out infinite;
  }

  .inbox-loading-dots span:nth-child(2) { animation-delay: 0.2s; }
  .inbox-loading-dots span:nth-child(3) { animation-delay: 0.4s; }

  @keyframes dotPulse {
    0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
    40%           { opacity: 1;   transform: scale(1); }
  }

  .inbox-list {
    display: flex;
    flex-direction: column;
    gap: 1px;
    border-top: 1px solid rgba(240,235,224,0.07);
  }

  .inbox-item {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 16px;
    padding: 18px 20px;
    border-bottom: 1px solid rgba(240,235,224,0.07);
    cursor: pointer;
    transition: background 0.15s;
    position: relative;
    animation: slideIn 0.3s ease both;
  }

  .inbox-item:nth-child(1)  { animation-delay: 0.04s; }
  .inbox-item:nth-child(2)  { animation-delay: 0.08s; }
  .inbox-item:nth-child(3)  { animation-delay: 0.12s; }
  .inbox-item:nth-child(4)  { animation-delay: 0.16s; }
  .inbox-item:nth-child(5)  { animation-delay: 0.20s; }

  @keyframes slideIn {
    from { opacity: 0; transform: translateX(-8px); }
    to   { opacity: 1; transform: translateX(0); }
  }

  .inbox-item:hover {
    background: rgba(212,175,55,0.04);
  }

  .inbox-item:hover .inbox-item-arrow {
    opacity: 1;
    transform: translateX(0);
  }

  .inbox-item-dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    background: rgba(212,175,55,0.8);
    box-shadow: 0 0 6px rgba(212,175,55,0.4);
    flex-shrink: 0;
  }

  .inbox-item-dot.read {
    background: transparent;
    box-shadow: none;
    border: 1px solid rgba(240,235,224,0.2);
  }

  .inbox-item-body {
    min-width: 0;
  }

  .inbox-item-sender {
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(212,175,55,0.8);
    margin-bottom: 5px;
  }

  .inbox-item-preview {
    font-size: 12px;
    color: rgba(240,235,224,0.45);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    letter-spacing: 0.02em;
    line-height: 1.5;
  }

  .inbox-item-arrow {
    font-size: 12px;
    color: rgba(212,175,55,0.5);
    opacity: 0;
    transform: translateX(-4px);
    transition: opacity 0.15s, transform 0.15s;
    flex-shrink: 0;
  }

  .inbox-error {
    padding: 16px 20px;
    border: 1px solid rgba(224,112,112,0.2);
    background: rgba(224,112,112,0.05);
    font-size: 11px;
    letter-spacing: 0.08em;
    color: rgba(224,112,112,0.7);
  }
`;

export default function Inbox({ user, refresh }) {
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchInbox() {
      setLoading(true);
      setError("");
      try {
        const ids = await getReceivedMessages(user.username);
        const fullMessages = await Promise.all(ids.map((id) => getMessageById(id, user.username)));
        fullMessages.sort((a, b) => b.created_at - a.created_at);
        setMessages(fullMessages);
      } catch (err) {
        console.error(err);
        setError("Could not load messages.");
      } finally {
        setLoading(false);
      }
    }
    fetchInbox();
  }, [user, refresh]);

  if (selected) {
    return <MessageDetail message={selected} onBack={() => setSelected(null)} />;
  }

  return (
      <>
        <style>{styles}</style>
        <div className="inbox-root">
          <div className="inbox-header">
            <h2 className="inbox-title">Inbox</h2>
            {!loading && !error && (
                <span className="inbox-count">{messages.length} message{messages.length !== 1 ? "s" : ""}</span>
            )}
          </div>

          {loading && (
              <div className="inbox-state">
                <div className="inbox-loading-dots">
                  <span /><span /><span />
                </div>
                <div>Fetching messages</div>
              </div>
          )}

          {error && !loading && (
              <div className="inbox-error">{error}</div>
          )}

          {!loading && !error && messages.length === 0 && (
              <div className="inbox-state">No messages yet</div>
          )}

          {!loading && !error && messages.length > 0 && (
              <div className="inbox-list">
                {messages.map((msg) => (
                    <div
                        key={msg.message_id}
                        className="inbox-item"
                        onClick={() => {
                          if (!msg.receiver_seen) markMessageSeenByReceiver(msg.message_id);
                          setSelected(msg);
                        }}
                    >
                      <div className={`inbox-item-dot ${msg.receiver_seen ? "read" : ""}`} />
                      <div className="inbox-item-body">
                        <div className="inbox-item-sender">{msg.sender_id}</div>
                        <div className="inbox-item-preview">{msg.content}</div>
                      </div>
                      <div className="inbox-item-arrow">→</div>
                    </div>
                ))}
              </div>
          )}
        </div>
      </>
  );
}