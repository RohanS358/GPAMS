import Link from "next/link";
import oag from "@/data/oag-health-findings.json";

export const metadata = { title: "Insights · AushadhiLens" };

// B-19: where public money was lost on medicines, from the Auditor General's 63rd report. Static, real figures only.
// Nepali money words: 1 crore = 1,00,00,000 and 1 lakh = 1,00,000.
const words = (n: number) => (n >= 1e7 ? `Rs ${(n / 1e7).toFixed(2)} crore` : `Rs ${+(n / 1e5).toFixed(1)} lakh`);

export default function Insights() {
  const max = Math.max(...oag.expired.map((r) => r.rupees));
  return (
    <main className="shell">
      <header>
        <nav className="nav"><Link href="/">Check a bill</Link><Link href="/insights" aria-current="page">Insights</Link></nav>
        <h1>Where the medicine money went</h1>
        <p className="lede">
          The Auditor General&apos;s 63rd report (FY 2081/82) found about <b>{words(oag.expiredTotal)}</b> of medicines expired
          unused in public health bodies. These are the places to point a bill check first.
        </p>
      </header>

      <section className="card insights" aria-labelledby="expired-h">
        <h2 id="expired-h">Expired medicines by institution</h2>
        <figure className="bars" aria-describedby="expired-note">
          {oag.expired.map((r) => (
            <div key={r.body} className="bar-row" title={`${r.body}: ${words(r.rupees)}${r.items ? `, ${r.items} items` : ""}`}>
              <span className="bar-name">{r.body}</span>
              <span className="bar-track"><span className="bar" style={{ width: `${(100 * r.rupees) / max}%` }} /></span>
              <span className="bar-value">{words(r.rupees)}</span>
            </div>
          ))}
          <figcaption id="expired-note" className="hint">
            The five bodies named in the report, about {words(oag.expiredTotal)} in all. {oag.expiredNote} Sources:{" "}
            {oag.expiredSources.map((s, i) => (
              <span key={s.url}>{i > 0 && ", "}<a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></span>
            ))}.
          </figcaption>
        </figure>
        <div className="scroll">
          <table>
            <thead><tr><th>Institution</th><th className="num">Expired (Rs)</th><th className="num">Items</th></tr></thead>
            <tbody>
              {oag.expired.map((r) => (
                <tr key={r.body}>
                  <td>{r.body}</td>
                  <td className="num">{r.rupees.toLocaleString("en-IN")}</td>
                  <td className="num">{r.items ?? "not reported"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card insights" aria-labelledby="other-h">
        <h2 id="other-h">Other findings in the same report</h2>
        <div className="scroll">
          <table>
            <thead><tr><th>Finding</th><th className="num">Amount</th><th>Source</th></tr></thead>
            <tbody>
              {oag.other.map((r) => (
                <tr key={r.finding}>
                  <td>{r.finding}</td>
                  <td className="num">{words(r.rupees)}</td>
                  <td><a href={r.source.url} target="_blank" rel="noreferrer">{r.source.name}</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">Figures as reported in the press coverage of the Auditor General&apos;s report.</p>
      </section>
    </main>
  );
}
