import Nav from "@/app/nav";
import Link from "next/link";
import oag from "@/data/oag-health-findings.json";
import problem from "@/data/problem.json";

export const metadata = { title: "Insights · AushadhiLens" };

// B-19: where public money was lost on medicines, from the Auditor General's 63rd report. Static, real figures only.
// Nepali money words: 1 crore = 1,00,00,000 and 1 lakh = 1,00,000.
const words = (n: number) => (n >= 1e7 ? `Rs ${(n / 1e7).toFixed(2)} crore` : `Rs ${+(n / 1e5).toFixed(1)} lakh`);

export default function Insights() {
  const max = Math.max(...oag.expired.map((r) => r.rupees));
  return (
    <main className="shell">
      <header>
        <Nav here="/insights" />
        <h1>The problem, in numbers</h1>
        <p className="lede">
          Patients sent outside for medicines the hospital should have, audits that arrive years after the money is spent, and
          thousands of small purchases no one checks in time. Each figure below names its source.
        </p>
      </header>

      {/* B-64: the problem and its scale, before the audit figures. Each card names its source (data/problem.json). */}
      <section aria-labelledby="problem-h" className="problem">
        <h2 id="problem-h">What is happening now</h2>
        <div className="problem-grid">
          {problem.cards.map((c) => (
            <article key={c.title} className="card problem-card">
              <p className="meta">{c.where}</p>
              <h3>{c.title}</h3>
              <dl>{c.facts.map(([n, t]) => <div key={t}><dt>{n}</dt><dd>{t}</dd></div>)}</dl>
              <p className="hint">{c.note}</p>
              <p className="meta">Source: {c.source.url ? <a href={c.source.url} target="_blank" rel="noreferrer">{c.source.name}</a> : c.source.name}</p>
            </article>
          ))}
        </div>
        <p><Link href="/about">What AushadhiLens does about it</Link> · <Link href="/desk">Open the desk</Link></p>
      </section>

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
