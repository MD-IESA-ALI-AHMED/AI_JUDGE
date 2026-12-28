import React, { useState } from "react";
import { Outlet, Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Toaster, toast } from "react-hot-toast";
import { auth } from "./api/api";

const navClass = ({ isActive }) => `py-1 font-semibold ${isActive ? "bg-pad" : "hover:bg-pad"}`;

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggle = () => {
    document.documentElement.classList.toggle("dark", !dark);
    localStorage.setItem("theme", dark ? "light" : "dark");
    setDark(!dark);
  };
  return (
    <button onClick={toggle} aria-pressed={dark} className="flex items-center gap-2 py-1 font-semibold">
      <span aria-hidden="true" className="h-4 w-4 rounded-full border-2 border-ink" style={{ background: "linear-gradient(90deg, rgb(var(--ink)) 50%, transparent 50%)" }} />
      {dark ? "Light" : "Dark"}
    </button>
  );
}

export default function App() {
  const navigate = useNavigate();
  useLocation(); // re-render on navigation so the nav matches the login state
  const token = auth.getToken();

  const logout = () => {
    auth.logout();
    toast.success("Logged out");
    navigate("/");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b-2 border-ink">
        <nav className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
          <Link to="/" className="text-lg font-extrabold tracking-tight">AI Debate Judge</Link>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-sm sm:gap-x-5 sm:text-base">
            {token ? (
              <>
                <NavLink to="/dashboard" className={navClass}>Your rounds</NavLink>
                <NavLink to="/new-debate" className={navClass}>New round</NavLink>
                <NavLink to="/friends" className={navClass}>Play a friend</NavLink>
                <button onClick={logout} className="py-1 text-soft hover:text-ink">Log out</button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navClass}>Log in</NavLink>
                <Link to="/register" className="btn !py-1.5">Sign up</Link>
              </>
            )}
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main className="flex-grow">
        <Outlet />
      </main>

      <Toaster
        position="bottom-center"
        toastOptions={{ style: { border: "2px solid rgb(var(--ink))", borderRadius: "4px", color: "rgb(var(--ink))", background: "rgb(var(--paper))" } }}
      />
    </div>
  );
}
