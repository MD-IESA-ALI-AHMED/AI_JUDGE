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
      <h1 className="page-title">{room.topic}</h1>
      <p className="mt-3 text-lg">
        <span className="font-bold text-pro">{room.hostName}</span> against <span className="font-bold text-opp">{room.guestName || "an empty chair"}</span>.
        <span className="text-soft"> You are the {you.name.toLowerCase()}.</span>
      </p>
      {error && <p role="alert" className="mt-3 text-opp">{error}. Retrying…</p>}

      {room.status === "waiting" && (
        <div className="pad mt-8 border-2 border-ink">
          <div className="pad-body">
            <p className="font-semibold leading-8">Send your friend this code.</p>
            <p className="my-8 font-hand text-5xl tracking-[0.3em] sm:text-6xl">{room.code}</p>
            <button onClick={copyCode} className="btn">Copy code</button>
            <Waiting>Waiting for them to join…</Waiting>
          </div>
        </div>
      )}

      {room.status === "writing" && !mine && (
        <form onSubmit={handleSubmit} className="mt-8">
          <div className="pad border-2 border-ink">
            <div className="pad-body space-y-8">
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
                    className={`pad-field ${you.text}`}
                  />
                </label>
              ))}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="text-soft">
              {room.submitted[opponent] ? "Your opponent has sent theirs." : "Your opponent can't see these until the verdict."}
            </p>
            <button className="btn" disabled={busy}>Send my arguments</button>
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
