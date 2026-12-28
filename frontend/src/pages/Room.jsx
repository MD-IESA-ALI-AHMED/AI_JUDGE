import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { rooms } from "../api/api";
import { Loading, SIDES } from "../components/Ui";

const POLL_MS = 2500;

const Waiting = ({ children }) => <p role="status" className="py-4 text-lg text-soft">{children}</p>;

export default function Room() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [error, setError] = useState("");
  const [args, setArgs] = useState([]);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setRoom(await rooms.get(code));
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not reach the server");
    }
  }, [code]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (room?.status === "done") navigate(`/debates/${room.debateId}`, { replace: true });
  }, [room?.status, room?.debateId, navigate]);

  const act = async (request) => {
    setBusy(true);
    try {
      setRoom(await request());
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reach the server");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const list = Array.from({ length: room.numPoints }, (_, i) => (args[i] || "").trim());
    if (list.some((a) => !a)) return toast.error("Fill in every argument.");
    act(() => rooms.submit(code, list));
  };

  const copyCode = () =>
    navigator.clipboard?.writeText(room.code).then(() => toast.success("Code copied"));

  if (!room) {
    return error ? (
      <p className="wrap py-16">{error}. <Link to="/friends" className="link">Back to Play a friend</Link></p>
    ) : (
      <Loading />
    );
  }

  const mine = room.submitted[room.side];
  const opponent = room.side === "A" ? "B" : "A";
  const you = SIDES[room.side];

  return (
    <div className="wrap py-10">
      <h1 className="display text-4xl sm:text-6xl">{room.topic}</h1>
      <div className="mt-6 flex flex-wrap items-center gap-3 font-black uppercase">
        <span className="rounded-full bg-for px-4 py-1.5 text-white">{room.hostName}</span>
        <span className="text-soft">vs</span>
        <span className={`rounded-full px-4 py-1.5 ${room.guestName ? "bg-against text-white" : "border-2 border-dashed border-rule text-soft"}`}>{room.guestName || "an empty chair"}</span>
        <span className="ml-1 text-sm font-semibold normal-case text-soft">You are the {you.name.toLowerCase()}.</span>
      </div>
      {error && <p role="alert" className="mt-3 text-opp">{error}. Retrying…</p>}

      {room.status === "waiting" && (
        <div className="block-for mt-8 p-6 text-center sm:p-12">
          <p className="text-xs font-bold uppercase tracking-[.25em]">Send your friend this code</p>
          <p className="my-8 flex justify-center gap-1.5 sm:gap-3" aria-label={room.code}>
            {[...room.code].map((letter, i) => (
              <span key={i} aria-hidden="true" style={{ animationDelay: `${i * 70}ms` }}
                className="page-enter rounded-xl bg-white px-2 py-3 text-3xl font-black text-night sm:px-5 sm:py-5 sm:text-7xl">{letter}</span>
            ))}
          </p>
          <button onClick={copyCode} className="btn-light">Copy code</button>
          <p role="status" className="mt-6 animate-pulse font-semibold">Waiting for them to join…</p>
        </div>
      )}

      {room.status === "writing" && !mine && (
        <form onSubmit={handleSubmit} className={`${you.block} mt-8 p-5 sm:p-8`}>
          <p className="display text-5xl sm:text-7xl">{you.short}</p>
            <div className="mt-6 space-y-5">
            <div className="space-y-5">
              {Array.from({ length: room.numPoints }, (_, i) => (
                <label key={i} className="block">
                  <span className="block font-semibold leading-8">Argument {i + 1}</span>
                  <textarea
                    rows={3}
                    value={args[i] || ""}
                    onChange={(e) => {
                      const next = [...args];
                      next[i] = e.target.value;
                      setArgs(next);
                    }}
                    maxLength={2000}
                    placeholder="Write here…"
                    className="on-block resize-y text-lg"
                  />
                </label>
              ))}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="font-semibold opacity-85">
              {room.submitted[opponent] ? "Your opponent has sent theirs." : "Your opponent can't see these until the verdict."}
            </p>
            <button className="btn-light" disabled={busy}>Send my arguments</button>
          </div>
        </form>
      )}

      {room.status === "writing" && mine && <Waiting>Sent. Waiting for your opponent…</Waiting>}
      {room.status === "judging" && <Waiting>The judge is reading both sides…</Waiting>}

      {room.status === "failed" && (
        <div className="mt-6">
          <p className="mb-4 text-opp">The judge could not be reached. Both sets of arguments are saved.</p>
          <button onClick={() => act(() => rooms.retry(code))} className="btn" disabled={busy}>Try again</button>
        </div>
      )}
    </div>
  );
}
