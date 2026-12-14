import type { MonitorFlag } from "@/lib/monitor-rules";
import { reason, RULE_INFO, TITLES } from "@/lib/reasons";

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

/** One record flag: title, money at risk, the reason in both languages, and the step and source it rests on. */
export default function MonitorFlagCard({ f }: { f: MonitorFlag }) {
  const info = RULE_INFO[f.rule];
  return (
    <article className={f.kind === "supply" ? "flag supply" : "flag"}>
      <div className="flag-top">
        <strong className="en">{TITLES[f.rule].en}</strong> <strong lang="ne">{TITLES[f.rule].ne}</strong>
        {f.moneyAtRisk > 0 && <span className="risk">{rs(f.moneyAtRisk)} {f.kind === "supply" ? "waiting" : "at risk"}</span>}
      </div>
      <p className="en">{reason(f, "en")}</p>
      <p lang="ne">{reason(f, "ne")}</p>
      <p className="meta">Step: {info.step}. Source: {info.source}.</p>
      {/* B-66: who decided, on every flag */}
      <p className="meta decided">Raised by a published rule in code, from the records. No AI decides a flag.</p>
    </article>
  );
}
