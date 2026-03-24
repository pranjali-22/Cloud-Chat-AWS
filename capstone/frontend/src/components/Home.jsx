import { useState } from "react";
import Inbox from "./Inbox";
import Sent from "./Sent";

export default function Home({ user }) {
  const [view, setView] = useState("inbox");

  return (
    <div>
      <h1>Welcome {user?.username} 🎉</h1>

      <button onClick={() => setView("inbox")}>Inbox</button>
      <button onClick={() => setView("sent")}>Sent</button>
      <button>Send Message</button>

      <hr />

      {view === "inbox" && <Inbox user={user} />}
      {view === "sent" && <Sent user={user} />}
    </div>
  );
}