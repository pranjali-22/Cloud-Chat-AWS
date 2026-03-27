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

  .detail-back:hover { color: rgba(212,175,55,0.8); }

  .detail-back-arrow {
    font-size: 14px;
    line-height: 1;
    transition: transform 0.2s;
  }

  .detail-back:hover .detail-back-arrow { transform: translateX(-3px); }

  .detail-eyebrow {
    font-size: 10px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(212,175,55,0.6);
    margin-bottom: 20px;
  }

  /* Meta grid */
  .detail-meta {
    border: 1px solid rgba(240,235,224,0.07);
    margin-bottom: 32px;
    overflow: hidden;
  }

  .detail-meta-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    border-bottom: 1px solid rgba(240,235,224,0.07);
  }

  .detail-meta-row:last-child { border-bottom: none; }

  .detail-meta-cell {
    padding: 14px 18px;
  }

  .detail-meta-cell + .detail-meta-cell {
    border-left: 1px solid rgba(240,235,224,0.07);
  }

  .detail-meta-label {
    font-size: 9px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.3);
    margin-bottom: 5px;
  }

  .detail-meta-value         { font-size: 12px; letter-spacing: 0.05em; color: rgba(240,235,224,0.75); }
  .detail-meta-value.gold    { color: rgba(212,175,55,0.85); }
  .detail-meta-value.muted   { color: rgba(240,235,224,0.4); }
  .detail-meta-value.expires { color: rgba(224,160,80,0.7); }

  /* Body */
  .detail-body { margin-bottom: 32px; }

  .detail-section-label {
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

  /* Attachment */
  .detail-attachment { margin-bottom: 32px; }

  .detail-media-wrap {
    border: 1px solid rgba(212,175,55,0.12);
    overflow: hidden;
    margin-bottom: 12px;
    width: fit-content;
    background: rgba(0,0,0,0.4);
  }

  .detail-media-wrap img  { display: block; max-width: 260px; max-height: 180px; object-fit: contain; }
  .detail-media-wrap video { display: block; max-width: 300px; max-height: 200px; }
  .detail-media-wrap iframe { display: block; width: 360px; height: 260px; border: none; }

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

                <button className="detail-back" onClick={onBack}>
                    <span className="detail-back-arrow">←</span>
                    Back
                </button>

                <p className="detail-eyebrow">Message Detail</p>

                {/* From / To then Sent / Expires */}
                <div className="detail-meta">
                    <div className="detail-meta-row">
                        <div className="detail-meta-cell">
                            <div className="detail-meta-label">From</div>
                            <div className="detail-meta-value gold">{message.sender_id}</div>
                        </div>
                        <div className="detail-meta-cell">
                            <div className="detail-meta-label">To</div>
                            <div className="detail-meta-value">{message.receiver_id}</div>
                        </div>
                    </div>
                    <div className="detail-meta-row">
                        <div className="detail-meta-cell">
                            <div className="detail-meta-label">Sent</div>
                            <div className="detail-meta-value muted">{formatTime(message.created_at)}</div>
                        </div>
                        <div className="detail-meta-cell">
                            <div className="detail-meta-label">Expires</div>
                            <div className={`detail-meta-value ${message.expires_at ? "expires" : "muted"}`}>
                                {formatTime(message.expires_at)}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Body */}
                {message.content && (
                    <div className="detail-body">
                        <div className="detail-section-label">Message</div>
                        <div className="detail-body-text">{message.content}</div>
                    </div>
                )}

                {/* Attachment */}
                {fileSrc && (
                    <div className="detail-attachment">
                        <div className="detail-section-label">Attachment</div>
                        <div className="detail-media-wrap">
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

            </div>
        </>
    );
}