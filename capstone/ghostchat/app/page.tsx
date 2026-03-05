"use client";

import { useState, useRef, useEffect } from "react";

const COLORS = {
  bg: "#0a0a0f",
  surface: "#111118",
  border: "#1e1e2e",
  accent: "#7efff5",
  accentDim: "#7efff520",
  accentGlow: "#7efff540",
  text: "#e8e8f0",
  muted: "#555570",
  danger: "#ff5f6d",
  ghost: "#ffffff08",
};

const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Mono:ital,wght@0,400;0,700;1,400&family=Syne:wght@400;600;700;800&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    background: ${COLORS.bg};
    color: ${COLORS.text};
    font-family: 'Space Mono', monospace;
    min-height: 100vh;
  }

  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: ${COLORS.border}; border-radius: 2px; }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.4; }
  }

  @keyframes countdown {
    from { width: 100%; }
    to { width: 0%; }
  }

  @keyframes ghostIn {
    from { opacity: 0; transform: scale(0.96); filter: blur(4px); }
    to { opacity: 1; transform: scale(1); filter: blur(0); }
  }
`;

interface ChatMessage {
  id: number;
  type: "text" | "file";
  text?: string;
  fileName?: string;
  fileSize?: string;
  fileIcon?: string;
  sender: "me" | "them";
  expiresIn: string;
  ttl: number;
  age: number;
}

const MOCK_MESSAGES: ChatMessage[] = [
  { id: 1, type: "text", text: "hey, use this for anything sensitive 👻", sender: "them", expiresIn: "47h 52m", ttl: 172320, age: 0 },
  { id: 2, type: "text", text: "got it — no traces right?", sender: "me", expiresIn: "47h 55m", ttl: 172500, age: 0 },
  { id: 3, type: "text", text: "correct. keys get destroyed after 48h. even we can't read it after.", sender: "them", expiresIn: "47h 58m", ttl: 172680, age: 0 },
];

function Timer({ label }: { label: string }) {
  return (
    <span style={{
      fontSize: "10px",
      color: COLORS.muted,
      display: "flex",
      alignItems: "center",
      gap: "4px",
    }}>
      <span style={{ animation: "pulse 2s infinite", color: COLORS.accent }}>◆</span>
      {label}
    </span>
  );
}

function Message({ msg, index }: { msg: ChatMessage; index: number }) {
  const isMine = msg.sender === "me";
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: isMine ? "flex-end" : "flex-start",
      animation: `fadeUp 0.3s ease both`,
      animationDelay: `${index * 0.04}s`,
      marginBottom: "16px",
    }}>
      <div style={{
        maxWidth: "72%",
        background: isMine ? COLORS.accentDim : COLORS.ghost,
        border: `1px solid ${isMine ? COLORS.accent + "40" : COLORS.border}`,
        borderRadius: isMine ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
        padding: "12px 16px",
        position: "relative",
        backdropFilter: "blur(8px)",
      }}>
        {msg.type === "file" ? (
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "24px" }}>{msg.fileIcon}</span>
            <div>
              <div style={{ fontSize: "13px", fontWeight: "700", color: COLORS.text }}>{msg.fileName}</div>
              <div style={{ fontSize: "11px", color: COLORS.muted }}>{msg.fileSize}</div>
            </div>
          </div>
        ) : (
          <p style={{ fontSize: "14px", lineHeight: "1.6", color: isMine ? COLORS.accent : COLORS.text }}>
            {msg.text}
          </p>
        )}

        {/* Expiry bar */}
        <div style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "2px",
          background: COLORS.border,
          borderRadius: "0 0 4px 4px",
          overflow: "hidden",
        }}>
          <div style={{
            height: "100%",
            background: isMine ? COLORS.accent : COLORS.muted,
            animation: `countdown ${msg.ttl}s linear forwards`,
            animationDelay: `${msg.age}s`,
          }} />
        </div>
      </div>

      <div style={{ marginTop: "6px", paddingInline: "4px" }}>
        <Timer label={`expires in ${msg.expiresIn}`} />
      </div>
    </div>
  );
}

function UploadZone({ onUpload }: { onUpload: (msg: ChatMessage) => void }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const fileIcon = (type: string): string => {
    if (type.startsWith("image/")) return "🖼️";
    if (type.startsWith("video/")) return "🎬";
    if (type === "application/pdf") return "📄";
    return "📦";
  };

  const handleFiles = (files: FileList) => {
    Array.from(files).forEach((f) => {
      onUpload({
        type: "file",
        fileName: f.name,
        fileSize: `${(f.size / 1024).toFixed(1)} KB`,
        fileIcon: fileIcon(f.type),
        sender: "me",
        expiresIn: "47h 59m",
        ttl: 172800,
        age: 0,
        id: Date.now() + Math.random(),
      });
    });
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files) handleFiles(e.dataTransfer.files); }}
      onClick={() => inputRef.current?.click()}
      style={{
        border: `1px dashed ${dragging ? COLORS.accent : COLORS.border}`,
        borderRadius: "12px",
        padding: "20px",
        textAlign: "center",
        cursor: "pointer",
        background: dragging ? COLORS.accentGlow : "transparent",
        transition: "all 0.2s ease",
        marginBottom: "12px",
      }}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        onChange={(e) => { if (e.target.files) handleFiles(e.target.files); }}
      />
      <div style={{ fontSize: "20px", marginBottom: "6px" }}>👻</div>
      <div style={{ fontSize: "12px", color: dragging ? COLORS.accent : COLORS.muted }}>
        {dragging ? "drop to ghost it" : "drag files or click to upload"}
      </div>
      <div style={{ fontSize: "10px", color: COLORS.muted, marginTop: "4px" }}>
        auto-deleted after 48h · encrypted at rest
      </div>
    </div>
  );
}

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>(MOCK_MESSAGES);
  const [input, setInput] = useState<string>("");
  const [tab, setTab] = useState<"chat" | "upload">("chat");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, {
      id: Date.now(),
      type: "text",
      text: input.trim(),
      sender: "me",
      expiresIn: "48h 00m",
      ttl: 172800,
      age: 0,
    }]);
    setInput("");
  };

  const handleUpload = (fileMsg: ChatMessage) => {
    setMessages((prev) => [...prev, fileMsg]);
    setTab("chat");
  };

  return (
    <>
      <style>{globalStyles}</style>
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        background: `radial-gradient(ellipse at 20% 50%, #0d1a1a 0%, ${COLORS.bg} 60%)`,
      }}>

        {/* App window */}
        <div style={{
          width: "100%",
          maxWidth: "480px",
          height: "680px",
          background: COLORS.surface,
          border: `1px solid ${COLORS.border}`,
          borderRadius: "20px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          animation: "ghostIn 0.5s ease both",
          boxShadow: `0 0 60px ${COLORS.accentGlow}, 0 40px 80px #00000080`,
        }}>

          {/* Header */}
          <div style={{
            padding: "20px 24px 16px",
            borderBottom: `1px solid ${COLORS.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: `linear-gradient(180deg, ${COLORS.ghost} 0%, transparent 100%)`,
          }}>
            <div>
              <h1 style={{
                fontFamily: "'Syne', sans-serif",
                fontWeight: 800,
                fontSize: "20px",
                letterSpacing: "-0.5px",
                color: COLORS.text,
              }}>
                👻 GhostChat
              </h1>
              <p style={{ fontSize: "11px", color: COLORS.muted, marginTop: "2px" }}>
                end-to-end · ephemeral · no logs
              </p>
            </div>

            <div style={{
              background: COLORS.accentDim,
              border: `1px solid ${COLORS.accent}40`,
              borderRadius: "20px",
              padding: "4px 12px",
              fontSize: "11px",
              color: COLORS.accent,
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}>
              <span style={{ animation: "pulse 1.5s infinite", fontSize: "8px" }}>●</span>
              secure
            </div>
          </div>

          {/* Tab bar */}
          <div style={{
            display: "flex",
            borderBottom: `1px solid ${COLORS.border}`,
            padding: "0 24px",
          }}>
            {(["chat", "upload"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: "12px 16px 10px",
                  fontSize: "12px",
                  fontFamily: "'Space Mono', monospace",
                  color: tab === t ? COLORS.accent : COLORS.muted,
                  borderBottom: `2px solid ${tab === t ? COLORS.accent : "transparent"}`,
                  transition: "all 0.2s",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                }}
              >
                {t === "chat" ? "💬 messages" : "📎 upload"}
              </button>
            ))}
          </div>

          {/* Content */}
          <div style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px 20px 8px",
          }}>
            {tab === "upload" ? (
              <div style={{ animation: "fadeUp 0.2s ease" }}>
                <UploadZone onUpload={handleUpload} />
                <div style={{
                  background: COLORS.ghost,
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: "12px",
                  padding: "16px",
                  fontSize: "12px",
                  color: COLORS.muted,
                  lineHeight: "1.8",
                }}>
                  <div style={{ color: COLORS.accent, fontWeight: "700", marginBottom: "8px" }}>
                    how it works
                  </div>
                  <div>① file is encrypted with a unique key on upload</div>
                  <div>② key is destroyed after <span style={{ color: COLORS.text }}>48 hours</span></div>
                  <div>③ file becomes permanently unreadable</div>
                  <div>④ all metadata purged after <span style={{ color: COLORS.text }}>7 days</span></div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, i) => (
                  <Message key={msg.id} msg={msg} index={i} />
                ))}
                <div ref={bottomRef} />
              </>
            )}
          </div>

          {/* Input */}
          {tab === "chat" && (
            <div style={{
              padding: "12px 16px 16px",
              borderTop: `1px solid ${COLORS.border}`,
              display: "flex",
              gap: "10px",
              alignItems: "flex-end",
            }}>
              <div style={{ flex: 1, position: "relative" }}>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="message disappears in 48h..."
                  rows={1}
                  style={{
                    width: "100%",
                    background: COLORS.ghost,
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: "12px",
                    padding: "12px 14px",
                    color: COLORS.text,
                    fontSize: "13px",
                    fontFamily: "'Space Mono', monospace",
                    resize: "none",
                    outline: "none",
                    lineHeight: "1.5",
                    transition: "border-color 0.2s",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = COLORS.accent + "60")}
                  onBlur={(e) => (e.target.style.borderColor = COLORS.border)}
                />
              </div>

              <button
                onClick={sendMessage}
                disabled={!input.trim()}
                style={{
                  background: input.trim() ? COLORS.accent : COLORS.border,
                  border: "none",
                  borderRadius: "12px",
                  width: "44px",
                  height: "44px",
                  cursor: input.trim() ? "pointer" : "default",
                  fontSize: "18px",
                  transition: "all 0.2s",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: input.trim() ? `0 0 20px ${COLORS.accentGlow}` : "none",
                }}
              >
                👻
              </button>
            </div>
          )}

          {/* Footer notice */}
          <div style={{
            padding: "8px 16px 12px",
            textAlign: "center",
            fontSize: "10px",
            color: COLORS.muted,
            letterSpacing: "0.5px",
          }}>
            no message history · no behavioral profiles · no permanent storage
          </div>
        </div>
      </div>
    </>
  );
}
