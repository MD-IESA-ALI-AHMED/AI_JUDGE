import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { rooms } from "../api/api";
import { PageHead } from "../components/Ui";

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
    <div className="wrap py-12">
      <PageHead label="Two players, one motion" title="Play a friend" dot="text-opp" />
      <div className="grid gap-5 md:grid-cols-2">
        <form onSubmit={handleCreate} className="block-for lift space-y-5 p-6 sm:p-9">
          <h2 className="display text-4xl">Open a room</h2>
          <p className="font-semibold opacity-85">You argue for the motion.</p>
          <label className="label">Motion
            <input className="on-block" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Homework should be optional" maxLength={300} required />
          </label>
          <label className="label">Arguments per side
            <input className="on-block !w-28" type="number" min="1" max="15" value={numPoints} onChange={(e) => setNumPoints(e.target.value)} required />
          </label>
          <button className="btn-light" disabled={busy}>Open room</button>
        </form>

        <form onSubmit={handleJoin} className="block-against lift space-y-5 p-6 sm:p-9">
          <h2 className="display text-4xl">Join a room</h2>
          <p className="font-semibold opacity-85">You argue against it.</p>
          <label className="label">Room code
            <input className="on-block !py-5 text-center !text-5xl !font-black uppercase tracking-[.2em]" value={code} onChange={(e) => setCode(e.target.value.trim().toUpperCase())} minLength={6} maxLength={6} autoComplete="off" required />
          </label>
          <button className="btn-light" disabled={busy}>Join room</button>
        </form>
      </div>
    </div>
  );
}
