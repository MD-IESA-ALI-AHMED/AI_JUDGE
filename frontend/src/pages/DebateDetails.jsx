import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { debates } from "../api/api";
import { Loading, Score, SIDES, winnerKey, formatDate } from "../components/Ui";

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
    ["A", debate.sideA, debate.scoreA, debate.feedback.sideA_feedback],
    ["B", debate.sideB, debate.scoreB, debate.feedback.sideB_feedback],
  ];

  return (
    <article className="wrap py-10">
      <Link className="link" to="/dashboard">All rounds</Link>
      <h1 className="page-title mt-6">{debate.topic || "Untitled motion"}</h1>
      <p className="mt-3 text-lg">
        {won ? <><strong className={SIDES[won].text}>{SIDES[won].name}</strong> won this round</> : "This round was a draw"}
        <span className="text-soft">, judged {formatDate(debate.createdAt)}.</span>
      </p>

      <div className="mt-8 grid gap-10 md:grid-cols-2">
        {sides.map(([side, text, score, feedback]) => (
          <section key={side} className={`border-t-4 pt-5 ${SIDES[side].border}`}>
            <Score side={side} value={score} won={won === side} />
            <div className="pad mt-5 border-2 border-ink">
              <p className={`pad-body whitespace-pre-line break-words font-hand text-lg leading-8 ${SIDES[side].text}`}>{text}</p>
            </div>
            <h2 className="mt-6 font-extrabold">Why this score</h2>
            <p className="mt-1 text-soft">{feedback.justification}</p>
            <h2 className="mt-5 font-extrabold">To do better</h2>
            <p className="mt-1 text-soft">{feedback.improvements}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
