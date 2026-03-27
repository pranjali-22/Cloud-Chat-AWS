import { useState } from "react";
import { loginUser } from "../services/auth";

export default function Login({ setPage, setUser }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

    const handleLogin = async () => {
        try {
            const res = await loginUser({ username, password });

            setUser(res);

            // ✅ Save to localStorage
            localStorage.setItem("user", JSON.stringify(res));

            alert("Login successful ✅");
            setPage("home");

        } catch (err) {
            alert(err.message);
        }
    };

  return (
    <div>
      <h2>Login</h2>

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

      <button onClick={handleLogin}>Login</button>

      <p onClick={() => setPage("signup")} style={{ cursor: "pointer" }}>
        Go to Signup
      </p>
    </div>
  );
}