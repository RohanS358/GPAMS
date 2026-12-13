import Link from "next/link";
import OAG from "@/data/oag-health-findings.json";
import { ROLES } from "@/lib/session";
import Prefs from "./prefs";
import Story from "./story";

const crore = (n: number) => `Rs ${(n / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 2 })} crore`;
const KP = "https://asianews.network/at-nepals-oldest-hospital-patients-queue-for-medicines-they-cannot-get/";
const GO = "/check";

const STEPS = [
  "Upload or photograph a supplier bill.",
  "Gemini reads every line. You confirm the fields it is unsure of.",
  "Rules in code check price, shelf life, batch, recalls and split buys.",
  "Review the flags, biggest money first. Mark each valid, explained or wrong.",
];
const FEATURES = [
  ["Reads a phone photo", "Each line comes out with a confidence per field. Weak fields wait for a person; no rule runs on them until confirmed."],
  ["Prices against HIB 2081", "Medicine names are matched to the 1,289 medicines on the Health Insurance Board list, in code, and priced per unit."],
  ["Rules decide, not the AI", "Ten rules and two supply signals, each citing its source. Gemini reads and explains; it never decides a flag."],
  ["Says it in Nepali and English", "One line per flag, built only from the rule's own evidence: the price, the reference, the bill line."],
  ["One desk for every facility", "Joins a purchase's records, checks the payment and stock-outs, ranks facilities by risk, and drafts requests the officer approves."],
];
const FAQ = [
  ["Is a flag an accusation?", "No. A flag says a line is worth checking and shows the rule, the reference price and the bill line behind it. Not every shortage or high price is misconduct."],
  ["Does Gemini decide what is flagged?", "No. Gemini reads the bill, matches names and writes explanations. Plain rules in code decide every flag."],
  ["What if the reader is unsure of a value?", "The value is marked and no rule uses it until a person confirms or corrects it."],
  ["Whose data is on the desk?", "Sample records: fictional facilities and suppliers, real tender items. No patient data is used. Remove any that appears on a bill."],
  ["Which price counts as fair?", "The HIB 2081 rate per unit. A flag fires above 1.25 times it, or below 0.7 times it. Whether auditors prefer MRP or tender estimates is an open question."],
  ["Can I try my own bill?", "Yes, on the check page. The photo is sent to Gemini on Google Cloud to be read, so keep patient details out of it."],
];

