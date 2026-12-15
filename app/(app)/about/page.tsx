import Link from "next/link";
import Art from "@/app/art";

export const metadata = { title: "About · AushadhiLens" };

const TRY: [string, string, string][] = [
  ["/price?q=amoxicillin+500&price=12", "Price check", "Type a medicine and the price you were asked. It is compared with the HIB 2081 rate. Switch to Nepali with the button in the header."],
  ["/lookup?q=ONDT2901", "Medicine lookup", "Batch ONDT2901 has a real DDA recall notice. The result shows the reason, the date and a link to the source."],
  ["/report", "Report a problem", "File an anonymous report. No name or contact is kept. Staff see it under Dashboard → Citizen reports."],
  ["/check", "Check a bill", "Upload a bill photo or PDF. Reading needs a Gemini key (see limits below)."],
  ["/dashboard", "Dashboard", "Open the profile menu at the bottom of the sidebar, pick a demo role (Ministry monitor sees everything), and look around."],
];
const BUILT = [
  ["Check", "Bill check with line-by-line flags, price check against HIB 2081, medicine and recall lookup (with barcode scan where the browser supports it), free-medicine list."],
  ["Community", "Stock board by district, anonymous problem reports, My bills (kept only on the phone), a transparency page with totals only. Nepali and English, voice read-out, offline queue and installable app."],
  ["Staff", "Desk that joins a purchase's order, delivery, inspection, store entry and payment; stock-out check; Insights from the Auditor General's report; what each facility paid."],
  ["Dashboard", "Overview with charts and a needs-attention list, bills and flags with review, supplier scorecard, regions and data quality, case tracker with reply deadlines, citizen reports inbox, record import (CSV or JSON), reference lists, team, API keys, Gemini keys, audit log."],
];
const LIMITS = [
  "Bill reading needs a Gemini API key. None is bundled: add one in Dashboard → Admin → AI keys (Ministry monitor role).",
  "No real purchase records are bundled. The Desk, suppliers, regions and stock views are empty until records are imported in Dashboard → Data → Import records.",
  "The DDA registered-brand list and the government free-medicine list are not bundled. The brand check stays off, and the Free medicines page is empty, until they are loaded in Reference lists.",
  "Only four DDA recall notices are bundled (each with its source link). It is not the full DDA record: lookups say so.",
  "The demo login is open: anyone can pick the Ministry monitor role. It is for looking around and should be switched off for real use.",
  "A flag means \"worth checking\", never proof of wrongdoing. Rules, thresholds and limits are inferred from the cited documents and are shown with their sources.",
  "Nepali covers the navigation and the public pages, not every staff screen. Rate limits are per server instance.",
];
const SOURCES = [
  "Health Insurance Board, benefit package 2081 (1,289 listed medicines and rates)",
  "Department of Drug Administration recall notices (each linked)",
  "Auditor General, 63rd annual report, as covered in the press (each linked)",
  "DoHS procurement handbook 2079; MoHP procurement reform guidance 2081; PoAHS tender package; hospital pharmacy service directive 2078",
];

export default function About() {
  return (
    <>
      <div className="dx-introart">
        <p className="dx-lede">AushadhiLens helps people in Nepal check whether a medicine price or bill is worth questioning, and helps health offices see where purchases do not line up. This page says what it does, how to try it, and where it falls short.</p>
        <Art name="team" size={150} className="dx-art" />
      </div>

      <section className="card pane" aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <p>Gemini only reads a bill: the medicine, pack, quantity, price, batch and dates, each with a confidence. Anything uncertain waits for a person to confirm. <b>Rules written in code decide every flag</b>, each one carrying the numbers it used and its source. The AI never decides, and no model writes the reasons shown beside a flag (they are built from the rule's own output, in English and Nepali).</p>
      </section>

      <section className="card pane" aria-labelledby="try">
        <h2 id="try">Try it in a few minutes</h2>
        <ol className="about-list">
          {TRY.map(([href, name, text]) => <li key={href}><Link href={href}><b>{name}</b></Link><span>{text}</span></li>)}
        </ol>
      </section>

      <section className="card pane" aria-labelledby="built">
        <h2 id="built">What is built</h2>
        <ul className="about-list">{BUILT.map(([k, t]) => <li key={k}><b>{k}</b><span>{t}</span></li>)}</ul>
      </section>

      <section className="card pane" aria-labelledby="limits">
        <h2 id="limits">What is not there, or not yet true</h2>
        <ul>{LIMITS.map((l) => <li key={l}>{l}</li>)}</ul>
      </section>

      <section className="card pane" aria-labelledby="src">
        <h2 id="src">Sources</h2>
        <ul>{SOURCES.map((l) => <li key={l}>{l}</li>)}</ul>
        <p className="hint">These bodies publish the data we use. None of them has endorsed this tool.</p>
      </section>

      <section className="card pane" aria-labelledby="tech">
        <h2 id="tech">Built with</h2>
        <p>Next.js 16 and React 19 on Vercel, Firestore for storage, Gemini for reading bills. The rules, import, analytics and ranking each have a runnable check (14 scripts in <code>scripts/</code>). A plain-text summary for machines is at <Link href="/llms.txt">/llms.txt</Link>.</p>
      </section>
    </>
  );
}
