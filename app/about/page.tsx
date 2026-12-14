import Link from "next/link";
import Nav from "@/app/nav";
import Pipeline from "@/app/pipeline";

export const metadata = { title: "What makes it different · AushadhiLens" };

// B-67: for a first-time visitor (and the judges): what only this does, each pointing at the screen that shows it, and the
// Google tools it is built on. List only what the code uses (lib/gemini.ts, lib/store.ts, scripts/move-project.sh).
const DIFFERENT: { title: string; text: string; href: string; cta: string }[] = [
  {
    title: "Code decides, Gemini reads and explains",
    text: "Gemini turns a phone photo of a bill into structured lines with a confidence for each field. Published rules in code raise every flag, each citing its source, so any flag can be traced and repeated. No AI decides a flag.",
    href: "/dashboard", cta: "See flags with their rule and source",
  },
  {
    title: "One purchase, all its records joined",
    text: "Tender, order, delivery, inspection, store entry, payment and stock sit in separate systems today. The desk joins them on the purchase number and catches what no single record shows, such as a payment before the goods were entered in store.",
    href: "/login?next=/desk/purchase/PO-P4-033", cta: "Open a purchase file",
  },
  {
    title: "A false \"out of stock\" against the stock record",
    text: "A stock-out claim is checked against the recorded stock. A real shortage from a stalled tender or an unpaid supplier is shown apart, as a supply signal that needs help, not scrutiny.",
    href: "/login?next=/desk/stockout", cta: "Check a stock-out claim",
  },
  {
    title: "Prices judged the way Nepal awards tenders",
    text: "Tenders go to the bid closest to the average of all responsive bids, not the lowest (Pokhara Academy tender, ITB 36.3). So bill prices are checked against the contract price, the declared MRP and the HIB 2081 rate, never against the cheapest bid.",
    href: "/login?next=/desk/purchase/PO-H2-010", cta: "See a price above the declared MRP",
  },
  {
    title: "A case agent that can't invent facts",
    text: "For the ministry monitor, a Gemini agent gathers the case itself: it calls tools for the open flags, each purchase file and the documents on file, then drafts a request for explanation in English and Nepali. Code checks the draft: every number must come from what the tools returned and accusing words are refused, or the letter built in code is used. An official approves; nothing is sent by itself.",
    href: "/login?next=/desk/H2", cta: "Draft a case file",
  },
];

const BUILT: [string, string][] = [
  ["Gemini API on Vertex AI", "Reads bills and step documents into JSON that must match a schema (structured output), and runs the case agent with function calling. Gemini 3.8 Flash first, 3.5 Flash if it is busy."],
  ["Cloud Run", "Runs the app in asia-south1 (Mumbai, nearest to Nepal), at most two instances."],
  ["Cloud Build and Artifact Registry", "Build the app from source with Google's buildpacks; no Dockerfile."],
  ["Firestore", "Keeps saved bills, review marks, answers to flags, case files and the stock-out log."],
  ["IAM service account", "The app runs as an account allowed only Vertex AI and Firestore, so there is no API key to leak."],
];

export default function About() {
  return (
    <main className="shell">
      <header>
        <Nav here="/about" />
        <h1>What makes AushadhiLens different</h1>
        <p className="lede">
          Five things you can see for yourself. Each desk link asks you to pick a role first: choose ministry monitor, one click, no account needed.
        </p>
      </header>

      <ol className="diff">
        {DIFFERENT.map((d, i) => (
          <li key={d.title} className="card diff-card">
            <span className="n" aria-hidden>{i + 1}</span>
            <div>
              <h2>{d.title}</h2>
              <p>{d.text}</p>
              <Link href={d.href}>{d.cta}</Link>
            </div>
          </li>
        ))}
      </ol>

      {/* B-76: where it sits in the real buying process */}
      <section className="card insights" id="pipeline" aria-labelledby="pipe-h">
        <h2 id="pipe-h">Where AushadhiLens sits in the buying process</h2>
        <p>
          AushadhiLens issues no tender and allocates no budget; it checks spending against the budget head. Each step stays with the office the law gives it to: the
          facility&apos;s head and procurement unit plan and buy (PPA 2063 Sec. 7; DoHS handbook 2079 Ch.1 §2), tenders above
          Rs 60 lakh go through PPMO&apos;s e-GP (handbook Ch.1 §15), and orders, stock and payments sit in PAMS, eLMIS and
          SuTRA. AushadhiLens reads the record each step leaves, joins them on the purchase number and checks them. A flag goes
          to the facility to answer and to the ministry to decide (MoHP guideline 2081 (ञ)).
        </p>
        <Pipeline />
        <p className="hint">
          The records are sample data. A facility can attach a missing inspection or store entry report on the purchase file:
          Gemini reads it, code checks it belongs to that purchase, and the checks run again. Next: read e-GP, PAMS, SuTRA
          and eLMIS directly.
        </p>
      </section>

      <section className="card insights" aria-labelledby="built-h">
        <h2 id="built-h">Built with</h2>
        <dl className="built">
          {BUILT.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <p className="hint">
          Also: Next.js on Node 22. The rules, reference prices (HIB 2081, 1,289 medicines) and sample records live in the code;
          the facilities and records are sample data.
        </p>
      </section>

      <p><Link href="/insights">The problem, in numbers</Link> · <Link href="/login">Try the desk</Link></p>
    </main>
  );
}
