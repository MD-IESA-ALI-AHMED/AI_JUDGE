import React, { useEffect, useRef } from "react";

export const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// Counts down once a second while active. Typing and re-renders don't restart it.
export default function Timer({ remainingTime, isActive, onTick }) {
  const tick = useRef(onTick);
  tick.current = onTick;

  useEffect(() => {
    if (!isActive) return undefined;
    const interval = setInterval(() => tick.current(), 1000);
    return () => clearInterval(interval);
  }, [isActive]);

  return (
    <span className={`block text-3xl font-extrabold ${remainingTime < 30 ? "animate-pulse" : ""}`}>
      {formatTime(remainingTime)}
    </span>
  );
}
