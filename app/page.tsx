import Link from "next/link";
import Footer from "@/app/footer";
import Nav from "@/app/nav";
import OAG from "@/data/oag-health-findings.json";

const crore = (n: number) => `Rs ${(n / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 2 })} crore`;
const KP = "https://asianews.network/at-nepals-oldest-hospital-patients-queue-for-medicines-they-cannot-get/";
const GO = "/check";

const COMPARE: [string, string, string][] = [
  ["When a problem surfaces", "A year later, in the audit report.", "The day the bill arrives."],
  ["Who reads the bill", "A person, line by line, by hand.", "Gemini reads every line; weak fields wait for a person."],
  ["How price is judged", "From memory, or a price list beside the bill.", "Per unit against the HIB 2081 rate: above 1.25 times or below 0.7 times is flagged."],
  ["What decides a flag", "Judgement, hard to repeat.", "Rules in code, each citing its source. The AI never decides."],
  ["What the reviewer sees", "A bill and a hunch.", "The rule, the reference price, the bill line and the money at risk."],
  ["Where the records live", "Order, invoice, inspection, store entry and payment in separate systems.", "Joined into one purchase file on the desk."],
];
const SOURCES = [["HIB", "Health Insurance Board, benefit package 2081"], ["DDA", "Department of Drug Administration, recalls"], ["OAG", "Auditor General, 63rd annual report"], ["DoHS", "Procurement handbook 2079"], ["PoAHS", "Tender items"], ["MoHP", "Monitoring guideline 2081"]];
const FEATURES = [
  { demo: "scan", title: "Reads a phone photo", text: "Each line comes out with the medicine, pack, quantity, price, batch and dates, and a confidence for every field. Fields it is unsure of wait for a person, and no rule runs on them until someone confirms.", to: GO, cta: "Check a bill" },
  { demo: "rules", title: "Rules decide, not the AI", text: "Ten rules and two supply signals check price, shelf life, missing batch, split buys and recalls, and each flag cites its source. A flag says a line is worth checking, never that someone did wrong.", to: GO, cta: "See it on a bill" },
  { demo: "desk", title: "One desk for every facility", text: "The desk joins a purchase's records, checks the payment and stock-outs, and ranks facilities by risk this week. Reasons come in Nepali and English, and officers answer each flag.", to: "/login", cta: "Open the desk" },
] as const;

// B-55: each feature shows what it says, in a looping CSS animation (still and complete under reduced motion).
// Numbers are from sample bill S01 and the sample desk data; ponytail: hard-coded, not read from the data.
const SCAN: [string, string, string, string][] = [["Medicine", "Calpol 500mg Tab", "high", "ok"], ["Quantity", "5,000", "high", "ok"], ["Rate per unit", "Rs 3.00", "high", "ok"], ["Batch", "AP21·0", "needs a person", "low"], ["Expiry", "11/2026", "high", "ok"]];
const RANK: [string, number, string][] = [["Sample District Hospital A", 100, "Rs 14,64,465"], ["Sample Rural Municipality 4", 34, "Rs 4,98,000"], ["Sample Municipality 3", 24, "Rs 3,56,700"], ["Sample Municipality 4", 20, "Rs 2,86,186"]];

function Demo({ kind }: { kind: string }) {
  if (kind === "scan") return (
    <div className="demo" role="img" aria-label="Animation: a scan line passes over a bill, and each field gets a confidence tag; one weak field is marked as needing a person.">
      <div aria-hidden>
        <p className="d-title">Sample bill S01, read by Gemini</p>
        <ul className="d-rows">{SCAN.map(([k, v, c, t], i) => (
          <li key={k}><span>{k}</span><b>{v}</b><i className={`chip ${t} k${i}`}>{c}</i></li>
        ))}</ul>
        <span className="scanline" />
      </div>
    </div>
  );
  if (kind === "rules") return (
    <div className="demo" role="img" aria-label="Animation in three steps: Gemini reads a line, a rule in code compares its price with the HIB rate, and a flag appears with its source.">
      <ol className="d-steps" aria-hidden>
        <li className="k0"><span className="n">1</span><div><b>Gemini reads</b><p>Calpol 500mg Tab, Rs 3 per unit</p></div></li>
        <li className="k1"><span className="n">2</span><div><b>A rule in code checks</b><p>Rs 3 ÷ HIB rate Rs 1 = 3 times. The limit is 1.25 times.</p></div></li>
        <li className="k2 flagged"><span className="n">3</span><div><b>Flag: price above reference</b><p>Source: HIB 2081. Rs 10,000 worth checking.</p></div></li>
      </ol>
    </div>
  );
  return (
    <div className="demo" role="img" aria-label="Animation: facilities are ranked by money at risk, with the largest bar first.">
      <div aria-hidden>
        <p className="d-title">Facilities by risk, last 30 days (sample data)</p>
        <ul className="d-rank">{RANK.map(([n, w, amt], i) => (
          <li key={n}><span>{n}</span><span className="track"><i className={`g${i}`} style={{ width: `${w}%` }} /></span><b>{amt}</b></li>
        ))}</ul>
      </div>
    </div>
  );
}

