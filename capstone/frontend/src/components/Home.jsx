import { useState } from "react";
import Inbox from "./Inbox";
import Sent from "./Sent";
import SendMessageModal from "./SendMessageModal";

export default function Home({ user }) {
  const [view, setView] = useState("inbox");
  const [showModal, setShowModal] = useState(false);

  return (
    <div>
      <h1>Welcome {user?.username} 🎉</h1>

      <button onClick={() => setView("inbox")}>Inbox</button>
      <button onClick={() => setView("sent")}>Sent</button>
      <button onClick={() => setShowModal(true)}>
        Send Message
      </button>

      <hr />

      {view === "inbox" && <Inbox user={user} />}
      {view === "sent" && <Sent user={user} />}

      {showModal && (
        <SendMessageModal
          currentUser={user}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}