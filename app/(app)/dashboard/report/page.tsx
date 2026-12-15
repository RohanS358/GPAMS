import { Suspense } from "react";
import Link from "next/link";
import { loadBoard, reason, RULE_IDS, rs, TITLES, keyOf } from "@/lib/dash";
import Print from "./print";
import PageHead from "../page-head";

export const metadata = { title: "Report · AushadhiLens" };

// One printable page: the figures, every flag with its reason in English and Nepali, and the plain limits of the method.
// Built from the rules' own output only; nothing is written by a model, so it cannot say more than the rules found.
async function Report() {
  const b = await loadBoard();
  const today = new Date().toISOString().slice(0, 10);
  const open = b.rows.flatMap((r) => r.flags.map((f) => ({ r, f, m: b.markOf(r.id, f) }))).filter((x) => x.m !== "explained" && x.m !== "wrong")
    .sort((a, c) => c.f.moneyAtRisk - a.f.moneyAtRisk);
  const count = (m: string) => b.flags.length && Object.values(b.marks).filter((x) => x === m).length;
  return (
    <article className="card pane" style={{ display: "grid", gap: 16 }}>
      <div className="flag-top"><h2>Medicine bill review · {today}</h2><span className="acts"><Print /> <a className="textlink" href="/api/export">Download CSV</a></span></div>
      <p>{b.rows.length} bills, {b.flags.length} flags worth checking, {rs(b.flags.reduce((t, f) => t + f.moneyAtRisk, 0))} in total at risk.
        Reviewed so far: {count("valid")} valid, {count("explained")} explained, {count("wrong")} wrong. {open.length} still open.</p>
      <h3>By flag type</h3>
      <ul>{RULE_IDS.map((r) => ({ r, n: b.flags.filter((f) => f.rule === r) })).filter((x) => x.n.length).map(({ r, n }) => <li key={r}>{TITLES[r].en}: {n.length} flags, {rs(n.reduce((t, f) => t + f.moneyAtRisk, 0))}</li>)}</ul>
      <h3>Open flags, largest first</h3>
      {!open.length ? <p className="hint">No open flags.</p> : (
        <ol>{open.slice(0, 50).map(({ r, f, m }) => (
          <li key={keyOf(r.id, f)} style={{ marginBottom: 12 }}>
            <b>{r.bill.supplier.value ?? "Unknown supplier"}</b>, bill {r.bill.billNo.value ?? "—"}, line {f.line + 1} · {TITLES[f.rule].en} · {rs(f.moneyAtRisk)}{m ? ` · ${m}` : ""}
            <br />{reason(f, "en")}<br /><span lang="ne">{reason(f, "ne")}</span>
          </li>))}</ol>
      )}
      {open.length > 50 && <p className="hint">Showing the 50 largest of {open.length}. The CSV has all of them.</p>}
      <h3>About this report</h3>
      <p className="hint">A flag means a line is worth checking against the bill, the contract or the stock record. It is not a finding of wrongdoing.
        Rules compare each bill with the HIB 2081 reference rates and each other; values read from a photo with low confidence are skipped until a person confirms them.
        <Link href="/insights"> Why these checks</Link>.</p>
    </article>
  );
}

export default function Page() {
  return <><PageHead href="/dashboard/report" /><Suspense fallback={<p className="hint">Preparing the report…</p>}><Report /></Suspense></>;
}
