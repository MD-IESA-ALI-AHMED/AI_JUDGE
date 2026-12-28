import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { auth } from "../api/api";
import Intro from "../components/Intro";
import Tour from "../components/Tour";

// three.js is large, so only the landing page downloads it
const Scene = lazy(() => import("../components/Scene"));

// Example arguments with made-up scores; nothing here calls the model
const CHOICES = {
  A: [
    { text: "Uniforms are good because I say so.", score: 2.3 },
    { text: "Uniforms make mornings simpler for families.", score: 5.4 },
    { text: "Uniforms remove the daily contest over who can afford what.", score: 7.8 },
  ],
  B: [
    { text: "I don't like them, so they are bad.", score: 1.9 },
    { text: "Pupils should be able to express themselves.", score: 5.1 },
    { text: "Families on tight budgets must buy clothes their children can't wear elsewhere.", score: 7.5 },
  ],
};

const SECTIONS = [
  { id: "top", name: "Start", grade: "pro" },
  { id: "for", name: "For", grade: "pro" },
  { id: "against", name: "Against", grade: "opp" },
  { id: "verdict", name: "Verdict", grade: "verdict" },
  { id: "app", name: "Inside the app", grade: "pro" },
];

const Section = ({ id, index, right = false, children }) => (
  <section id={id} data-index={index} className="wrap flex min-h-[100svh] items-end pb-10 pt-24 lg:items-center lg:pb-24">
    <div className={`reveal w-full lg:w-[46%] ${right ? "lg:ml-auto" : ""}`}>{children}</div>
  </section>
);

const Label = ({ children }) => (
  <p className="mb-4 flex items-center gap-3 text-xs font-bold uppercase tracking-[.25em]">
    <span aria-hidden="true" className="h-px w-8 bg-ink" />{children}
  </p>
);

const Facts = ({ items }) => (
  <dl className="mt-8 grid grid-cols-3 divide-x divide-rule border-y border-rule">
    {items.map(([term, value]) => (
      <div key={term} className="px-3 py-3 first:pl-0">
        <dt className="text-[10px] font-bold uppercase tracking-[.2em] text-soft">{term}</dt>
        <dd className="mt-1 text-xl font-black uppercase tracking-tight sm:text-2xl">{value}</dd>
      </div>
    ))}
  </dl>
);