// B-47: public landing page. Order follows the brief: what is this, is it for me, why trust it, what next.
export default function Home() {
  const links = [["#how", "How it works"], ["#checks", "What it checks"], ["#faq", "Questions"]];
  return (
    <>
      <header className="land-head">
        <div className="wrap head-bar">
          <Link href="/" className="word">AushadhiLens</Link>
          <nav aria-label="Page" className="bar-links">
            {links.map(([h, t]) => <a key={h} href={h}>{t}</a>)}
          </nav>
          <Link href="/login" className="quiet">Sign in</Link>
          <Link href={GO} className="pill">Check a bill</Link>
          <details className="menu">
            <summary>Menu</summary>
            <div className="glass">{links.map(([h, t]) => <a key={h} href={h}>{t}</a>)}</div>
          </details>
        </div>
      </header>

      <main className="land">
        <section className="wrap hero" aria-labelledby="h">
          <h1 id="h">Find the medicine bills worth checking.</h1>
          <p className="sub">
            For auditors and claim reviewers in Nepal&apos;s health offices. Upload a supplier bill: every line is read, priced
            against the HIB 2081 list and checked by rules, with the evidence beside each flag.
          </p>
          <div className="row">
            <Link href={GO} className="pill">Check a bill</Link>
            <Link href="/login" className="textlink">Open the desk</Link>
          </div>
          <p className="fact"><b>{crore(OAG.expiredTotal)}</b> of medicines expired in stores, found by the Auditor General a year later. <span className="meta">OAG 63rd annual report, FY 2081/82.</span></p>
        </section>

        <section className="wrap" aria-labelledby="demo">
          <p className="label">Try it</p>
          <h2 id="demo">Watch it check a real sample bill</h2>
          <div className="card demo"><Story /></div>
        </section>

        <div className="wrap strip" aria-label="Built from">
          <span className="label">Built from</span>
          <span>HIB benefit package 2081</span><span>DDA recall notices</span><span>OAG 63rd annual report</span>
          <span>DoHS procurement handbook 2079</span><span>PoAHS tender items</span>
        </div>

        <section className="wrap" aria-labelledby="pv">
          <p className="label">01 · Why</p>
          <h2 id="pv">Today the audit finds it a year late</h2>
          <div className="duo">
            <div>
              <h3>Without this</h3>
              <p>
                At Bir Hospital, patients are sent from the pharmacy to private shops. The audit arrives once a year, and the
                records of one purchase sit in separate systems, so nothing lines them up while there is still time to act.
              </p>
            </div>
            <div>
              <h3>With this</h3>
              <p>
                Each bill is checked the day it arrives. The desk joins the purchase&apos;s records and flags the step that went
                wrong, ranked by money at risk, so reviewers start with the purchases that matter most.
              </p>
            </div>
          </div>
        </section>

        <section className="wrap" id="checks" aria-labelledby="ft">
          <p className="label">02 · What it does</p>
          <h2 id="ft">Five things, in the order reviewers need them</h2>
          <ol className="rows">
            {FEATURES.map(([t, d], i) => (
              <li key={t}><span className="num">{String(i + 1).padStart(2, "0")}</span><h3>{t}</h3><p>{d}</p></li>
            ))}
          </ol>
        </section>

        <section className="wrap" id="how" aria-labelledby="hw">
          <p className="label">03 · How it works</p>
          <h2 id="hw">From a photo to a ranked list</h2>
          <ol className="rows steps4">
            {STEPS.map((s, i) => <li key={s}><span className="num">{i + 1}</span><p>{s}</p></li>)}
          </ol>
        </section>

        <section className="wrap" aria-labelledby="pf">
          <p className="label">04 · Evidence</p>
          <h2 id="pf">What the reports found</h2>
          <div className="stats">
            <p><b>2 of 10</b> medicines on one patient&apos;s prescription were in the hospital pharmacy.</p>
            <p><b>Rs 2,000</b> of the Rs 55,000 of medicines one surgery needed could be supplied, doctors said.</p>
            <p><b>Nearly 90%</b> of medicines unavailable, according to one hospital employee (not verified).</p>
          </div>
          <p className="prose">
            In April the Health Insurance Board warned that making insured patients buy covered medicines outside breaks Rule
            19(1)(a) of the Health Insurance Regulations. The report shows no evidence of kickbacks, and staff give another
            cause: tender files held up, and suppliers who stopped delivering after months without payment.
          </p>
          <p className="meta">Source: <a href={KP}>The Kathmandu Post via Asia News Network, 7 Dec 2026</a>. A monitor has to tell a false &ldquo;out of stock&rdquo; from a stalled tender.</p>
          <ul className="oag">
            {OAG.expired.slice(0, 3).map((e) => (
              <li key={e.body}><b>{crore(e.rupees)}</b> {e.body}{e.items ? `, ${e.items} items` : ""}</li>
            ))}
          </ul>
          <p className="meta">{OAG.expiredNote} Sources: {OAG.expiredSources.map((s, i) => <span key={s.url}>{i ? "; " : ""}<a href={s.url}>{s.name}</a></span>)}.</p>
        </section>

        <section className="wrap" aria-labelledby="who">
          <p className="label">05 · Who can use it</p>
          <h2 id="who">Three roles on the desk</h2>
          <ul className="roles">
            {Object.values(ROLES).map((r) => (
              <li key={r.name} className="card role"><h3>{r.name}</h3><p>{r.does}</p></li>
            ))}
          </ul>
          <p className="meta">The desk runs on sample records and a demo sign-in. Anyone can check a bill without signing in.</p>
        </section>

        <section className="wrap" id="faq" aria-labelledby="q">
          <p className="label">06 · Questions</p>
          <h2 id="q">Before you try it</h2>
          <div className="faq">
            {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </section>

        <section className="wrap final" aria-labelledby="fin">
          <h2 id="fin">Find the medicine bills worth checking.</h2>
          <Link href={GO} className="pill">Check a bill</Link>
        </section>
      </main>

      <footer className="land-foot">
        <div className="wrap cols">
          <div><b>AushadhiLens</b><p className="meta">Medicine purchase monitoring for Nepal&apos;s health offices.</p></div>
          <div><b>Product</b><Link href={GO}>Check a bill</Link><Link href="/desk">Desk</Link><Link href="/dashboard">Dashboard</Link><Link href="/insights">Insights</Link></div>
          <div><b>Account</b><Link href="/login">Sign in</Link></div>
          <div><b>Sources</b><a href={KP}>Kathmandu Post report</a><Link href="/insights">OAG findings</Link></div>
        </div>
        <div className="wrap foot-end"><span className="meta">DevFest 2026 · sample data only, no patient data</span><Prefs /></div>
      </footer>
    </>
  );
}