// B-48: public landing page from the design brief. Original nav kept; teal appears only in the halftone bill images.
export default function Home() {
  return (
    <div className="lp">
      <header className="wrap lp-nav"><Nav here="/" /></header>

      <section className="band tint hero" aria-labelledby="h">
        <div className="wrap">
          <div className="hero-grid">
            <div>
              <h1 id="h">Find the medicine bills worth checking.</h1>
              <p className="sub">
                For auditors and claim reviewers in Nepal&apos;s health offices. Every line of a supplier bill is read, priced
                against the HIB 2081 list and checked by rules, with the evidence beside each flag.
              </p>
              <div className="acts">
                <Link href={GO} className="btn">Check a bill</Link>
                <Link href="/login" className="btn ghost">Open the desk</Link>
              </div>
            </div>
            <div className="hd-wrap">
              <div className="demo hd" role="img" aria-label="Dashboard mock on desktop and phone: a purchase goes through four steps, Check, Verify, Warn and Automate. Twelve lines are checked, one field waits for a person, two warnings are worth Rs 32,320, and a case file is drafted for the officer to approve.">
                <div aria-hidden>
                  <p className="d-title">Sample bill S01 <span className="hd-sample">sample data</span></p>
                  <ol className="hd-flow">
                    <li className="k0"><span className="n">✓</span><div><b>Check</b><p>12 lines read and priced against the HIB 2081 list</p></div><i className="chip ok">Done</i></li>
                    <li className="k1"><span className="n">2</span><div><b>Verify</b><p>Batch AP21·0 needs a person to confirm</p></div><i className="chip low">1 to confirm</i></li>
                    <li className="k2 warn"><span className="n">3</span><div><b>Warn</b><p>Price 3 times the HIB rate. 5 months of shelf life left.</p></div><i className="chip bad">Rs 32,320</i></li>
                    <li className="k3"><span className="n">4</span><div><b>Automate</b><p>Request for explanation drafted in Nepali and English. The officer approves before anything is sent.</p></div><i className="chip ok">Draft ready</i></li>
                  </ol>
                </div>
              </div>
              <div className="phone k4" aria-hidden>
                <b>2 warnings</b>
                <p>Calpol 500mg Tab: 3 times the HIB rate</p>
                <span className="verdicts"><i>Valid</i><i>Explained</i><i>Wrong</i></span>
              </div>
            </div>
          </div>
          <dl className="nums">
            <div><dt>{crore(OAG.expiredTotal)}</dt><dd>of medicines expired in stores (OAG 63rd report)</dd></div>
            <div><dt>1,289</dt><dd>medicines priced on the HIB 2081 list</dd></div>
            <div><dt>12</dt><dd>rules and supply signals, each citing its source</dd></div>
            <div><dt>18</dt><dd>sample bills with planted problems</dd></div>
          </dl>
        </div>
      </section>

      <section className="band" aria-labelledby="cmp">
        <div className="wrap">
          <h2 id="cmp">Today against AushadhiLens</h2>
          <div className="card pane scroll">
            <table className="cmp">
              <thead><tr><th scope="col"><span className="sr">Question</span></th><th scope="col">Today</th><th scope="col">With AushadhiLens</th></tr></thead>
              <tbody>{COMPARE.map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td data-l="Today">{a}</td><td data-l="With AushadhiLens">{b}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="band slim" aria-labelledby="src">
        <div className="wrap">
          <h2 id="src" className="small">Built from public sources</h2>
          <ul className="marks">
            {SOURCES.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}
          </ul>
          <p className="note">These bodies publish the rates, notices and findings we use. None of them has endorsed this tool.</p>
        </div>
      </section>

      <section className="band alt" aria-labelledby="ft">
        <div className="wrap">
          <h2 id="ft">What it does</h2>
          <div className="feats">
            {FEATURES.map((f, i) => (
              <article key={f.title} className={i % 2 ? "feat flip" : "feat"}>
                <Demo kind={f.demo} />
                <div><h3>{f.title}</h3><p>{f.text}</p><Link href={f.to} className="textlink">{f.cta} →</Link></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="blog">
        <div className="wrap">
          <h2 id="blog">From the reports</h2>
          <article className="post big">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ht" src="/halftone/real1.webp" width={760} height={553} style={{ maxWidth: 760 }} loading="lazy" alt="A real hospital counter invoice with patient details covered" />
            <div>
              <h3><a href={KP}>At Nepal&apos;s oldest hospital, patients queue for medicines they cannot get</a></h3>
              <p>
                Two of ten medicines on one patient&apos;s prescription were in the hospital pharmacy. In April the Health Insurance
                Board warned that making insured patients buy covered medicines outside breaks Rule 19(1)(a). The report shows no
                evidence of kickbacks; staff blame held-up tenders and suppliers unpaid for months.
              </p>
              <p className="meta">The Kathmandu Post via Asia News Network, 7 Dec 2026</p>
            </div>
          </article>
          <div className="posts">
            <article className="post">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ht" src="/halftone/real3.webp" width={495} height={619} loading="lazy" alt="A real hospital cost estimate" />
              <div>
                <h3><a href={OAG.expiredSources[0].url}>{crore(OAG.expiredTotal)} of medicines expired in stores</a></h3>
                <p className="meta">{OAG.expiredSources[0].name}</p>
              </div>
            </article>
            <article className="post">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ht" src="/halftone/real4.webp" width={384} height={562} loading="lazy" alt="A real hand-written supplier invoice" />
              <div>
                <h3><Link href="/login">Found a year later: why records of one purchase never meet</Link></h3>
                <p className="meta">Order, invoice, inspection, store entry and payment sit in separate systems (DoHS handbook 2079).</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="band alt closing" aria-labelledby="fin">
        <div className="wrap">
          <div className="card panel">
            <div>
              <h2 id="fin">Find the medicine bills worth checking.</h2>
              <p>Photograph a supplier bill and see which lines are worth checking, with the rule and the evidence beside each one.</p>
              <div className="acts"><Link href={GO} className="btn">Check a bill</Link><Link href="/login" className="btn ghost">Open the desk</Link></div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
