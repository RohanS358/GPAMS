import Link from "next/link";
import Nav from "@/app/nav";
import OAG from "@/data/oag-health-findings.json";
import Story from "./story";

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
  { img: ["s03", 860, 408], title: "Reads a phone photo", text: "Each line comes out with the medicine, pack, quantity, price, batch and dates, and a confidence for every field. Fields it is unsure of wait for a person, and no rule runs on them until someone confirms.", to: GO, cta: "Check a bill" },
  { img: ["s07", 860, 356], title: "Rules decide, not the AI", text: "Ten rules and two supply signals check price, shelf life, missing batch, split buys and recalls, and each flag cites its source. A flag says a line is worth checking, never that someone did wrong.", to: "/insights", cta: "See the OAG findings" },
  { img: ["s12", 860, 408], title: "One desk for every facility", text: "The desk joins a purchase's records, checks the payment and stock-outs, and ranks facilities by risk this week. Reasons come in Nepali and English, and officers answer each flag.", to: "/login", cta: "Open the desk" },
] as const;

const REAL = [
  { n: 1, w: 760, h: 553, title: "Hospital counter invoice, Kathmandu, 2080", verdict: "Nothing to flag", alt: "Counter invoice for bed charges, patient details covered",
    notes: ["3 × Rs 200 + 1 × Rs 1,000 = Rs 1,600, and the stay is 4 days, matching the 3 + 1 days billed.", "Subtotal, total and amount to collect agree. This is what a bill with no flags looks like."] },
  { n: 2, w: 574, h: 534, title: "COVID ICU tax invoice, Birgunj, 2078", verdict: "Worth checking", alt: "Itemised COVID ICU invoice with eight lines, patient details covered",
    notes: ["The sums are right: Rs 201,450 less Rs 4,750 discount is Rs 196,700; less Rs 80,000 deposit leaves Rs 116,700.", "Line 1 reads Free Bed 8 × 0, yet another line charges Rs 54,000 for a bed. Which is it?", "Oxygen is Rs 101,000, half the bill, with no quantity or rate.", "7 of 8 lines have no quantity or unit price, so none can be priced against a reference rate."] },
  { n: 3, w: 495, h: 619, title: "Hospital cost estimate, India, 2020", verdict: "Worth checking", alt: "Estimate for a 14-day hospital stay with six cost lines, patient details already blurred",
    notes: ["The sums are right: 14 days × Rs 12,500 is Rs 1,75,000, and the lines total Rs 10,39,000.", "Ward medicines and consumables is one lump of Rs 4,99,000, 48% of the estimate, with no item list.", "With investigations (Rs 2,15,000) and other charges (Rs 1,22,000), three lumps make 80% of the total.", "It is an estimate from outside Nepal, so HIB rates do not apply."] },
  { n: 4, w: 384, h: 562, title: "Hand-written supplier invoice, oxygen plant", verdict: "Worth checking", alt: "Hand-written supplier invoice with one line item for an oxygen plant",
    notes: ["One line: an oxygen plant with online UPS (3 kVA), 1 × Rs 39,22,000. The amount in words agrees.", "As I read the handwriting, the 13% VAT line is blank and the total equals the pre-tax amount. If VAT is not included, Rs 5,09,860 is missing; if it is, the bill should say so.", "No model or serial number, and the buyer's registration (PAN) boxes look empty."] },
] as const;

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
              <p className="inset">Photo or PDF, up to 10 MB</p>
              <p className="trust">
                Built from public sources: HIB 2081 rates, DDA recall notices and the OAG 63rd report. Sample records only, no
                patient data. A flag is a reason to check, never proof of wrongdoing.
              </p>
            </div>
            <figure className="fig">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ht" src="/halftone/s01.webp" width={860} height={732} alt="Halftone print of sample bill S01, a phone photo of a supplier bill with 12 medicine lines" />
              <figcaption className="flag glass">
                <p>Calpol 500mg Tab: paid Rs 3 per unit, 3 times the HIB rate of Rs 1.</p>
                <b>Rs 10,000 worth checking</b>
              </figcaption>
            </figure>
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
          <div className="duo">
            <div className="card pane"><p className="tag">Today</p>
              <ol>{COMPARE.map(([k, a]) => <li key={k}><b>{k}</b><p>{a}</p></li>)}</ol>
            </div>
            <div className="card pane ours"><p className="tag">With AushadhiLens</p>
              <ol>{COMPARE.map(([k, , b]) => <li key={k}><b>{k}</b><p>{b}</p></li>)}</ol>
            </div>
          </div>
          <p className="note">Not every shortage or high price is misconduct: a stalled tender looks the same as a false &ldquo;out of stock&rdquo;. A flag only says where to look.</p>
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
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="ht" src={`/halftone/${f.img[0]}.webp`} width={f.img[1]} height={f.img[2]} loading="lazy" alt={`Halftone print of sample bill ${f.img[0].toUpperCase()}`} />
                <div><h3>{f.title}</h3><p>{f.text}</p><Link href={f.to} className="textlink">{f.cta} →</Link></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="real">
        <div className="wrap">
          <h2 id="real">Four real bills, and what a reviewer sees</h2>
          <p className="note intro">
            These bills circulated publicly; patient details are covered. They are hospital and supplier invoices, not medicine
            lists, so the price rules cannot run on them yet: they carry no unit prices, batch or expiry. The notes are a
            reviewer&apos;s reading, not the tool&apos;s output and not a finding against anyone.
          </p>
          <div className="reals">
            {REAL.map((r) => (
              <article key={r.n} className="card real">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="ht scan" src={`/halftone/real${r.n}.webp`} width={r.w} height={r.h} loading="lazy" alt={r.alt} />
                <h3>{r.title}</h3>
                <p className={r.verdict === "Nothing to flag" ? "verd ok" : "verd"}>{r.verdict}</p>
                <ul>{r.notes.map((t) => <li key={t}>{t}</li>)}</ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="try">
        <div className="wrap">
          <h2 id="try">Try a bill</h2>
          <div className="try">
            <div className="card cmd">
              <p className="mono">Photo or PDF, up to 10 MB</p>
              <Link href={GO} className="btn">Check a bill</Link>
            </div>
            <ul className="ways">
              <li><Link href={GO}><b>Photograph a bill</b><span>Use the phone camera; hold it flat so every line is sharp.</span></Link></li>
              <li><Link href={GO}><b>Upload a file</b><span>A photo or PDF from your computer.</span></Link></li>
              <li><Link href="/login"><b>Open the desk</b><span>Sample records and a demo sign-in.</span></Link></li>
            </ul>
          </div>
          <div className="card demo"><Story /></div>
        </div>
      </section>

      <section className="band" aria-labelledby="blog">
        <div className="wrap">
          <h2 id="blog">From the reports</h2>
          <article className="post big">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ht" src="/halftone/s05.webp" width={860} height={382} loading="lazy" alt="Halftone print of sample bill S05" />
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
              <img className="ht" src="/halftone/s09.webp" width={520} height={231} loading="lazy" alt="Halftone print of sample bill S09" />
              <div>
                <h3><a href={OAG.expiredSources[0].url}>{crore(OAG.expiredTotal)} of medicines expired in stores</a></h3>
                <p className="meta">{OAG.expiredSources[0].name}</p>
              </div>
            </article>
            <article className="post">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ht" src="/halftone/s14.webp" width={520} height={262} loading="lazy" alt="Halftone print of sample bill S14" />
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ht" src="/halftone/s01.webp" width={860} height={732} loading="lazy" alt="Halftone print of sample bill S01" />
          </div>
        </div>
      </section>

    </div>
  );
}
