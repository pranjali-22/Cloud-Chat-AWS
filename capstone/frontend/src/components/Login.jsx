import { useState } from "react";
import { users } from "../data/users";

export default function Login({ setPage, setUser }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const handleLogin = () => {
        const found = users.find(
            (u) => u.username === username && u.password === password
        );

        if (found) {
            setUser(found);
            setPage("home");
        } else {
            alert("Invalid username or password");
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