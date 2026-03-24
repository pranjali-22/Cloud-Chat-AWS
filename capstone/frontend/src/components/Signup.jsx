import { useState } from "react";

// Hardcoded usernames
const existingUsernames = ["testuser", "john", "alice"];

export default function Signup({ setPage }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");

  const handleSignup = () => {
    if (existingUsernames.includes(username)) {
      alert("Username already exists, please change it");
      return;
    }

    // Fake success
    alert("Signup successful! Please login.");
    setPage("login");
  };

  return (
    <div>
      <h2>Signup</h2>

      <input
        placeholder="Email"
        onChange={(e) => setEmail(e.target.value)}
      />
      <br />

      <input
        type="password"
        placeholder="Password"
        onChange={(e) => setPassword(e.target.value)}
      />
      <br />

      <input
        placeholder="Username"
        onChange={(e) => setUsername(e.target.value)}
      />
      <br />

      <button onClick={handleSignup}>Signup</button>

      <p onClick={() => setPage("login")} style={{ cursor: "pointer" }}>
        Back to Login
      </p>
    </div>
  );
}