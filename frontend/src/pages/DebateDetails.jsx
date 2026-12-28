import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { debates } from "../api/api";
import { Loading, PageHead, Scoreboard, SIDES, winnerKey, formatDate } from "../components/Ui";

export default function DebateDetails() {
  const { id } = useParams();
  const [debate, setDebate] = useState(undefined);

  useEffect(() => {
    debates.getDebate(id).then(setDebate).catch(() => setDebate(null));
  }, [id]);

  if (debate === undefined) return <Loading />;
  if (debate === null) {
    return (
      <p className="wrap py-16">That round could not be opened. <Link className="link" to="/dashboard">Back to your rounds</Link></p>
    );
  }

  const won = winnerKey(debate.winner);
  const sides = [
    ["A", debate.sideA, debate.feedback.sideA_feedback],
    ["B", debate.sideB, debate.feedback.sideB_feedback],
  ];

  return (
    <article className="wrap py-10">
      <Link className="link" to="/dashboard">All rounds</Link>
      <div className="mt-6">
        <PageHead label={`Verdict, ${formatDate(debate.createdAt)}`} title={won ? <>{SIDES[won].short} wins</> : "A draw"} dot={won === "B" ? "text-opp" : "text-pro"} />
        <p className="-mt-4 mb-8 max-w-2xl text-2xl font-bold">{debate.topic || "Untitled motion"}</p>
      </div>
      <Scoreboard a={debate.scoreA} b={debate.scoreB} />

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {sides.map(([side, text, feedback]) => (
          <section key={side} className="panel panel-body">
            <h2 className={`text-3xl font-black tracking-tight ${SIDES[side].text}`}>{SIDES[side].short}</h2>
            <p className="mt-3 whitespace-pre-line break-words text-lg leading-relaxed">{text}</p>
            <h3 className="mt-7 text-xs font-bold uppercase tracking-[.25em]">Why this score</h3>
            <p className="mt-2 text-soft">{feedback.justification}</p>
            <h3 className="mt-5 text-xs font-bold uppercase tracking-[.25em]">To do better</h3>
            <p className="mt-2 text-soft">{feedback.improvements}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
