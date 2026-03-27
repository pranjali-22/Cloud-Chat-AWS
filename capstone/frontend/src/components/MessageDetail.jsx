export default function MessageDetail({ message, onBack }) {
    const formatTime = (ts) => {
        if (!ts) return "";
        return new Date(ts * 1000).toLocaleString();
    };

    const fileSrc =
        message.file_b64 && message.content_type
            ? `data:${message.content_type};base64,${message.file_b64}`
            : null;

    const isImage = message.content_type?.startsWith("image/");
    const isVideo = message.content_type?.startsWith("video/");
    const isPdf   = message.content_type === "application/pdf";

    const fileExtension = {
        "image/jpeg":      "jpg",
        "image/png":       "png",
        "image/gif":       "gif",
        "image/webp":      "webp",
        "video/mp4":       "mp4",
        "video/quicktime": "mov",
        "application/pdf": "pdf",
    }[message.content_type] ?? "bin";

    return (
        <div>
            <button onClick={onBack}>⬅ Back</button>

            <h2>Message Detail</h2>

            <p><strong>From:</strong> {message.sender_id}</p>
            <p><strong>To:</strong> {message.receiver_id}</p>

            {/* TEXT */}
            {message.content && (
                <p><strong>Message:</strong> {message.content}</p>
            )}

            {/* ATTACHMENT */}
            {fileSrc && (
                <div>
                    <strong>Attachment:</strong>
                    <br />

                    {/* Image */}
                    {isImage && (
                        <img
                            src={fileSrc}
                            alt="attachment"
                            style={{ maxWidth: "300px", marginTop: "10px", borderRadius: "8px" }}
                        />
                    )}

                    {/* Video */}
                    {isVideo && (
                        <video
                            controls
                            style={{ maxWidth: "300px", marginTop: "10px", borderRadius: "8px" }}
                        >
                            <source src={fileSrc} type={message.content_type} />
                        </video>
                    )}

                    {/* PDF */}
                    {isPdf && (
                        <iframe
                            src={fileSrc}
                            title="attachment"
                            style={{ width: "100%", height: "500px", marginTop: "10px" }}
                        />
                    )}

                    {/* ✅ FIXED DOWNLOAD LINK */}
                    <br />
                    <a
                        href={fileSrc}
                        download={`attachment.${fileExtension}`}
                    >
                        ⬇ Download {fileExtension.toUpperCase()}
                    </a>
                </div>
            )}

            <p><strong>Created:</strong> {formatTime(message.created_at)}</p>
            <p><strong>Expires:</strong> {formatTime(message.expires_at)}</p>
            <p><strong>Type:</strong> {message.type}</p>
        </div>
    );
}