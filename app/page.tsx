import Link from "next/link";
import Nav from "@/app/nav";
import OAG from "@/data/oag-health-findings.json";
import Prefs from "./prefs";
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
                <span className="label">Price above reference · line 1</span>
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
              <ol>{COMPARE.map(([k, a]) => <li key={k}><span className="label">{k}</span><p>{a}</p></li>)}</ol>
            </div>
            <div className="card pane ours"><p className="tag">With AushadhiLens</p>
              <ol>{COMPARE.map(([k, , b]) => <li key={k}><span className="label">{k}</span><p>{b}</p></li>)}</ol>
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
              <p className="label">Report · 7 Dec 2026</p>
              <h3><a href={KP}>At Nepal&apos;s oldest hospital, patients queue for medicines they cannot get</a></h3>
              <p>
                Two of ten medicines on one patient&apos;s prescription were in the hospital pharmacy. In April the Health Insurance
                Board warned that making insured patients buy covered medicines outside breaks Rule 19(1)(a). The report shows no
                evidence of kickbacks; staff blame held-up tenders and suppliers unpaid for months.
              </p>
              <p className="meta">The Kathmandu Post via Asia News Network</p>
            </div>
          </article>
          <div className="posts">
            <article className="post">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ht" src="/halftone/s09.webp" width={520} height={231} loading="lazy" alt="Halftone print of sample bill S09" />
              <div>
                <p className="label">Audit · FY 2081/82</p>
                <h3><a href={OAG.expiredSources[0].url}>{crore(OAG.expiredTotal)} of medicines expired in stores</a></h3>
                <p className="meta">{OAG.expiredSources[0].name}</p>
              </div>
            </article>
            <article className="post">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ht" src="/halftone/s14.webp" width={520} height={262} loading="lazy" alt="Halftone print of sample bill S14" />
              <div>
                <p className="label">Process · DoHS handbook 2079</p>
                <h3><Link href="/login">Found a year later: why records of one purchase never meet</Link></h3>
                <p className="meta">Order, invoice, inspection, store entry and payment sit in separate systems.</p>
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

      <footer className="foot">
        <div className="wrap fcols">
          <div><b>AushadhiLens</b><p>Medicine purchase monitoring for Nepal&apos;s health offices. Built for DevFest 2026.</p></div>
          <div><b>Product</b><Link href={GO}>Check a bill</Link><Link href="/desk">Desk</Link><Link href="/dashboard">Dashboard</Link><Link href="/insights">Insights</Link></div>
          <div><b>Sources</b><a href={KP}>Kathmandu Post report</a><a href={OAG.expiredSources[0].url}>{OAG.expiredSources[0].name}</a><Link href="/insights">OAG findings</Link></div>
          <div><b>Account</b><Link href="/login">Sign in</Link></div>
        </div>
        <div className="wrap fend">
          <p>© 2026 AushadhiLens. Sample data only, no patient data. A flag is a reason to check, not proof of wrongdoing.</p>
          <Prefs />
        </div>
      </footer>
    </div>
  );
}
