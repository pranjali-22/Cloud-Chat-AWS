import { useState } from "react";
import { registerUser } from "../services/auth";

export default function Signup({ setPage }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  const handleSignup = async () => {
    try {
      await registerUser({
        username,
        password,
        display_name: displayName,
      });

      alert("Signup successful ✅");
      setPage("login");

    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div>
      <h2>Signup</h2>

      <input
        placeholder="Username"
        onChange={(e) => setUsername(e.target.value)}
      />
      <br />

      <input
        type="password"
        placeholder="Password"
        onChange={(e) => setPassword(e.target.value)}
      />
      <br />

      <input
        placeholder="Display Name"
        onChange={(e) => setDisplayName(e.target.value)}
      />
      <br />

      <button onClick={handleSignup}>Signup</button>

      <p onClick={() => setPage("login")} style={{ cursor: "pointer" }}>
        Back to Login
      </p>
    </div>
  );
}