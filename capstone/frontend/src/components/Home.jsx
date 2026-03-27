import { useState } from "react";
import Inbox from "./Inbox";
import Sent from "./Sent";
import SendMessageModal from "./SendMessageModal";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300&family=Geist+Mono:wght@300;400&display=swap');

  .home-root {
    min-height: 100vh;
    background: #0a0a0a;
    font-family: 'Geist Mono', monospace;
    color: #f0ebe0;
  }

  .home-inner {
    max-width: 860px;
    margin: 0 auto;
    padding: 48px 32px;
  }

  .home-greeting {
    margin-bottom: 40px;
  }

  .home-greeting-eyebrow {
    font-size: 10px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(212,175,55,0.6);
    margin-bottom: 8px;
  }

  .home-greeting-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 36px;
    font-weight: 300;
    color: #f0ebe0;
    line-height: 1;
    letter-spacing: -0.01em;
  }

  .home-greeting-title em {
    font-style: italic;
    color: rgba(212,175,55,0.9);
  }

  .home-toolbar {
    display: flex;
    align-items: center;
    gap: 0;
    margin-bottom: 32px;
    border: 1px solid rgba(212,175,55,0.15);
    width: fit-content;
  }

  .tab-btn {
    background: none;
    border: none;
    border-right: 1px solid rgba(212,175,55,0.15);
    padding: 12px 28px;
    font-family: 'Geist Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.35);
    cursor: pointer;
    transition: background 0.2s, color 0.2s;
    position: relative;
  }

  .tab-btn:last-child {
    border-right: none;
  }

  .tab-btn:hover {
    color: rgba(240,235,224,0.7);
    background: rgba(255,255,255,0.02);
  }

  .tab-btn.active {
    color: rgba(212,175,55,0.95);
    background: rgba(212,175,55,0.07);
  }

  .tab-btn.active::after {
    content: '';
    position: absolute;
    bottom: 0; left: 0; right: 0;
    height: 1px;
    background: rgba(212,175,55,0.5);
  }

  .compose-btn {
    background: rgba(212,175,55,0.12);
    border: 1px solid rgba(212,175,55,0.35);
    padding: 12px 28px;
    font-family: 'Geist Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(212,175,55,0.9);
    cursor: pointer;
    transition: background 0.2s, border-color 0.2s;
    margin-left: 16px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .compose-btn:hover {
    background: rgba(212,175,55,0.2);
    border-color: rgba(212,175,55,0.55);
  }

  .compose-icon {
    font-size: 13px;
    line-height: 1;
  }

  .home-divider {
    height: 1px;
    background: linear-gradient(90deg, rgba(212,175,55,0.2), transparent);
    margin-bottom: 32px;
  }

  .view-container {
    animation: fadeIn 0.25s ease both;
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
`;

export default function Home({ user }) {
    const [view, setView] = useState("inbox");
    const [showModal, setShowModal] = useState(false);
    const [refresh, setRefresh] = useState(false);

    const handleView = (v) => {
        if (v !== view) setView(v);
    };

    return (
        <>
            <style>{styles}</style>
            <div className="home-root">
                <div className="home-inner">
                    <div className="home-greeting">
                        <p className="home-greeting-eyebrow">Dashboard</p>
                        <h1 className="home-greeting-title">
                            Hello, <em>{user?.display_name || user?.username}</em>
                        </h1>
                    </div>

                    <div style={{ display: "flex", alignItems: "center" }}>
                        <div className="home-toolbar">
                            <button
                                className={`tab-btn ${view === "inbox" ? "active" : ""}`}
                                onClick={() => handleView("inbox")}
                            >
                                Inbox
                            </button>
                            <button
                                className={`tab-btn ${view === "sent" ? "active" : ""}`}
                                onClick={() => handleView("sent")}
                            >
                                Sent
                            </button>
                        </div>

                        <button className="compose-btn" onClick={() => setShowModal(true)}>
                            <span className="compose-icon">✦</span>
                            Compose
                        </button>
                    </div>

                    <div className="home-divider" />

                    <div className="view-container" key={view}>
                        {view === "inbox" && <Inbox user={user} refresh={refresh} />}
                        {view === "sent" && <Sent user={user} refresh={refresh} />}
                    </div>
                </div>
            </div>

            {showModal && (
                <SendMessageModal
                    currentUser={user}
                    onClose={() => {
                        setShowModal(false);
                        setRefresh((prev) => !prev);
                    }}
                />
            )}
        </>
    );
}