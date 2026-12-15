import { Suspense } from "react";
import { connection } from "next/server";
import Nav from "@/app/nav";
import { getRecords, isSample } from "@/lib/records-store";
import { whatWePaid } from "@/lib/paid";

export const metadata = { title: "What we paid · AushadhiLens" };

const rs = (n: number) => `Rs ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

async function Paid() {
  await connection(); // records can change when the monitor imports: read at request time
  const R = await getRecords();
  const rows = whatWePaid(R);
  return (
    <main className="shell">
      <header>
        <Nav here="/paid" />
        <h1>What we paid</h1>
        <p className="lede">
          Unit price each facility paid for each medicine, next to the Health Insurance Board 2081 rate. A gap is a reason to
          look, not a verdict. {isSample(R) ? <><b>Sample data:</b> every facility and price here is made up ({R.fiscalYear}, as of {R.asOf}).</> : <>Imported records, as of {R.asOf}.</>}
        </p>
      </header>
      <section className="card insights" aria-label="Prices paid">
        <div className="scroll">
          <table>
            <caption className="hint">{rows.length} contract lines. HIB rate shown where the medicine matches a HIB code.</caption>
            <thead><tr><th>Medicine</th><th>Facility</th><th>Unit</th><th className="num">Paid</th><th className="num">HIB rate</th><th className="num">Other facilities (median)</th><th className="num">Gap vs HIB</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.item + r.facility}>
                  <td>{r.item}</td><td>{r.facility}</td><td>{r.unit}</td>
                  <td className="num">{rs(r.paid)}</td>
                  <td className="num">{r.hib ? rs(r.hib) : "n/a"}</td>
                  <td className="num">{r.peer ? rs(r.peer) : "n/a"}</td>
                  <td className="num">{r.pct === null ? "n/a" : `${r.pct > 0 ? "+" : ""}${r.pct}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

export default function Page() {
  return <Suspense fallback={<p className="hint">Loading…</p>}><Paid /></Suspense>;
}
