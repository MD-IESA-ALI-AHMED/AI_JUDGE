import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { debates } from "../api/api";
import Timer, { formatTime } from "../components/Timer";
import { SIDES } from "../components/Ui";

const RAN_OUT = "Time ran out before this argument was made.";

export default function NewDebate() {
  const navigate = useNavigate();
  const [step, setStep] = useState("setup");
  const [topic, setTopic] = useState("");
  const [numPoints, setNumPoints] = useState(3);
  const [timed, setTimed] = useState(false);
  const [minutes, setMinutes] = useState(5);
  const [args, setArgs] = useState({ A: [], B: [] });
  const [time, setTime] = useState({ A: 0, B: 0 });
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const done = args.A.length + args.B.length;
  const turn = args.A.length > args.B.length ? "B" : "A";
  const outOfTime = timed && time[turn] <= 0;

  const start = (e) => {
    e.preventDefault();
    setTime({ A: minutes * 60, B: minutes * 60 });
    setStep("floor");
  };

  const record = (text) => {
    const next = { ...args, [turn]: [...args[turn], text] };
    setArgs(next);
    setDraft("");
    if (next.A.length === numPoints && next.B.length === numPoints) setStep("review");
  };

  const tick = () => {
    if (time[turn] <= 0) return;
    setTime({ ...time, [turn]: time[turn] - 1 });
    if (time[turn] === 1) toast(`${SIDES[turn].name} is out of time`);
  };

  const addArgument = () => {
    if (outOfTime) return record(draft.trim() || RAN_OUT);
    if (!draft.trim()) return toast.error("Write the argument first.");
    record(draft.trim());
  };

  const edit = (side, i, value) =>
    setArgs({ ...args, [side]: args[side].map((a, j) => (j === i ? value : a)) });

  const judge = async () => {
    if ([...args.A, ...args.B].some((a) => !a.trim())) return toast.error("No argument can be empty.");
    setBusy(true);
    try {
      const data = await debates.submitDebate({
        topic: topic.trim(),
        sideA: args.A.join(" "),
        sideB: args.B.join(" "),
        timeEnabled: timed,
        timePerSide: minutes * 60,
      });
      navigate(`/debates/${data.debate.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "The judge could not be reached. Your arguments are still here.");
      setBusy(false);
    }
  };

  if (step === "setup") {
    return (
      <form onSubmit={start} className="mx-auto w-full max-w-xl space-y-6 px-5 py-10">
        <h1 className="page-title">New round</h1>
        <label className="label">Motion
          <input className="field" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Homework should be optional" pattern=".*\S.*" required />
        </label>
        <label className="label">Arguments per side
          <input className="field !w-28" type="number" min="1" max="15" value={numPoints} onChange={(e) => setNumPoints(Number(e.target.value))} required />
        </label>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} className="accent-ink" /> Put each side on a clock
        </label>
        {timed && (
          <label className="label">Minutes per side
            <input className="field !w-28" type="number" min="1" max="60" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} required />
          </label>
        )}
        <button className="btn">Start the round</button>
      </form>
    );
  }

  return (
    <div className="wrap py-10">
      <h1 className="page-title">{topic}</h1>

      {step === "floor" ? (
        <>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <p className="text-lg">
              <strong className={SIDES[turn].text}>{SIDES[turn].name}</strong> has the floor.
              <span className="text-soft"> Argument {args[turn].length + 1} of {numPoints}.</span>
            </p>
            {timed && (
              <div className="flex gap-8">
                {["A", "B"].map((side) => (
                  <div key={side} className={side === turn ? "" : "opacity-40"}>
                    <p className={`text-sm font-bold ${SIDES[side].text}`}>{SIDES[side].name}</p>
                    <Timer remainingTime={time[side]} isActive={side === turn} onTick={tick} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pad mt-4 border-2 border-ink">
            <div className="pad-body">
              <textarea
                key={done}
                autoFocus
                rows={6}
                value={draft}
                disabled={outOfTime}
                onChange={(e) => setDraft(e.target.value)}
                aria-label={`${SIDES[turn].name} argument`}
                placeholder={outOfTime ? "No time left." : "Write the argument…"}
                className={`pad-field ${SIDES[turn].text}`}
              />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="text-sm text-soft">{done} of {numPoints * 2} written</p>
            <button className="btn" onClick={addArgument}>{outOfTime ? "Pass the floor" : "Add argument"}</button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-4 text-soft">Read both sides over{timed ? " (editing is closed for a side whose time ran out)" : " and fix anything you like"}, then send them to the judge.</p>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            {["A", "B"].map((side) => (
              <section key={side} className={`border-t-4 pt-4 ${SIDES[side].border}`}>
                <h2 className={`font-extrabold ${SIDES[side].text}`}>
                  {SIDES[side].name}{timed && <span className="font-normal text-soft">, {formatTime(time[side])} left</span>}
                </h2>
                {args[side].map((value, i) => (
                  <textarea key={i} rows={3} className="field" aria-label={`${SIDES[side].name} argument ${i + 1}`} value={value}
                    readOnly={timed && time[side] <= 0} onChange={(e) => edit(side, i, e.target.value)} />
                ))}
              </section>
            ))}
          </div>
          <button className="btn mt-8" onClick={judge} disabled={busy}>{busy ? "Judging…" : "Judge this round"}</button>
        </>
      )}
    </div>
  );
}
