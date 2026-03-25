import { useState } from "react";
import { users } from "../data/users";

export default function Signup({ setPage }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [displayName, setDisplayName] = useState(""); // ✅ NEW

    const handleSignup = () => {
        const exists = users.find((u) => u.username === username);

        if (exists) {
            alert("Username already exists, choose another");
            return;
        }

        if (!displayName) {
            alert("Display name is required");
            return;
        }

        // Fake signup (no persistence)
        console.log({
            username,
            password,
            displayName,
        });

        alert("Signup successful ✅");
        setPage("login");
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
                placeholder="Display Name"   // ✅ NEW INPUT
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