import Image from "next/image";
import Link from "next/link";
import Footer from "@/app/footer";
import Nav from "@/app/nav";
import Art, { type ArtName } from "@/app/art";
import Clip from "@/app/clip";
import OAG from "@/data/oag-health-findings.json";
import hibTable from "@/data/hib-2081-medicines.json";
import recalls from "@/data/dda-recalls.json";

const crore = (n: number) => `Rs ${(n / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 2 })} crore`;
const KP = "https://asianews.network/at-nepals-oldest-hospital-patients-queue-for-medicines-they-cannot-get/";
const GO = "/check";

const COMPARE: [string, string, string][] = [
  ["When a problem surfaces", "A year later, in the audit report.", "The day the purchase is recorded."],
  ["Who sees what", "Each office sees only its own file.", "Facility, managing agency and supervisor see the same flags and answers."],
  ["How price is judged", "From memory, or a price list beside the bill.", "Per unit against the HIB 2081 rate: above 1.25 times or below 0.7 times is flagged."],
  ["What decides a flag", "Judgement, hard to repeat.", "Rules in code, each citing its source. The AI never decides."],
  ["What the reviewer sees", "A bill and a hunch.", "The rule, the reference, the record and the money at risk."],
  ["Where the records live", "Order, invoice, inspection, store entry and payment in separate systems.", "Joined into one purchase file on the desk, for medicines now and equipment next."],
];
const HOW: [ArtName, string, string][] = [
  ["upload", "Take a photo", "Photograph or upload a supplier bill. It takes a few seconds."],
  ["price", "Every line is priced", "Each medicine is matched to the HIB 2081 list and its price compared."],
  ["flag", "Flags show what to check", "Rules in code mark prices, expiry, missing batches and recalls, with the source."],
  ["verified", "A person decides", "A reviewer marks each flag valid, explained or wrong. Nothing is sent automatically."],
];
const CLIPS = [
  { name: "price", to: "/price", title: "Is this price fair?", text: "Type a medicine and the price you were asked to pay. It is compared with the government HIB rate, in English or Nepali, and can be read aloud.", alt: "Screen recording on a phone: a medicine and a price are typed, the page says the price is well above the HIB rate, then switches to Nepali." },
  { name: "lookup", to: "/lookup", title: "Check a medicine", text: "Look up a brand, a generic name or a batch number. A recalled batch is shown with the Department of Drug Administration notice behind it.", alt: "Screen recording on a phone: a batch number is typed and a recall notice appears with its source link." },
  { name: "report", to: "/report", title: "Report a problem", text: "Overcharged, expired stock, or no stock? Tell the ministry monitors without signing in. No name or contact is kept.", alt: "Screen recording on a phone: a report form is filled in and sent, and a thank-you message appears." },
] as const;
const SOURCES = [["HIB", "Health Insurance Board, benefit package 2081"], ["DDA", "Department of Drug Administration, recalls"], ["OAG", "Auditor General, 63rd annual report"], ["DoHS", "Procurement handbook 2079"], ["PoAHS", "Tender items"], ["MoHP", "Monitoring guideline 2081"]];
const FEATURES = [
  { demo: "scan", art: "scan", title: "Reads a phone photo", text: "Each line comes out with the medicine, pack, quantity, price, batch and dates, and a confidence for every field. Fields it is unsure of wait for a person, and no rule runs on them until someone confirms.", to: GO, cta: "Check a bill" },
  { demo: "rules", art: "hib", title: "Rules decide, not the AI", text: "Nineteen rules and two supply signals check price, shelf life, missing batch, split buys, recalls, delivery, inspection, payment and stock, and each flag cites its source. A flag says a line is worth checking, never that someone did wrong.", to: GO, cta: "See it on a bill" },
  { demo: "desk", art: "audit", title: "One desk for every facility", text: "The desk joins a purchase's records, checks the payment and stock-outs, and ranks facilities by risk this week, for the managing and supervising agencies alike. Reasons come in Nepali and English, and officers answer each flag.", to: "/login", cta: "Open the desk" },
] as const;

// B-48: public landing page from the design brief. Original nav kept; teal appears only in the halftone bill images.
export default function Home() {
  return (
    <div className="lp">
      <header className="lp-bar"><div className="wrap lp-nav"><Nav here="/" /></div></header>

      <section className="band tint hero" aria-labelledby="h">
        <div className="wrap">
          <div className="hero-grid">
            <div>
              <h1 id="h">One audit trail from the health post to the supervising agency.</h1>
              <p className="sub">
                Hospitals, health posts and other government facilities buy medicines, equipment and supplies. The managing
                agency reviews each purchase and the supervising agency sees every flag, so nothing irregular is missed or
                quietly dropped. Medicine bills are checked today; equipment and other supplies follow the same chain.
              </p>
              <div className="acts">
                <Link href="/dashboard" className="btn">Open the desk</Link>
                <Link href={GO} className="btn ghost">Check a medicine bill</Link>
              </div>
            </div>
          </div>
          <Image src="/hero.webp" alt="AushadhiLens on a desktop, laptop, tablet, phone and watch: the home page, the insights page, the price check and a recall alert." width={1344} height={756} priority unoptimized className="hero-shot" />
          <dl className="nums">
            <div><dt>{crore(OAG.expiredTotal)}</dt><dd>of medicines expired in stores (OAG 63rd report)</dd></div>
            <div><dt>{hibTable.medicines.length.toLocaleString("en-IN")}</dt><dd>medicines priced on the HIB 2081 list</dd></div>
            <div><dt>21</dt><dd>checks (19 rules and 2 supply signals), each citing its source</dd></div>
            <div><dt>{recalls.recalls.length}</dt><dd>DDA recall notices every batch is checked against</dd></div>
          </dl>
        </div>
      </section>

      <section className="band" aria-labelledby="how">
        <div className="wrap">
          <h2 id="how">How it works</h2>
          <ol className="how">
            {HOW.map(([art, title, text], i) => (
              <li key={title}>
                <Art name={art} size={200} />
                <b><span>{i + 1}</span> {title}</b>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band" aria-labelledby="see">
        <div className="wrap">
          <h2 id="see">See it work</h2>
          <p className="note">Short recordings of the live app on a phone, showing the medicine checks, the first purchases audited. Anyone can use these, no sign-in.</p>
          <ul className="clips">
            {CLIPS.map((c) => (
              <li key={c.name} className="clip-card">
                <Clip name={c.name} alt={c.alt} width={320} height={698} />
                <h3>{c.title}</h3><p>{c.text}</p>
                <Link href={c.to} className="textlink">Try it →</Link>
              </li>
            ))}
          </ul>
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
                <Art name={f.art as ArtName} size={190} className="feat-art" />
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
                <h3><Link href="/dashboard">Found a year later: why records of one purchase never meet</Link></h3>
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
              <h2 id="fin">Make sure no irregularity gets missed.</h2>
              <p>Every purchase from every facility, checked by rules and seen by the agencies above it, with the evidence beside each flag.</p>
              <div className="acts"><Link href="/dashboard" className="btn">Open the desk</Link><Link href={GO} className="btn ghost">Check a medicine bill</Link></div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
