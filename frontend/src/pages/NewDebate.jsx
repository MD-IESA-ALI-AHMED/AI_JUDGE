import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { debates } from "../api/api";
import Timer, { formatTime } from "../components/Timer";
import { PageHead, SIDES } from "../components/Ui";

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
      <div className="wrap grid gap-10 py-12 lg:grid-cols-2">
        <div>
          <PageHead label="Set the floor" title="New round" />
          <p className="max-w-sm text-lg text-soft">Name the motion, choose how many arguments each side gets, and decide whether the clock runs.</p>
        </div>
        <form onSubmit={start} className="panel panel-body space-y-6">
          <label className="label">Motion
            <input className="field !text-xl font-bold" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Homework should be optional" pattern=".*\S.*" required />
          </label>
          <label className="label">Arguments per side
            <input className="field !w-28" type="number" min="1" max="15" value={numPoints} onChange={(e) => setNumPoints(Number(e.target.value))} required />
          </label>
          <label className="flex cursor-pointer items-center gap-3 font-semibold">
            <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} className="peer sr-only" />
            <span aria-hidden="true" className={`switch rounded-full peer-focus-visible:ring-4 peer-focus-visible:ring-pro/40 ${timed ? "" : "!bg-soft/50"}`} data-on={timed} />
            Put each side on a clock
          </label>
          {timed && (
            <label className="label">Minutes per side
              <input className="field !w-28" type="number" min="1" max="60" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} required />
            </label>
          )}
          <button className="btn w-full !py-3.5 text-lg">Start the round</button>
        </form>
      </div>
    );
  }

  return (
    <div className="wrap py-10">
      <h1 className="display text-4xl sm:text-6xl">{topic}</h1>

      {step === "floor" ? (
        <>
          <div className={`${SIDES[turn].block} mt-8 p-5 transition-colors duration-700 sm:p-8`}>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[.25em]">
                  <span aria-hidden="true" className="switch !bg-white/30" data-on={turn === "B"} />
                  {SIDES[turn].name} has the floor
                </p>
                <p key={turn} className="page-enter display mt-3 text-6xl sm:text-8xl">{SIDES[turn].short}</p>
                <p className="mt-2 font-semibold opacity-85">Argument {args[turn].length + 1} of {numPoints}</p>
              </div>
              {timed && (
                <div className="flex gap-3">
                  {["A", "B"].map((side) => (
                    <div key={side} className={`rounded-2xl px-4 py-2 transition ${side === turn ? "bg-white text-night" : "bg-black/20"}`}>
                      <p className="text-xs font-bold uppercase tracking-widest">{SIDES[side].short}</p>
                      <Timer remainingTime={time[side]} isActive={side === turn} onTick={tick} />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <textarea
              key={done}
              autoFocus
              rows={6}
              value={draft}
              disabled={outOfTime}
              onChange={(e) => setDraft(e.target.value)}
              aria-label={`${SIDES[turn].name} argument`}
              placeholder={outOfTime ? "No time left." : "Write the argument…"}
              className="on-block !mt-6 resize-y text-lg leading-relaxed"
            />
            <div className="mt-5 flex items-center justify-between gap-4">
              <div className="flex flex-wrap gap-1.5" role="img" aria-label={`${done} of ${numPoints * 2} arguments written`}>
                {Array.from({ length: numPoints * 2 }, (_, i) => (
                  <span key={i} className={`h-2 w-6 rounded-full transition-colors ${i < done ? "bg-white" : "bg-white/30"}`} />
                ))}
              </div>
              <button className="btn-light" onClick={addArgument}>{outOfTime ? "Pass the floor" : "Add argument"}</button>
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="mt-4 text-soft">Read both sides over{timed ? " (editing is closed for a side whose time ran out)" : " and fix anything you like"}, then send them to the judge.</p>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {["A", "B"].map((side) => (
              <section key={side} className={`${SIDES[side].block} p-6`}>
                <h2 className="text-4xl font-black tracking-tight">{SIDES[side].short}</h2>
                {timed && <p className="font-semibold opacity-80">{formatTime(time[side])} left</p>}
                {args[side].map((value, i) => (
                  <textarea key={i} rows={3} className="on-block !mt-3" aria-label={`${SIDES[side].name} argument ${i + 1}`} value={value}
                    readOnly={timed && time[side] <= 0} onChange={(e) => edit(side, i, e.target.value)} />
                ))}
              </section>
            ))}
          </div>
          <button className="btn mt-8 !px-10 !py-4 text-lg" onClick={judge} disabled={busy}>{busy ? "Judging…" : "Judge this round"}</button>
        </>
      )}
    </div>
  );
}
