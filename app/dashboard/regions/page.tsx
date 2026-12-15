import { Suspense } from "react";
import PageHead from "../page-head";
import { benchmark, quality, regions } from "@/lib/analytics";
import { checkRecords } from "@/lib/monitor-rules";
import { getRecords, noRecords } from "@/lib/records-store";
import { applyRef } from "@/lib/refdata";
import { isOpen, statusKey } from "@/lib/risk";
import { listFlagStatus } from "@/lib/store";
import { monitorOnly, NOT_YOU } from "../guard";

export const metadata = { title: "Regions · AushadhiLens" };
const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

async function Body() {
  if (!(await monitorOnly())) return <p className="card empty">{NOT_YOU}</p>;
  await applyRef();
  const [r, st] = await Promise.all([getRecords(), listFlagStatus().catch(() => ({} as Record<string, never>))]);
  const reg = regions(r, checkRecords(r), (f) => isOpen(st[statusKey(f)]?.status));
  const max = Math.max(1, ...reg.map((x) => x.score));
  const q = quality(r), b = benchmark(r);
  return (
    <>
      {noRecords(r) && <p className="empty card">No facilities yet. Import facilities with a district and province to see regions here.</p>}
      <section className="card pane"><h2>Risk by district</h2>
        <p className="hint">Open flags weighted by money at risk. Darker means more.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 8 }}>
          {reg.map((x) => (
            <div key={x.province + x.district} className="card" style={{ padding: 12, background: `color-mix(in oklch, var(--bad) ${Math.round((100 * x.score) / max) * 0.6}%, var(--card))` }}>
              <b>{x.district}</b><br /><span className="hint">{x.province} · {x.facilities} facilities</span><br />{x.open} open · {rs(x.money)}
            </div>
          ))}
        </div></section>
      <section className="card insights"><div className="scroll"><table>
        <caption className="hint">Price index: each facility's average contract price against what other facilities pay for the same medicine. 100 is the same; above 100 pays more.</caption>
        <thead><tr><th>Facility</th><th className="num">Index</th><th className="num">Items compared</th></tr></thead>
        <tbody>{b.map((x) => <tr key={x.facility}><td>{x.facility}</td><td className="num">{x.index}</td><td className="num">{x.items}</td></tr>)}</tbody>
      </table></div></section>
      <section className="card insights"><div className="scroll"><table>
        <caption className="hint">Data quality: how complete each facility's records are. Lowest first. Hover a score for its parts.</caption>
        <thead><tr><th>Facility</th><th className="num">Score</th><th>Weakest check</th></tr></thead>
        <tbody>{q.map((x) => { const w = [...x.checks].sort((a, c) => a.ok / a.total - c.ok / c.total)[0]; return (
          <tr key={x.id} title={x.checks.map((c) => `${c.name}: ${c.ok}/${c.total}`).join("\n")}><td>{x.name}</td><td className="num">{x.score ?? "n/a"}</td><td>{w ? `${w.name} (${w.ok}/${w.total})` : "no records"}</td></tr>); })}</tbody>
      </table></div></section>
    </>
  );
}
export default function Page() { return <><PageHead href="/dashboard/regions" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>; }
