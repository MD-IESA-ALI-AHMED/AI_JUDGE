import React, { useEffect, useState } from "react";

const DURATION = 1500;

// Opening curtain: the switch flips while the count runs. Shown once per visit.
export default function Intro() {
  const [percent, setPercent] = useState(0);
  const [state, setState] = useState(() =>
    sessionStorage.getItem("intro") || matchMedia("(prefers-reduced-motion: reduce)").matches ? "done" : "counting"
  );

  useEffect(() => {
    if (state !== "counting") return undefined;
    const start = performance.now();
    let frame;
    const step = (now) => {
      const p = Math.min(1, (now - start) / DURATION);
      setPercent(Math.round((1 - (1 - p) ** 3) * 100));
      if (p < 1) frame = requestAnimationFrame(step);
      else {
        sessionStorage.setItem("intro", "1");
        setState("leaving");
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [state]);

  useEffect(() => {
    if (state !== "leaving") return undefined;
    const timer = setTimeout(() => setState("done"), 850);
    return () => clearTimeout(timer);
  }, [state]);

  if (state === "done") return null;

  return (
    <div onClick={() => setState("done")}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-paper transition-transform duration-700 ${state === "leaving" ? "-translate-y-full" : ""}`}
      style={{ transitionTimingFunction: "cubic-bezier(.8,0,.15,1)" }}>
      <p className="text-[22vw] font-black leading-none tracking-[-.06em] sm:text-[12rem]">judge.</p>
      <div className="mt-8 flex items-center gap-8">
        <span aria-hidden="true" className={`relative h-20 w-44 rounded-full transition-colors duration-500 ${percent > 55 ? "bg-pro" : "bg-opp"}`}>
          <span className="absolute left-2 top-2 h-16 w-16 rounded-full bg-paper transition-transform duration-500"
            style={{ transform: percent > 55 ? "translateX(6rem)" : "none", transitionTimingFunction: "cubic-bezier(.7,0,.2,1)" }} />
        </span>
        <p role="status" className="text-sm font-semibold uppercase tracking-[.25em]">
          Taking sides<br /><span className="text-pro">{percent}%</span>
        </p>
      </div>
    </div>
  );
}
