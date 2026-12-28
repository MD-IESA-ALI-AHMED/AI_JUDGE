import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { auth } from "../api/api";

export default function AuthForm({ mode }) {
  const signup = mode === "register";
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await (signup ? auth.register(form) : auth.login({ email: form.email, password: form.password }));
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wrap grid items-stretch gap-6 py-10 lg:grid-cols-2">
      <div aria-hidden="true" className={`${signup ? "block-for" : "block-against"} hidden flex-col justify-between p-12 lg:flex`}>
        <span className="text-4xl font-black tracking-[-.06em]">judge.</span>
        <p className="display text-7xl">{signup ? <>Pick<br />a side.</> : <>Back<br />to the<br />floor.</>}</p>
        <span className="switch !h-16 !w-32 !bg-black/25 after:!h-12 after:!w-12 after:!left-2 after:!top-2 data-[on=true]:after:!translate-x-16" data-on={signup} />
      </div>
      <div className="panel panel-body">
      <h1 className="display text-5xl">{signup ? "Join in" : "Log in"}<span className={signup ? "text-pro" : "text-opp"}>.</span></h1>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {signup && (
          <label className="label">Name
            <input className="field" name="username" value={form.username} onChange={set} autoComplete="username" required />
          </label>
        )}
        <label className="label">Email
          <input className="field" name="email" type="email" value={form.email} onChange={set} autoComplete="email" required />
        </label>
        <label className="label">Password
          <input className="field" name="password" type={show ? "text" : "password"} value={form.password} onChange={set} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} required />
        </label>
        {signup && <p className="!mt-2 text-sm text-soft">At least 8 characters.</p>}
        <label className="flex items-center gap-2 text-soft">
          <input type="checkbox" checked={show} onChange={() => setShow(!show)} className="accent-ink" /> Show password
        </label>
        <button className="btn w-full" disabled={busy}>{busy ? "One moment…" : signup ? "Sign up" : "Log in"}</button>
      </form>
      <p className="mt-6">
        {signup ? "Have an account? " : "New here? "}
        <Link className="link" to={signup ? "/login" : "/register"}>{signup ? "Log in" : "Sign up"}</Link>
      </p>
      </div>
    </div>
  );
}
