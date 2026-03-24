import { useState } from "react";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Home from "./components/Home";

export default function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);

  return (
    <div>
      {page === "login" && (
        <Login
          setPage={setPage}
          setUser={setUser}
        />
      )}

      {page === "signup" && (
        <Signup setPage={setPage} />
      )}

      {page === "home" && <Home user={user} />}
    </div>
  );
}