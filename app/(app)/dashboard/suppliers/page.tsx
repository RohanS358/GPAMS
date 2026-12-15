import { Suspense } from "react";
import PageHead from "../page-head";
import { priceTrends, repeatDirect, supplierScores } from "@/lib/analytics";
import { checkRecords } from "@/lib/monitor-rules";
import { getRecords } from "@/lib/records-store";
import { applyRef } from "@/lib/refdata";
import { monitorOnly, NOT_YOU } from "../guard";

export const metadata = { title: "Suppliers · AushadhiLens" };
const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

async function Body() {
  if (!(await monitorOnly())) return <p className="card empty">{NOT_YOU}</p>;
  await applyRef();
  const r = await getRecords();
  const scores = supplierScores(r, checkRecords(r)), t = priceTrends(r), rep = repeatDirect(r);
  return (
    <>
      <section className="card insights"><div className="scroll"><table>
        <caption className="hint">Supplier scorecard. Late = delivered after the days the contract allows. Gap = average contract price against the HIB rate where it is known.</caption>
        <thead><tr><th>Supplier</th><th className="num">Contracts</th><th className="num">Value</th><th className="num">Late / delivered</th><th className="num">Gap vs HIB</th><th className="num">Flags</th><th className="num">At risk</th><th>PAN</th></tr></thead>
        <tbody>{scores.map((s) => <tr key={s.id}><td>{s.name}</td><td className="num">{s.contracts}</td><td className="num">{rs(s.value)}</td><td className="num">{s.late} / {s.delivered}</td><td className="num">{s.avgGapPct === null ? "n/a" : `${s.avgGapPct > 0 ? "+" : ""}${s.avgGapPct}%`}</td><td className="num">{s.flags}</td><td className="num">{rs(s.moneyAtRisk)}</td><td>{s.hasPan ? "yes" : "missing"}</td></tr>)}</tbody>
      </table></div></section>
      <section className="card pane"><h2>Prices rising</h2>
        <p className="hint">Same supplier and item, a later contract priced at least 20% above an earlier one.</p>
        {t.rising.length ? <ul>{t.rising.map((x, i) => <li key={i}>{x.supplier}: {x.item}, {rs(x.from)} → {rs(x.to)} (+{x.pct}%)</li>)}</ul> : <p className="hint">None found.</p>}</section>
      <section className="card pane"><h2>Different prices to different facilities</h2>
        <p className="hint">Same supplier and item, the highest price at least 25% above the lowest.</p>
        {t.uneven.length ? <ul>{t.uneven.map((x, i) => <li key={i}>{x.supplier}: {x.item}, {rs(x.low)} to {rs(x.high)} across {x.facilities} facilities (+{x.pct}%)</li>)}</ul> : <p className="hint">None found.</p>}</section>
      <section className="card pane"><h2>Repeat direct buying across years</h2>
        <p className="hint">One facility buying the same item from the same supplier by direct purchase or quotation in more than one fiscal year, together over the quotation limit. A reason to ask whether a tender was due.</p>
        {rep.length ? <ul>{rep.map((x, i) => <li key={i}>{x.facility} from {x.supplier}: {x.item}, {x.years.join(", ")}, {rs(x.total)}</li>)}</ul> : <p className="hint">None found.</p>}</section>
    </>
  );
}
export default function Page() { return <><PageHead href="/dashboard/suppliers" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>; }
