import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { debates } from "../api/api";
import { Loading, PageHead, SIDES, winnerKey, formatDate } from "../components/Ui";

export default function Dashboard() {
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const dialog = useRef(null);

  useEffect(() => {
    debates.getHistory().then(setList).catch(() => setFailed(true));
  }, []);

  const askDelete = (debate) => {
    setTarget(debate);
    dialog.current.showModal();
  };

  const remove = async () => {
    setBusy(true);
    try {
      await debates.deleteDebate(target._id);
      setList((current) => current.filter((d) => d._id !== target._id));
      dialog.current.close();
      toast.success("Round deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete the round");
    } finally {
      setBusy(false);
    }
  };

  if (failed) return <p className="wrap py-16">Your rounds could not be loaded. Check that the server is running, then reload.</p>;

  const count = (winner) => list?.filter((d) => d.winner === winner).length;

  return (
    <>
      {!list ? <Loading /> : (
        <div className="wrap py-12">
          <PageHead label="Your account" title="Your rounds">
            <Link to="/new-debate" className="btn !px-8 !py-3.5 text-lg">Start a round</Link>
          </PageHead>

          {list.length === 0 ? (
            <div className="block-for p-8 sm:p-14">
              <p className="display text-4xl sm:text-6xl">No rounds yet.</p>
              <p className="mt-4 text-lg opacity-85">Pick a motion and take the floor.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link className="btn-light" to="/new-debate">Start your first round</Link>
                <Link className="btn border-white bg-transparent text-white" to="/friends">Challenge a friend</Link>
              </div>
            </div>
          ) : (
            <>
              <dl className="grid grid-cols-3 gap-3 sm:gap-5">
                {[["Judged", list.length, "block-night"], ["For won", count("Side A"), "block-for"], ["Against won", count("Side B"), "block-against"]].map(([term, value, style]) => (
                  <div key={term} className={`${style} lift flex flex-col-reverse p-4 sm:p-7`}>
                    <dt className="text-[10px] font-bold uppercase tracking-[.2em] opacity-80 sm:text-xs">{term}</dt>
                    <dd className="text-5xl font-black leading-none tracking-[-.05em] sm:text-8xl">{value}</dd>
                  </div>
                ))}
              </dl>
              {count("Draw") > 0 && <p className="mt-3 text-soft">{count("Draw")} drawn.</p>}

              <ul className="mt-8 space-y-3">
                {list.map((d) => {
                  const won = winnerKey(d.winner);
                  return (
                    <li key={d._id} className="panel lift flex flex-wrap items-center gap-x-6 gap-y-3 !rounded-2xl p-4 sm:p-5">
                      <span aria-hidden="true" className={`h-12 w-2 rounded-full ${won ? SIDES[won].bg : "bg-soft"}`} />
                      <div className="min-w-[12rem] flex-1">
                        <Link to={`/debates/${d._id}`} className="text-xl font-extrabold tracking-tight hover:text-pro">{d.topic || "Untitled motion"}</Link>
                        <p className="text-sm text-soft">{formatDate(d.createdAt)}</p>
                      </div>
                      <span className={`font-black uppercase ${won ? SIDES[won].text : ""}`}>{won ? `${SIDES[won].short} won` : "Draw"}</span>
                      <span className="text-2xl font-black tracking-tight">
                        <span className="text-pro">{d.scoreA}</span> <span className="text-soft">:</span> <span className="text-opp">{d.scoreB}</span>
                      </span>
                      <button onClick={() => askDelete(d)} className="rounded-full px-3 py-1 text-sm font-semibold text-soft hover:bg-tint hover:text-opp">Delete</button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}

      <dialog ref={dialog} className="w-[min(26rem,90vw)] rounded-xl border border-rule bg-surface p-6 text-ink backdrop:bg-black/60">
        <h2 className="text-xl font-extrabold">Delete this round?</h2>
        <p className="mt-2 text-soft">"{target?.topic || "Untitled motion"}" will be gone for good.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-plain" onClick={() => dialog.current.close()}>Keep it</button>
          <button className="btn !border-opp !bg-opp !text-paper" onClick={remove} disabled={busy}>Delete round</button>
        </div>
      </dialog>
    </>
  );
}
