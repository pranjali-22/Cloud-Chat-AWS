import { useState, useEffect } from "react";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Home from "./components/Home";

export default function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);

  // ✅ Auto-login on refresh
  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      setUser(JSON.parse(storedUser));
      setPage("home");
    }
  }, []);

  // ✅ Logout function (pass to Home)
  const handleLogout = () => {
    localStorage.removeItem("user");
    setUser(null);
    setPage("login");
  };

  return (
      <div>
        {!user && page === "login" && (
            <Login setPage={setPage} setUser={setUser} />
        )}

        {!user && page === "signup" && (
            <Signup setPage={setPage} />
        )}

        {user && (
            <Home user={user} onLogout={handleLogout} />
        )}
      </div>
  );
}