import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { rooms } from "../api/api";

export default function Friends() {
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");
  const [numPoints, setNumPoints] = useState(3);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const enter = async (request) => {
    setBusy(true);
    try {
      const room = await request();
      navigate(`/friends/${room.code}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reach the server");
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = (e) => {
    e.preventDefault();
    enter(() => rooms.create({ topic, numPoints: Number(numPoints) }));
  };

  const handleJoin = (e) => {
    e.preventDefault();
    enter(() => rooms.join(code));
  };

  return (
    <div className="wrap py-10">
      <h1 className="page-title">Play a friend</h1>
      <div className="mt-8 grid border-2 border-ink md:grid-cols-2">
        <form onSubmit={handleCreate} className="space-y-5 p-6 sm:p-8">
          <h2 className="text-xl font-extrabold">Open a room</h2>
          <p className="text-soft">You take the <span className="font-bold text-pro">proposition</span>.</p>
          <label className="label">Motion
            <input className="field" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Homework should be optional" maxLength={300} required />
          </label>
          <label className="label">Arguments per side
            <input className="field !w-28" type="number" min="1" max="15" value={numPoints} onChange={(e) => setNumPoints(e.target.value)} required />
          </label>
          <button className="btn" disabled={busy}>Open room</button>
        </form>

        <form onSubmit={handleJoin} className="pad space-y-5 border-t-2 border-ink p-6 pl-14 sm:p-8 sm:pl-14 md:border-l-2 md:border-t-0">
          <h2 className="text-xl font-extrabold">Join a room</h2>
          <p>You take the <span className="font-bold text-opp">opposition</span>.</p>
          <label className="label">Room code
            <input className="field text-center font-hand !text-3xl uppercase tracking-[0.3em]" value={code} onChange={(e) => setCode(e.target.value.trim().toUpperCase())} minLength={6} maxLength={6} autoComplete="off" required />
          </label>
          <button className="btn" disabled={busy}>Join room</button>
        </form>
      </div>
    </div>
  );
}
