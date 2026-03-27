const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300&family=Geist+Mono:wght@300;400&display=swap');

  .detail-root {
    font-family: 'Geist Mono', monospace;
    color: #f0ebe0;
    animation: fadeUp 0.25s ease both;
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  /* ── Back button ── */
  .detail-back {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: none;
    border: none;
    padding: 0;
    font-family: 'Geist Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.35);
    cursor: pointer;
    transition: color 0.2s;
    margin-bottom: 32px;
  }

  .detail-back:hover {
    color: rgba(212,175,55,0.8);
  }

  .detail-back-arrow {
    font-size: 14px;
    line-height: 1;
    transition: transform 0.2s;
  }

  .detail-back:hover .detail-back-arrow {
    transform: translateX(-3px);
  }

  /* ── Header ── */
  .detail-header {
    margin-bottom: 32px;
    padding-bottom: 24px;
    border-bottom: 1px solid rgba(240,235,224,0.07);
  }

  .detail-eyebrow {
    font-size: 10px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(212,175,55,0.6);
    margin-bottom: 10px;
  }

  .detail-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 28px;
    font-weight: 300;
    color: #f0ebe0;
    letter-spacing: -0.01em;
  }

  /* ── Meta grid ── */
  .detail-meta {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1px;
    background: rgba(240,235,224,0.07);
    border: 1px solid rgba(240,235,224,0.07);
    margin-bottom: 32px;
  }

  .detail-meta-item {
    background: #0a0a0a;
    padding: 14px 18px;
  }

  .detail-meta-label {
    font-size: 9px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.3);
    margin-bottom: 5px;
  }

  .detail-meta-value {
    font-size: 12px;
    letter-spacing: 0.05em;
    color: rgba(240,235,224,0.75);
  }

  .detail-meta-value.gold {
    color: rgba(212,175,55,0.85);
  }

  /* ── Message body ── */
  .detail-body {
    margin-bottom: 32px;
  }

  .detail-body-label {
    font-size: 9px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.3);
    margin-bottom: 14px;
  }

  .detail-body-text {
    font-size: 14px;
    line-height: 1.75;
    color: rgba(240,235,224,0.8);
    letter-spacing: 0.02em;
    padding: 20px 22px;
    background: rgba(255,255,255,0.02);
    border-left: 2px solid rgba(212,175,55,0.25);
  }

  /* ── Attachment ── */
  .detail-attachment {
    margin-bottom: 32px;
  }

  .detail-attachment-label {
    font-size: 9px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.3);
    margin-bottom: 14px;
  }

  .detail-attachment-media {
    border: 1px solid rgba(212,175,55,0.12);
    overflow: hidden;
    margin-bottom: 12px;
  }

  .detail-attachment-media img,
  .detail-attachment-media video {
    display: block;
    max-width: 100%;
    max-height: 420px;
    object-fit: contain;
    background: rgba(0,0,0,0.3);
  }

  .detail-attachment-media iframe {
    display: block;
    width: 100%;
    height: 500px;
    border: none;
  }

  .detail-download {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    border: 1px solid rgba(212,175,55,0.25);
    background: rgba(212,175,55,0.06);
    color: rgba(212,175,55,0.75);
    font-family: 'Geist Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    text-decoration: none;
    transition: background 0.2s, border-color 0.2s, color 0.2s;
  }

  .detail-download:hover {
    background: rgba(212,175,55,0.12);
    border-color: rgba(212,175,55,0.45);
    color: rgba(212,175,55,1);
  }

  /* ── Footer meta row ── */
  .detail-footer {
    display: flex;
    gap: 32px;
    padding-top: 20px;
    border-top: 1px solid rgba(240,235,224,0.07);
    flex-wrap: wrap;
  }

  .detail-footer-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .detail-footer-label {
    font-size: 9px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.25);
  }

  .detail-footer-value {
    font-size: 11px;
    letter-spacing: 0.04em;
    color: rgba(240,235,224,0.45);
  }

  .detail-footer-value.expires {
    color: rgba(224,160,80,0.6);
  }
`;

const FILE_EXT = {
    "image/jpeg":      "jpg",
    "image/png":       "png",
    "image/gif":       "gif",
    "image/webp":      "webp",
    "video/mp4":       "mp4",
    "video/quicktime": "mov",
    "application/pdf": "pdf",
};

export default function MessageDetail({ message, onBack }) {
    const formatTime = (ts) => {
        if (!ts) return "—";
        return new Date(ts * 1000).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    const fileSrc =
        message.file_b64 && message.content_type
            ? `data:${message.content_type};base64,${message.file_b64}`
            : null;

    const isImage = message.content_type?.startsWith("image/");
    const isVideo = message.content_type?.startsWith("video/");
    const isPdf   = message.content_type === "application/pdf";
    const fileExt = FILE_EXT[message.content_type] ?? "bin";

    return (
        <>
            <style>{styles}</style>
            <div className="detail-root">

                {/* Back */}
                <button className="detail-back" onClick={onBack}>
                    <span className="detail-back-arrow">←</span>
                    Back
                </button>

                {/* Header */}
                <div className="detail-header">
                    <p className="detail-eyebrow">Message Detail</p>
                    <h2 className="detail-title">
                        {message.sender_id} → {message.receiver_id}
                    </h2>
                </div>

                {/* From / To / Type meta */}
                <div className="detail-meta">
                    <div className="detail-meta-item">
                        <div className="detail-meta-label">From</div>
                        <div className="detail-meta-value gold">{message.sender_id}</div>
                    </div>
                    <div className="detail-meta-item">
                        <div className="detail-meta-label">To</div>
                        <div className="detail-meta-value">{message.receiver_id}</div>
                    </div>
                    {message.type && (
                        <div className="detail-meta-item">
                            <div className="detail-meta-label">Type</div>
                            <div className="detail-meta-value">{message.type}</div>
                        </div>
                    )}
                </div>

                {/* Message body */}
                {message.content && (
                    <div className="detail-body">
                        <div className="detail-body-label">Message</div>
                        <div className="detail-body-text">{message.content}</div>
                    </div>
                )}

                {/* Attachment */}
                {fileSrc && (
                    <div className="detail-attachment">
                        <div className="detail-attachment-label">Attachment</div>
                        <div className="detail-attachment-media">
                            {isImage && <img src={fileSrc} alt="attachment" />}
                            {isVideo && (
                                <video controls>
                                    <source src={fileSrc} type={message.content_type} />
                                </video>
                            )}
                            {isPdf && <iframe src={fileSrc} title="attachment" />}
                        </div>
                        <a
                            className="detail-download"
                            href={fileSrc}
                            download={`attachment.${fileExt}`}
                        >
                            ↓ Download {fileExt.toUpperCase()}
                        </a>
                    </div>
                )}

                {/* Footer timestamps */}
                <div className="detail-footer">
                    <div className="detail-footer-item">
                        <span className="detail-footer-label">Sent</span>
                        <span className="detail-footer-value">{formatTime(message.created_at)}</span>
                    </div>
                    {message.expires_at && (
                        <div className="detail-footer-item">
                            <span className="detail-footer-label">Expires</span>
                            <span className="detail-footer-value expires">{formatTime(message.expires_at)}</span>
                        </div>
                    )}
                </div>

            </div>
        </>
    );
}