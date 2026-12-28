import React, { Suspense, lazy, useState } from "react";
import { Link } from "react-router-dom";
import { auth } from "../api/api";
import { SIDES } from "../components/Ui";
import Tour from "../components/Tour";

// three.js is large, so only the landing page downloads it
const Balance = lazy(() => import("../components/Balance"));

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

function TryTheBalance() {
  const [pick, setPick] = useState({ A: 2, B: 0 });
  const a = CHOICES.A[pick.A].score;
  const b = CHOICES.B[pick.B].score;
  const verdict = a === b ? "Level" : a > b ? "Proposition is ahead" : "Opposition is ahead";

  return (
    <figure className="border-y-2 border-ink">
      <div className="wrap py-10">
        <h2 className="text-2xl font-extrabold">Weigh it yourself</h2>
        <p className="mt-2 text-soft">Motion: school uniforms should be compulsory. Pick each side's argument, then drag the balance to turn it.</p>
        <Suspense fallback={<div className="h-[19rem] sm:h-[26rem]" />}>
          <Balance a={a} b={b} />
        </Suspense>
        <p aria-live="polite" className="text-center text-xl font-extrabold">
          {verdict}, <span className="text-pro">{a}</span> to <span className="text-opp">{b}</span>
        </p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {["A", "B"].map((side) => (
            <fieldset key={side} className="space-y-2">
              <legend className={`mb-2 font-bold ${SIDES[side].text}`}>{SIDES[side].name}</legend>
              {CHOICES[side].map((choice, i) => (
                <button key={choice.text} type="button" aria-pressed={pick[side] === i} onClick={() => setPick({ ...pick, [side]: i })}
                  className={`block w-full rounded border-2 p-3 text-left font-hand ${pick[side] === i ? `bg-pad ${SIDES[side].border}` : "border-rule hover:border-ink"}`}>
                  {choice.text}
                </button>
              ))}
            </fieldset>
          ))}
        </div>
        <figcaption className="mt-5 text-sm text-soft">A demonstration with scores we wrote. Real rounds are scored by the model.</figcaption>
      </div>
    </figure>
  );
}

export default function Landing() {
  const signedIn = Boolean(auth.getToken());
  return (
    <>
      <section className="wrap pb-10 pt-14 text-center sm:pt-20">
        <h1 className="mx-auto max-w-3xl text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl">
          Find out who actually won the argument.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-soft">
          Type in both sides of a debate. A language model trained on rated arguments scores each one out of ten and tells you why.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link className="btn" to={signedIn ? "/new-debate" : "/register"}>{signedIn ? "Start a round" : "Create an account"}</Link>
          <Link className="btn-plain" to={signedIn ? "/friends" : "/login"}>{signedIn ? "Play a friend" : "Log in"}</Link>
        </div>
      </section>

      <TryTheBalance />

      <section className="wrap py-16">
        <h2 className="mb-8 text-3xl font-extrabold tracking-tight">Inside the app</h2>
        <Tour />
      </section>

      <section className="border-y-2 border-ink">
        <div className="wrap grid md:grid-cols-2">
          <div className="py-12 md:border-r-2 md:border-ink md:pr-10">
            <h2 className="text-2xl font-extrabold">On one screen</h2>
            <p className="mt-3 text-soft">Argue both benches yourself, or pass the laptop across the table. Turns alternate, and you can put each side on a clock.</p>
          </div>
          <div className="border-t-2 border-ink py-12 md:border-t-0 md:pl-10">
            <h2 className="text-2xl font-extrabold">With a friend</h2>
            <p className="mt-3 text-soft">Open a room and send them the code. Neither of you sees the other's arguments until both are in.</p>
            <p className="mt-4 inline-block bg-pad px-4 py-1 font-hand text-3xl tracking-[0.3em]" aria-label="Example room code">K7MPQ2</p>
          </div>
        </div>
      </section>

      <section className="wrap py-14">
        <h2 className="text-2xl font-extrabold">How a round goes</h2>
        <ol className="mt-4 max-w-2xl list-decimal divide-y divide-rule pl-6 text-lg marker:font-bold">
          <li className="py-3">Write the motion, such as "Homework should be optional".</li>
          <li className="py-3">Each side writes the same number of arguments.</li>
          <li className="py-3">The judge scores both, names a winner, and saves the round to your account.</li>
        </ol>
        <p className="mt-6 max-w-2xl text-soft">
          The score is a model's opinion about how persuasive the writing is. It does not check whether your facts are true.
        </p>
      </section>
    </>
  );
}