export default function Landing() {
  const signedIn = Boolean(auth.getToken());
  const root = useRef(null);
  const [section, setSection] = useState(0);
  const [pick, setPick] = useState({ A: 2, B: 0 });
  const scores = { a: CHOICES.A[pick.A].score, b: CHOICES.B[pick.B].score };

  useEffect(() => {
    // The section crossing the middle of the screen drives the stage
    const current = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setSection(Number(e.target.dataset.index))),
      { rootMargin: "-50% 0px -50% 0px" }
    );
    const reveal = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("in")),
      { threshold: 0.15 }
    );
    root.current.querySelectorAll("[data-index]").forEach((el) => current.observe(el));
    root.current.querySelectorAll(".reveal").forEach((el) => reveal.observe(el));
    return () => {
      current.disconnect();
      reveal.disconnect();
    };
  }, []);

  return (
    <div ref={root} className="stage" data-grade={SECTIONS[section].grade}>
      <Intro />
      <div aria-hidden="true" className="stage-glow pointer-events-none fixed inset-0 -z-20" />
      <div className={`pointer-events-none fixed inset-0 -z-10 transition-opacity duration-700 ${section >= 4 ? "opacity-0" : section === 3 ? "max-lg:opacity-20" : ""}`}>
        <Suspense fallback={null}>
          <Scene section={section} scores={scores} />
        </Suspense>
      </div>

      <div aria-hidden="true" className="scrim pointer-events-none fixed inset-0 -z-10" data-side={section === 2 ? "right" : "left"} />

      <nav aria-label="Sections" className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 md:flex">
        {SECTIONS.map((s, i) => (
          <a key={s.id} href={`#${s.id}`} aria-label={s.name} aria-current={i === section}
            className={`h-2 w-2 rounded-full transition-all duration-300 ${i === section ? "scale-150 bg-pro" : "bg-ink/25 hover:bg-ink"}`} />
        ))}
      </nav>

      <Section id="top" index={0}>
        <h1 className="display text-6xl sm:text-8xl">Pick a side.<br />Get a ruling<span className="text-pro">.</span></h1>
        <p className="mt-6 max-w-md text-lg text-soft">
          Type in both sides of a debate. A language model trained on rated arguments scores each one out of ten.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link className="btn" to={signedIn ? "/new-debate" : "/register"}>{signedIn ? "Start a round" : "Create an account"}</Link>
          <a className="btn-plain" href="#for">See how it works</a>
        </div>
      </Section>

      <Section id="for" index={1}>
        <Label>Proposition</Label>
        <h2 className="display text-5xl sm:text-7xl">Make<br />your <span className="text-pro">case.</span></h2>
        <p className="mt-6 max-w-md text-lg text-soft">Write up to fifteen arguments for the motion. Put yourself on a clock if you want the pressure.</p>
        <Facts items={[["Arguments", "1–15"], ["Clock", "Optional"], ["Score", "/10"]]} />
      </Section>

      <Section id="against" index={2} right>
        <Label>Opposition</Label>
        <h2 className="display text-5xl sm:text-7xl">Or tear<br />it <span className="text-opp">apart.</span></h2>
        <p className="mt-6 max-w-md text-lg text-soft">Argue both sides yourself, or open a room and send a friend the code. Neither of you sees the other until both are in.</p>
        <Facts items={[["Room code", "K7MPQ2"], ["Players", "Two"], ["Hidden", "Yes"]]} />
      </Section>

      <Section id="verdict" index={3}>
        <Label>Try it</Label>
        <h2 className="display text-4xl sm:text-6xl">Watch the<br />score move<span className="text-pro">.</span></h2>
        <p className="mt-4 text-soft">Motion: school uniforms should be compulsory. Choose an argument for each side.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[["A", "For", "text-pro", "border-pro"], ["B", "Against", "text-opp", "border-opp"]].map(([side, name, colour, border]) => (
            <fieldset key={side} className="space-y-2">
              <legend className={`mb-2 font-black uppercase ${colour}`}>{name} <span className="tabular-nums">{CHOICES[side][pick[side]].score}</span></legend>
              {CHOICES[side].map((choice, i) => (
                <button key={choice.text} type="button" aria-pressed={pick[side] === i} onClick={() => setPick({ ...pick, [side]: i })}
                  className={`block w-full rounded-2xl border-2 bg-surface/80 px-3 py-2 text-left text-sm backdrop-blur transition duration-300 hover:-translate-y-0.5 ${pick[side] === i ? border : "border-transparent"}`}>
                  {choice.text}
                </button>
              ))}
            </fieldset>
          ))}
        </div>
        <p className="mt-3 text-xs text-soft">A demonstration with scores we wrote. Real rounds are scored by the model, which does not check facts.</p>
      </Section>

      <section id="app" data-index={4} className="wrap py-28">
        <div className="reveal">
          <h2 className="display mb-10 text-5xl sm:text-7xl">Inside the app<span className="text-pro">.</span></h2>
          <Tour />
        </div>
        <div className="reveal mt-28 text-center">
          <h2 className="display text-6xl sm:text-8xl">Your turn<span className="text-opp">.</span></h2>
          <p className="mt-4 text-lg text-soft">Pick a motion and take the floor.</p>
          <Link className="btn mt-8" to={signedIn ? "/new-debate" : "/register"}>{signedIn ? "Start a round" : "Create an account"}</Link>
        </div>
      </section>
    </div>
  );
}
