import { Suspense } from "react";
import Link from "next/link";
import { loadBoard, reason, RULE_IDS, rs, TITLES } from "@/lib/dash";

// Overview: the numbers, where the flags come from, and the five bills worth opening first.
async function Overview() {
  const { rows, flags, marks } = await loadBoard();
  if (!rows.length) return <p className="card empty">No bills yet. <Link href="/">Check a bill</Link> and save it to see it here.</p>;
  const reviewed = Object.values(marks).length;
  const byRule = RULE_IDS.map((r) => ({ r, n: flags.filter((f) => f.rule === r).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...byRule.map((x) => x.n));
  const top = rows.filter((b) => b.atRisk > 0).slice(0, 5);
  return (
    <>
      <div className="stats">
        <div className="card stat"><b>{rows.length}</b><span>bills saved</span></div>
        <div className="card stat"><b>{flags.length}</b><span>flags worth checking</span></div>
        <div className="card stat"><b>{rs(flags.reduce((t, f) => t + f.moneyAtRisk, 0))}</b><span>at risk</span></div>
        <div className="card stat"><b>{reviewed}</b><span>flags reviewed</span></div>
      </div>
      <section className="card pane" aria-labelledby="by-rule">
        <h2 id="by-rule">What is being flagged</h2>
        <ul className="bars">
          {byRule.map(({ r, n }) => (
            <li key={r} className="bar-row">
              <span className="bar-name">{TITLES[r].en}</span>
              <span className="bar-track"><i style={{ display: "block", height: "100%", width: `${(100 * n) / max}%`, background: "var(--accent)", borderRadius: 999 }} /></span>
              <span className="bar-value">{n}</span>
            </li>
          ))}
          {!byRule.length && <li className="hint">Nothing flagged so far.</li>}
        </ul>
      </section>
      {top.length > 0 && (
        <section aria-labelledby="top">
          <h2 id="top">Open these first</h2>
          <ol className="bills">
            {top.map((b) => (
              <li key={b.id} className="card bill">
                <div className="flag-top">
                  <b>{b.bill.supplier.value ?? "Unknown supplier"}</b>
                  <span>Bill {b.bill.billNo.value ?? "—"}</span>
                  <span className="risk">{rs(b.atRisk)} at risk</span>
                </div>
                <p>{reason(b.flags[0], "en")}</p>
              </li>
            ))}
          </ol>
          <p><Link className="textlink" href="/dashboard/bills">See all bills and review flags →</Link></p>
        </section>
      )}
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<p className="hint">Loading…</p>}><Overview /></Suspense>;
}
