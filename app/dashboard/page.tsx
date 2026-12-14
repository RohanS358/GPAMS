import { Suspense } from "react";
import Link from "next/link";
import Nav from "@/app/nav";
import { connection } from "next/server";
import { checkBills, type Flag } from "@/lib/rules";
import { reason, RULE_INFO, TITLES } from "@/lib/reasons";
import { rs, rsShort } from "@/lib/money";
import { SAMPLE_BILLS } from "@/lib/sample-bills";
import { flagKey, listBills, listMarks, type Mark, type SavedBill } from "@/lib/store";
import Review from "./review";

export const metadata = { title: "Dashboard · AushadhiLens" };

/** B-75: one horizontal bar chart (ranking), shared by the two summaries. */
function Bars({ id, title, rows }: { id: string; title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, v]) => v));
  return (
    <section className="card result" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <figure className="bars">
        {rows.map(([k, v]) => (
          <div key={k} className="bar-row" title={`${k}: ${rs(v)}`}>
            <span className="bar-name">{k}</span>
            <span className="bar-track"><span className="bar risk-bar" style={{ width: `${(100 * v) / max}%` }} /></span>
            <span className="bar-value">{rsShort(v)}</span>
          </div>
        ))}
      </figure>
    </section>
  );
}

const total = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);

async function Board() {
  await connection(); // live data: read at request time, never at build
  let saved: SavedBill[] = [], marks: Record<string, Mark> = {}, failed = false;
  try {
    [saved, marks] = await Promise.all([listBills(), listMarks()]);
  } catch (e) {
    console.error("dashboard read failed", e);
    failed = true;
  }
  // Each group checked together, so split purchases across bills are found (B-13); saved and sample bills never mix.
  // B-63: the sample bills come after any saved ones, so the dashboard is never empty.
  const group = (list: (SavedBill & { sample?: true })[]) => {
    const found = checkBills(list.map((s) => s.bill));
    return list
      .map((s, i) => ({ ...s, flags: found.filter((f) => f.bill === i) }))
      .map((b) => ({ ...b, atRisk: b.flags.reduce((t, f) => t + f.moneyAtRisk, 0) }))
      .sort((a, b) => b.atRisk - a.atRisk);
  };
  const byBill = [...group(saved), ...group(SAMPLE_BILLS)];
  const flags = byBill.flatMap((b) => b.flags);
  const keyOf = (id: string, f: Flag) => flagKey(id, f.line, f.rule);
  const reviewed = byBill.flatMap((b) => b.flags.map((f) => marks[keyOf(b.id, f)]).filter(Boolean));
  const valid = reviewed.filter((m) => m === "valid").length;

  const atRisk = flags.reduce((t, f) => t + f.moneyAtRisk, 0);
  const byRule = new Map<string, number>(), bySupplier = new Map<string, number>();
  for (const b of byBill) for (const f of b.flags) {
    byRule.set(TITLES[f.rule].en, (byRule.get(TITLES[f.rule].en) ?? 0) + f.moneyAtRisk);
    const sup = b.bill.supplier.value ?? "Unknown supplier";
    bySupplier.set(sup, (bySupplier.get(sup) ?? 0) + f.moneyAtRisk);
  }
  const dates = byBill.map((b) => b.bill.billDate.value).filter(Boolean).sort() as string[];
  const flagged = byBill.filter((b) => b.flags.length);
  const clean = byBill.filter((b) => !b.flags.length);

  return (
    <>
      <div className="stats kpis">
        <div className="card stat"><b>{byBill.length}</b><span>bills: {saved.length} saved, {SAMPLE_BILLS.length} sample</span></div>
        <div className="card stat"><b>{flags.length}</b><span>flags on {flagged.length} bills</span></div>
        <div className="card stat money"><b title={rs(atRisk)}>{rsShort(atRisk)}</b><span>at risk</span></div>
        <div className="card stat">
          <b>{reviewed.length ? `${Math.round((100 * valid) / reviewed.length)}%` : "–"}</b>
          <span>{reviewed.length ? `of ${reviewed.length} reviewed flags marked valid` : "flags marked valid (none reviewed yet)"}</span>
        </div>
      </div>
      {dates.length > 0 && <p className="meta">Bills dated {dates[0]} to {dates[dates.length - 1]}. Every flag is a rule in code with its source; Gemini only reads the bill.</p>}
      {failed && <p className="error" role="alert">Saved bills could not be loaded, so only the sample bills are shown. Try again in a minute.</p>}
      {!saved.length && !failed && <p className="hint">No saved bills yet. <Link href="/check">Check a bill</Link> and save it to see it here, above the samples.</p>}

      <div className="desk-grid halves">
        <Bars id="by-rule" title="Money at risk by rule" rows={total(byRule)} />
        <Bars id="by-supplier" title="Money at risk by supplier" rows={total(bySupplier)} />
      </div>

      <section className="card result" aria-labelledby="bills-h">
        <h2 id="bills-h">Bills with flags, most money at risk first</h2>
        <div className="bill-rows">
          {flagged.map((b) => (
            <details key={b.id} className="bill-row">
              <summary>
                <span className="bill-who">{b.sample && <span className="sample-tag">Sample</span>}<b>{b.bill.supplier.value ?? "Unknown supplier"}</b></span>
                <span className="meta">Bill {b.bill.billNo.value ?? "–"} · {b.bill.billDate.value ?? "no date"} · {b.bill.buyer.value ?? "buyer not read"}</span>
                <span className="meta">{b.flags.length} flag{b.flags.length === 1 ? "" : "s"}</span>
                <span className="risk mval">{rs(b.atRisk)}</span>
              </summary>
              <ol className="flags">
                {b.flags.map((f) => (
                  <li key={keyOf(b.id, f)} className="flag">
                    <div className="flag-top">
                      <b className="en">{TITLES[f.rule].en}</b> <span lang="ne">{TITLES[f.rule].ne}</span>
                      <span>Line {f.line + 1}: {b.bill.lines[f.line]?.printedName.value ?? ""}</span>
                      <span className="risk">{rs(f.moneyAtRisk)} at risk</span>
                    </div>
                    <p className="en">{reason(f, "en")}</p>
                    <p lang="ne">{reason(f, "ne")}</p>
                    <div className="flag-foot">
                      <p className="meta decided">Rule in code. Source: {RULE_INFO[f.rule].source}.</p>
                      <Review billId={b.id} line={f.line} rule={f.rule} initial={marks[keyOf(b.id, f)] ?? null} />
                    </div>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
        {clean.length > 0 && (
          <details className="quiet">
            <summary>{clean.length} bills with nothing flagged</summary>
            <ul className="first">
              {clean.map((b) => (
                <li key={b.id}><span>{b.sample && <span className="sample-tag">Sample</span>}{b.bill.supplier.value ?? "Unknown supplier"}</span><span className="meta">Bill {b.bill.billNo.value ?? "–"} · {b.bill.billDate.value ?? "no date"} · {b.bill.buyer.value ?? ""}</span></li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </>
  );
}

export default function Dashboard() {
  return (
    <main className="shell">
      <header>
        <Nav here="/dashboard" />
        <h1>Dashboard</h1>
        <p className="lede">Where the money at risk is, by rule and by supplier, then each bill. Open a bill to see its flags and mark each one once you have looked into it.</p>
      </header>
      <Suspense fallback={<p className="hint">Loading the bills…</p>}>
        <Board />
      </Suspense>
    </main>
  );
}
