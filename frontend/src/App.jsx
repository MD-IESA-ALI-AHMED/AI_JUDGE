import React, { useEffect, useState } from "react";
import { Outlet, Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Toaster, toast } from "react-hot-toast";
import { auth } from "./api/api";

const navClass = ({ isActive }) =>
  `rounded-full px-3 py-1.5 font-semibold transition-colors duration-300 ${isActive ? "bg-tint" : "hover:bg-tint"}`;

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggle = () => {
    document.documentElement.classList.toggle("dark", !dark);
    localStorage.setItem("theme", dark ? "light" : "dark");
    setDark(!dark);
  };
  return (
    <button onClick={toggle} aria-pressed={dark} className="flex items-center gap-2 rounded-full border border-rule bg-surface/70 px-3 py-1.5 font-semibold backdrop-blur">
      <span aria-hidden="true" className="switch" data-on={dark} />
      <span className="sr-only sm:not-sr-only">{dark ? "Light" : "Dark"}</span>
    </button>
  );
}

export default function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const token = auth.getToken();
  const landing = pathname === "/";

  useEffect(() => {
    window.scrollTo(0, 0); // braces matter: scrollTo can return a promise, which React would treat as cleanup
  }, [pathname]);

  const logout = () => {
    auth.logout();
    toast.success("Logged out");
    navigate("/");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className={`top-0 z-40 w-full ${landing ? "absolute sm:fixed" : "sm:sticky border-b border-rule bg-paper/70 backdrop-blur-xl"}`}>
        <nav className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
          <Link to="/" aria-label="AI Debate Judge, home" className="text-3xl font-black leading-none tracking-[-.06em]">judge<span className="text-pro">.</span></Link>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm sm:gap-x-5 sm:text-base">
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

      {!landing && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
          <div className="absolute -right-40 -top-40 h-[36rem] w-[36rem] rounded-full bg-pro/20 blur-[110px]" />
          <div className="absolute -bottom-48 -left-40 h-[34rem] w-[34rem] rounded-full bg-opp/20 blur-[110px]" />
        </div>
      )}

      <main className="flex-grow">
        <div key={pathname} className={landing ? "" : "page-enter"}>
          <Outlet />
        </div>
      </main>

      <Toaster
        position="bottom-center"
        toastOptions={{ style: { border: "1px solid rgb(var(--rule))", borderRadius: "999px", color: "rgb(var(--ink))", background: "rgb(var(--surface))" } }}
      />
    </div>
  );
}
