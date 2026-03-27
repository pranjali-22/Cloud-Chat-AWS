import { useState, useEffect } from "react";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Home from "./components/Home";
import Header from "./components/Header";

const globalStyles = `
  *, *::before, *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  html, body, #root {
    height: 100%;
  }

  body {
    background: #0a0a0a;
    color: #f0ebe0;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  /* Scrollbar styling */
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: #0a0a0a; }
  ::-webkit-scrollbar-thumb { background: rgba(212,175,55,0.2); border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(212,175,55,0.4); }

  /* Page transition */
  .page-wrap {
    animation: pageFade 0.35s ease both;
  }

  @keyframes pageFade {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
`;

export default function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // Auto-login on refresh
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
        setPage("home");
      } catch {
        localStorage.removeItem("user");
      }
    }
    setReady(true);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("user");
    setUser(null);
    setPage("login");
  };

  // Don't flash login screen before checking localStorage
  if (!ready) return null;

  return (
      <>
        <style>{globalStyles}</style>

        {user && <Header user={user} onLogout={handleLogout} />}

        <div className="page-wrap" key={page}>
          {!user && page === "login" && (
              <Login setPage={setPage} setUser={setUser} />
          )}

          {!user && page === "signup" && (
              <Signup setPage={setPage} />
          )}

          {user && (
              <Home user={user} />
          )}
        </div>
      </>
  );
}