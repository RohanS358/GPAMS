import Link from "next/link";
import Nav from "@/app/nav";
import OAG from "@/data/oag-health-findings.json";
import Story from "./story";

const crore = (n: number) => `Rs ${(n / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 2 })} crore`;
const KP = "https://asianews.network/at-nepals-oldest-hospital-patients-queue-for-medicines-they-cannot-get/";

// B-42: the story. Real reports first (each attributed), then a live bill, then the desk. Sources: docs/reference.
export default function Home() {
  return (
    <main className="shell story">
      <header>
        <Nav here="/" />
        <p className="meta">AushadhiLens · medicine purchase monitoring for Nepal&apos;s health offices</p>
        <h1>&ldquo;Out of stock. Buy outside.&rdquo;</h1>
        <p className="lede">
          At Bir Hospital, Nepal&apos;s oldest, patients are sent from the hospital pharmacy to private shops, where the same
          medicines cost several times more.
        </p>
      </header>

      <section className="card result" aria-labelledby="bir">
        <h2 id="bir">What one week&apos;s reporting found</h2>
        <div className="stats">
          <p><b>2 of 10</b> medicines on one patient&apos;s prescription were in the hospital pharmacy.</p>
          <p><b>Rs 2,000</b> of the Rs 55,000 of medicines one surgery needed could be supplied, doctors said.</p>
          <p><b>Nearly 90%</b> of medicines unavailable, according to one hospital employee (not verified).</p>
        </div>
        <p>
          In April the Health Insurance Board warned that making insured patients buy covered medicines outside breaks Rule
          19(1)(a) of the Health Insurance Regulations. The report shows no evidence of kickbacks, and staff give another
          cause: tender files held up, and suppliers who stopped delivering after months without payment.
        </p>
        <p className="meta">
          Source: <a href={KP}>The Kathmandu Post via Asia News Network, 7 Dec 2026</a>. Not every shortage is misconduct, so
          a monitor has to tell a false &ldquo;out of stock&rdquo; from a stalled tender.
        </p>
      </section>

      <section className="card result" aria-labelledby="oag">
        <h2 id="oag">{crore(OAG.expiredTotal)} of medicines expired in stores</h2>
        <p>The Auditor General&apos;s 63rd annual report (FY 2081/82) found, among others:</p>
        <ul className="oag">
          {OAG.expired.slice(0, 3).map((e) => (
            <li key={e.body}><b>{crore(e.rupees)}</b> {e.body}{e.items ? `, ${e.items} items` : ""}</li>
          ))}
        </ul>
        <p>{OAG.expiredNote}</p>
        <p className="meta">Sources: {OAG.expiredSources.map((s, i) => <span key={s.url}>{i ? "; " : ""}<a href={s.url}>{s.name}</a></span>)}.</p>
      </section>

      <section className="card result" aria-labelledby="late">
        <h2 id="late">Found a year later</h2>
        <p>
          The audit comes once a year. Offices report quarterly (MoHP guideline 2081 (ज)) and review stock every three months
          (DoHS procurement handbook 2079 Ch.2 §8). The records of one purchase (order, invoice, inspection, store entry,
          payment) sit in separate systems (handbook Ch.2 §4–§7), so nothing lines them up while there is still time to act.
        </p>
      </section>

      <section className="card result" aria-labelledby="play">
        <h2 id="play">See it check a bill</h2>
        <Story />
      </section>

      <section className="card result" aria-labelledby="desk">
        <h2 id="desk">From one bill to every purchase</h2>
        <p>
          The desk joins each purchase&apos;s records and checks them at the step where things go wrong: paid before the goods
          were entered in the store, &ldquo;out of stock&rdquo; while the records show stock, emergency buys without the
          required basis. Officers answer flags; the ministry sees which facilities to look at first.
        </p>
        <div className="row">
          <Link className="pill" href="/login">Open the desk</Link>
          <Link className="pill ghost" href="/check">Check your own bill</Link>
        </div>
        <p className="meta">The desk runs on sample records: fictional facilities and suppliers, real tender items.</p>
      </section>
    </main>
  );
}
