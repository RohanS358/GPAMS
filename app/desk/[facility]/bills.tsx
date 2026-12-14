import type { SavedBill } from "@/lib/store";
import { checkBills } from "@/lib/rules";
import { reason, RULE_INFO, TITLES } from "@/lib/reasons";

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

/** B-44: paper bills this facility's staff read and saved on /check, with the flags the bill rules raise. */
export default function Bills({ bills }: { bills: SavedBill[] }) {
  if (!bills.length) return null;
  return (
    <section className="card result" aria-labelledby="bills">
      <h2 id="bills">Uploaded bills</h2>
      <p className="meta">Read from paper by Gemini and saved by this facility&apos;s staff. Each bill is checked on its own.</p>
      {bills.map((b) => {
        const flags = checkBills([b.bill]);
        return (
          <div key={b.id} className="flag-row">
            <p>
              <b>{b.bill.supplier.value ?? "Unknown supplier"}</b>, bill {b.bill.billNo.value ?? "without a number"}
              {b.bill.billDate.value ? `, ${b.bill.billDate.value}` : ""} · {b.bill.lines.length} lines
              {flags.length ? "" : " · no flags"}
            </p>
            {flags.map((f) => (
              <article key={`${f.line}-${f.rule}`} className="flag">
                <div className="flag-top"><strong className="en">{TITLES[f.rule].en}</strong> <strong lang="ne">{TITLES[f.rule].ne}</strong> <span>Line {f.line + 1}</span> <span className="risk">{rs(f.moneyAtRisk)} at risk</span></div>
                <p className="en">{reason(f, "en")}</p>
                <p lang="ne">{reason(f, "ne")}</p>
                <p className="meta">Step: {RULE_INFO[f.rule].step}. Source: {RULE_INFO[f.rule].source}.</p>
              </article>
            ))}
          </div>
        );
      })}
    </section>
  );
}
