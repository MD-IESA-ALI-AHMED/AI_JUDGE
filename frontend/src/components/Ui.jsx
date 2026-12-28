import React, { useEffect, useState } from "react";

export const SIDES = {
  A: { name: "Proposition", short: "For", text: "text-pro", block: "block-for", bg: "bg-for" },
  B: { name: "Opposition", short: "Against", text: "text-opp", block: "block-against", bg: "bg-against" },
};

export const winnerKey = (winner) => (winner === "Side A" ? "A" : winner === "Side B" ? "B" : null);

export const formatDate = (value) =>
  new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const Loading = ({ children = "Loading…" }) => (
  <p role="status" className="wrap flex items-center gap-3 py-24 font-bold uppercase tracking-[.25em] text-soft">
    <span aria-hidden="true" className="switch animate-pulse" data-on="true" />{children}
  </p>
);

// The same heading rhythm as the landing page: small line label, huge title, coloured full stop
export const PageHead = ({ label, title, dot = "text-pro", children }) => (
  <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
    <div>
      <p className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[.25em]">
        <span aria-hidden="true" className="h-px w-8 bg-ink" />{label}
      </p>
      <h1 className="display text-5xl sm:text-7xl">{title}<span className={dot}>.</span></h1>
    </div>
    {children}
  </header>
);

function useCountUp(target) {
  const [value, setValue] = useState(() => (matchMedia("(prefers-reduced-motion: reduce)").matches ? target : 0));
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setValue(target);
    let frame;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / 900);
      setValue(target * (1 - (1 - p) ** 3));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return Math.round(value * 10) / 10;
}

const ScoreBlock = ({ side, score, won }) => {
  const shown = useCountUp(score);
  return (
    <div className={`${SIDES[side].block} p-6 sm:p-9 ${won ? "sm:flex-[1.4]" : "sm:flex-1"}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-2xl font-black uppercase tracking-tight">{SIDES[side].short}</p>
        {won && <span className="rounded-full bg-white px-3 py-1 text-xs font-black uppercase tracking-widest text-night">Winner</span>}
      </div>
      <p className="mt-4 text-[6rem] font-black leading-none tracking-[-.06em] sm:text-[9rem]">
        {shown}<span className="text-2xl tracking-normal opacity-70">/10</span>
      </p>
      <p className="font-semibold opacity-80">{SIDES[side].name}</p>
    </div>
  );
};

// The two scores face to face; the winner's block is the wider one
export const Scoreboard = ({ a, b }) => (
  <div className="flex flex-col gap-4 sm:flex-row">
    <ScoreBlock side="A" score={a} won={a > b} />
    <ScoreBlock side="B" score={b} won={b > a} />
  </div>
);
