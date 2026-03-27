import { useState } from "react";
import { registerUser } from "../services/auth";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300&family=Geist+Mono:wght@300;400&display=swap');

  .signup-root {
    min-height: 100vh;
    background: #0a0a0a;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Geist Mono', monospace;
    position: relative;
    overflow: hidden;
  }

  .signup-root::before {
    content: '';
    position: absolute;
    width: 600px;
    height: 600px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(212,175,55,0.06) 0%, transparent 70%);
    bottom: -100px;
    left: -100px;
    pointer-events: none;
  }

  .signup-root::after {
    content: '';
    position: absolute;
    width: 400px;
    height: 400px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(212,175,55,0.04) 0%, transparent 70%);
    top: -80px;
    right: -80px;
    pointer-events: none;
  }

  .signup-card {
    width: 420px;
    padding: 56px 48px;
    border: 1px solid rgba(212,175,55,0.15);
    background: rgba(255,255,255,0.02);
    backdrop-filter: blur(12px);
    position: relative;
    animation: fadeUp 0.6s ease both;
  }

  .signup-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(212,175,55,0.5), transparent);
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .signup-eyebrow {
    font-family: 'Geist Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(212,175,55,0.7);
    margin-bottom: 12px;
  }

  .signup-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 42px;
    font-weight: 300;
    color: #f0ebe0;
    line-height: 1;
    margin: 0 0 48px 0;
    letter-spacing: -0.01em;
  }

  .signup-title em {
    font-style: italic;
    color: rgba(212,175,55,0.9);
  }

  .field {
    margin-bottom: 24px;
    position: relative;
  }

  .field label {
    display: block;
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.4);
    margin-bottom: 10px;
  }

  .field input {
    width: 100%;
    background: rgba(255,255,255,0.03);
    border: none;
    border-bottom: 1px solid rgba(212,175,55,0.3);
    color: #f0ebe0;
    font-family: 'Geist Mono', monospace;
    font-size: 14px;
    padding: 14px 0;
    outline: none;
    transition: border-color 0.2s, background 0.2s;
    box-sizing: border-box;
    letter-spacing: 0.05em;
  }

  .field input::placeholder {
    color: rgba(240,235,224,0.2);
    letter-spacing: 0.05em;
  }

  .field input:focus {
    border-bottom-color: rgba(212,175,55,0.8);
    background: rgba(212,175,55,0.03);
  }

  .field-hint {
    font-size: 10px;
    letter-spacing: 0.05em;
    color: rgba(240,235,224,0.2);
    margin-top: 6px;
    display: block;
  }

  .error-msg {
    font-size: 11px;
    color: #e07070;
    letter-spacing: 0.05em;
    margin-top: 4px;
    min-height: 16px;
    display: block;
  }

  .success-msg {
    font-size: 11px;
    color: rgba(100,200,120,0.85);
    letter-spacing: 0.05em;
    margin-top: 4px;
    min-height: 16px;
    display: block;
  }

  .signup-btn {
    width: 100%;
    margin-top: 32px;
    padding: 16px;
    background: rgba(212,175,55,0.12);
    border: 1px solid rgba(212,175,55,0.35);
    color: rgba(212,175,55,0.95);
    font-family: 'Geist Mono', monospace;
    font-size: 11px;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    cursor: pointer;
    transition: background 0.2s, border-color 0.2s, color 0.2s;
  }

  .signup-btn:hover:not(:disabled) {
    background: rgba(212,175,55,0.2);
    border-color: rgba(212,175,55,0.6);
    color: #d4af37;
  }

  .signup-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .btn-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .spinner {
    width: 12px; height: 12px;
    border: 1px solid rgba(212,175,55,0.3);
    border-top-color: rgba(212,175,55,0.9);
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    display: inline-block;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  .divider {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 36px;
  }

  .divider::before, .divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: rgba(240,235,224,0.08);
  }

  .divider span {
    font-size: 10px;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.25);
  }

  .login-link {
    margin-top: 20px;
    text-align: center;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: rgba(240,235,224,0.3);
  }

  .login-link button {
    background: none;
    border: none;
    padding: 0;
    margin-left: 6px;
    font-family: 'Geist Mono', monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: rgba(212,175,55,0.7);
    cursor: pointer;
    text-decoration: underline;
    text-decoration-color: rgba(212,175,55,0.3);
    transition: color 0.2s;
  }

  .login-link button:hover {
    color: rgba(212,175,55,1);
  }

  .corner-mark {
    position: absolute;
    bottom: -1px; right: -1px;
    width: 20px; height: 20px;
    border-bottom: 1px solid rgba(212,175,55,0.4);
    border-right: 1px solid rgba(212,175,55,0.4);
  }
`;

export default function Signup({ setPage }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSignup = async () => {
        setError("");
        setSuccess("");

        if (!username || !password || !displayName) {
            setError("Please fill in all fields.");
            return;
        }

        if (password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }

        setLoading(true);
        try {
            await registerUser({ username, password, display_name: displayName });
            setSuccess("Account created — redirecting…");
            setTimeout(() => setPage("login"), 1200);
        } catch (err) {
            setError(err.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") handleSignup();
    };

    return (
        <>
            <style>{styles}</style>
            <div className="signup-root">
                <div className="signup-card">
                    <div className="corner-mark" />
                    <p className="signup-eyebrow">Get started</p>
                    <h1 className="signup-title">Create <em>account</em></h1>

                    <div className="field">
                        <label>Display Name</label>
                        <input
                            placeholder="How you'll appear"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            onKeyDown={handleKeyDown}
                            autoComplete="name"
                        />
                    </div>

                    <div className="field">
                        <label>Username</label>
                        <input
                            placeholder="your_handle"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            onKeyDown={handleKeyDown}
                            autoComplete="username"
                        />
                    </div>

                    <div className="field">
                        <label>Password</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onKeyDown={handleKeyDown}
                            autoComplete="new-password"
                        />
                        <span className="field-hint">Minimum 6 characters</span>
                    </div>

                    {error && <span className="error-msg">{error}</span>}
                    {success && <span className="success-msg">{success}</span>}

                    <button
                        className="signup-btn"
                        onClick={handleSignup}
                        disabled={loading}
                    >
            <span className="btn-inner">
              {loading && <span className="spinner" />}
                {loading ? "Creating account" : "Create account"}
            </span>
                    </button>

                    <div className="divider"><span>or</span></div>

                    <p className="login-link">
                        Already have an account?
                        <button onClick={() => setPage("login")}>Sign in</button>
                    </p>
                </div>
            </div>
        </>
    );
}