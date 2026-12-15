import { Suspense } from "react";
import Link from "next/link";
import { attention } from "@/lib/attention";
import { loadBoard, reason, RULE_IDS, rs, TITLES } from "@/lib/dash";
import { GROUPS } from "./sections";
import PageHead from "./page-head";

// Overview, in three steps down the page: what needs attention (with a button for each), the numbers, and a map of
// everything else in the dashboard.
async function Overview() {
  const { s, rows, flags, marks, markOf } = await loadBoard();
  const unreviewed = rows.reduce((n, b) => n + b.flags.filter((f) => !markOf(b.id, f)).length, 0);
  const todo = await attention(s, unreviewed);
  const monitor = s.role === "ministry_monitor";
  const byRule = RULE_IDS.map((r) => ({ r, n: flags.filter((f) => f.rule === r).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...byRule.map((x) => x.n));
  const top = rows.filter((b) => b.atRisk > 0).slice(0, 5);
  return (
    <>
      <section aria-labelledby="todo" style={{ display: "grid", gap: 12 }}>
        <h2 id="todo" className="h2">Needs your attention</h2>
        {todo.length ? (
          <ul className="attn">{todo.map((t) => (
            <li key={t.title} className="card" data-tone={t.tone}>
              <p><b>{t.title}</b><span className="hint">{t.detail}</span></p>
              <Link className="pill" href={t.href}>{t.cta}</Link>
            </li>))}</ul>
        ) : <p className="card empty" data-tone="ok">Nothing is waiting. New flags and reports will show up here.</p>}
        <p className="acts"><Link className="pill ghost" href="/check">Check a bill</Link>{monitor && <Link className="pill ghost" href="/dashboard/import">Import records</Link>}<Link className="pill ghost" href="/dashboard/report">Make a report</Link></p>
      </section>

      <section aria-labelledby="nums" style={{ display: "grid", gap: 12 }}>
        <h2 id="nums" className="h2">Bills at a glance</h2>
        {rows.length ? (
          <>
            <div className="stats">
              <div className="card stat"><b>{rows.length}</b><span>bills saved</span></div>
              <div className="card stat"><b>{flags.length}</b><span>flags worth checking</span></div>
              <div className="card stat"><b>{rs(flags.reduce((t, f) => t + f.moneyAtRisk, 0))}</b><span>at risk</span></div>
              <div className="card stat"><b>{Object.keys(marks).length}</b><span>flags reviewed</span></div>
            </div>
            {byRule.length > 0 && (
              <div className="card pane"><b>What is being flagged</b>
                <ul className="bars">{byRule.map(({ r, n }) => (
                  <li key={r} className="bar-row"><span className="bar-name">{TITLES[r].en}</span>
                    <span className="bar-track"><i style={{ display: "block", height: "100%", width: `${(100 * n) / max}%`, background: "var(--accent)", borderRadius: 999 }} /></span>
                    <span className="bar-value">{n}</span></li>))}</ul></div>
            )}
            {top.length > 0 && (
              <div style={{ display: "grid", gap: 8 }}>
                <b>Open these first</b>
                <ol className="bills">{top.map((b) => (
                  <li key={b.id} className="card bill">
                    <div className="flag-top"><b>{b.bill.supplier.value ?? "Unknown supplier"}</b><span>Bill {b.bill.billNo.value ?? "—"}</span><span className="risk">{rs(b.atRisk)} at risk</span></div>
                    <p>{reason(b.flags[0], "en")}</p>
                  </li>))}</ol>
                <p><Link className="pill" href="/dashboard/bills">See all bills and flags</Link></p>
              </div>
            )}
          </>
        ) : <p className="card empty">No bills saved yet. <Link href="/check">Check a bill</Link> and save it to see it here.</p>}
      </section>

      <section aria-labelledby="map" style={{ display: "grid", gap: 12 }}>
        <h2 id="map" className="h2">Everything in the dashboard</h2>
        <div className="map">
          {GROUPS.filter((g) => monitor || !g.monitor).map((g) => (
            <div key={g.id} className="card pane">
              <h3>{g.name}</h3><p className="hint">{g.blurb}</p>
              <ul>{g.items.filter((i) => i.href !== "/dashboard").map((i) => <li key={i.href}><Link href={i.href}>{i.title}</Link><span>{i.lede}</span></li>)}</ul>
            </div>))}
        </div>
      </section>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageHead href="/dashboard" />
      <Suspense fallback={<p className="hint">Loading…</p>}><Overview /></Suspense>
    </>
  );
}
