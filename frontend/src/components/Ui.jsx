import React from "react";

export const SIDES = {
  A: { name: "Proposition", text: "text-pro", border: "border-pro" },
  B: { name: "Opposition", text: "text-opp", border: "border-opp" },
};

export const winnerKey = (winner) => (winner === "Side A" ? "A" : winner === "Side B" ? "B" : null);

export const formatDate = (value) =>
  new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const Loading = ({ children = "Loading…" }) => (
  <p role="status" className="wrap py-16 text-soft">{children}</p>
);

// A score, circled by hand if that side won
export const Score = ({ side, value, won }) => (
  <div>
    <p className={`font-bold ${SIDES[side].text}`}>{SIDES[side].name}</p>
    <div className="relative mt-1 inline-block px-6 py-3">
      <span className="text-6xl font-extrabold tracking-tight">{value}</span>
      <span className="ml-1 text-soft">/10</span>
      {won && (
        <svg className={`pointer-events-none absolute inset-0 h-full w-full ${SIDES[side].text}`} viewBox="0 0 200 100" preserveAspectRatio="none" aria-label="Winner" role="img">
          <path className="ring-path" pathLength="1" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke"
            d="M150 14C110 0 30 4 10 36S30 96 100 95s94-22 92-48S150 6 72 9" />
        </svg>
      )}
    </div>
  </div>
);
