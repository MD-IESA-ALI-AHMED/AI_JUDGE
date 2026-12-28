import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { debates } from "../api/api";
import { Loading, SIDES, winnerKey, formatDate } from "../components/Ui";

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
        <div className="wrap py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="page-title">Your rounds</h1>
            <Link to="/new-debate" className="btn">Start a round</Link>
          </div>

          {list.length === 0 ? (
            <div className="pad mt-8 border-2 border-ink">
              <div className="pad-body font-hand text-lg leading-8">
                <p>Nothing on the pad yet.</p>
                <p><Link className="link" to="/new-debate">Start your first round</Link> or <Link className="link" to="/friends">challenge a friend</Link>.</p>
              </div>
            </div>
          ) : (
            <>
              <p className="mt-4 text-lg text-soft">
                {list.length} judged. <span className="text-pro">Proposition won {count("Side A")}</span>, <span className="text-opp">opposition won {count("Side B")}</span>, {count("Draw")} drawn.
              </p>
              <ul className="mt-6 border-t-2 border-ink">
                {list.map((d) => {
                  const won = winnerKey(d.winner);
                  return (
                    <li key={d._id} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-rule py-4">
                      <Link to={`/debates/${d._id}`} className="min-w-[14rem] flex-1 text-lg font-bold hover:bg-pad">{d.topic || "Untitled motion"}</Link>
                      <span className={`w-40 font-semibold ${won ? SIDES[won].text : ""}`}>{won ? `${SIDES[won].name} won` : "Draw"}</span>
                      <span className="w-24">{d.scoreA} to {d.scoreB}</span>
                      <span className="w-28 text-sm text-soft">{formatDate(d.createdAt)}</span>
                      <button onClick={() => askDelete(d)} className="text-sm text-soft underline hover:text-opp">Delete</button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}

      <dialog ref={dialog} className="w-[min(26rem,90vw)] rounded border-2 border-ink bg-paper p-6 text-ink backdrop:bg-black/60">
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
