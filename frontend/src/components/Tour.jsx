import React, { useRef, useState, useSyncExternalStore } from "react";

const SCREENS = [
  { id: "floor", title: "Take the floor", text: "Sides alternate, each against its own clock." },
  { id: "verdict", title: "Read the verdict", text: "A score out of ten for each side, the winner circled, and what to fix." },
  { id: "room", title: "Invite a friend", text: "Share a six-character code. Arguments stay hidden until both are in." },
  { id: "rounds", title: "Keep your record", text: "Every judged round is saved to your account." },
];

const subscribe = (notify) => {
  const watch = new MutationObserver(notify);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => watch.disconnect();
};
const theme = () => (document.documentElement.classList.contains("dark") ? "dark" : "light");

// Screenshots of the real app, in whichever theme the visitor is using
export default function Tour() {
  const [active, setActive] = useState(0);
  const mode = useSyncExternalStore(subscribe, theme);
  const frame = useRef(null);
  const screen = SCREENS[active];

  const tilt = (e) => {
    if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    frame.current.style.transform = `rotateY(${x * 9}deg) rotateX(${-y * 9}deg)`;
  };
  const rest = () => { frame.current.style.transform = ""; };

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1fr_2fr]">
      <div role="tablist" aria-label="Product tour" className="grid grid-cols-2 gap-2 lg:grid-cols-1">
        {SCREENS.map((s, i) => (
          <button key={s.id} role="tab" aria-selected={i === active} onClick={() => setActive(i)}
            className={`rounded border-2 p-3 text-left ${i === active ? "border-ink bg-pad" : "border-transparent hover:border-rule"}`}>
            <span className="block font-extrabold">{s.title}</span>
            <span className="mt-1 hidden text-sm text-soft lg:block">{s.text}</span>
          </button>
        ))}
      </div>
      <figure>
        <div onPointerMove={tilt} onPointerLeave={rest} style={{ perspective: "1100px" }}>
          <div ref={frame} className="overflow-hidden rounded-lg border-2 border-ink bg-paper transition-transform duration-150 ease-out" style={{ boxShadow: "14px 14px 0 rgb(var(--pad))" }}>
            <div aria-hidden="true" className="flex gap-1.5 border-b-2 border-ink px-3 py-2">
              {["bg-opp", "bg-pad", "bg-pro"].map((c) => <span key={c} className={`h-2.5 w-2.5 rounded-full border border-ink ${c}`} />)}
            </div>
            <img src={`/shots/${screen.id}-${mode}.jpg`} alt={`${screen.title}: ${screen.text}`} width="1200" height="750" loading="lazy" className="block h-auto w-full" />
          </div>
        </div>
        <figcaption className="mt-6 text-sm text-soft">{screen.text} Shown with sample data.</figcaption>
      </figure>
    </div>
  );
}
