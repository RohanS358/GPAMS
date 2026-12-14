import { Suspense } from "react";
import Link from "next/link";
import Nav from "@/app/nav";
import { connection } from "next/server";
import { checkBills, type Flag } from "@/lib/rules";
import { reason, RULE_INFO, TITLES } from "@/lib/reasons";
import { SAMPLE_BILLS } from "@/lib/sample-bills";
import { flagKey, listBills, listMarks, type Mark, type SavedBill } from "@/lib/store";
import Review from "./review";

export const metadata = { title: "Dashboard · AushadhiLens" };

const rs = (n: number) => `Rs ${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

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

  return (
    <>
      <div className="stats">
        <div className="card stat"><b>{byBill.length}</b><span>bills: {saved.length} saved, {SAMPLE_BILLS.length} sample</span></div>
        <div className="card stat"><b>{flags.length}</b><span>flags worth checking</span></div>
        <div className="card stat"><b>{rs(flags.reduce((t, f) => t + f.moneyAtRisk, 0))}</b><span>at risk</span></div>
        <div className="card stat">
          <b>{reviewed.length ? `${Math.round((100 * valid) / reviewed.length)}%` : "—"}</b>
          <span>{reviewed.length ? `of ${reviewed.length} reviewed flags marked valid` : "no flags reviewed yet"}</span>
        </div>
      </div>
      {failed && <p className="error" role="alert">Saved bills could not be loaded, so only the sample bills are shown. Try again in a minute.</p>}
      {!saved.length && !failed && <p className="hint">No saved bills yet. <Link href="/check">Check a bill</Link> and save it to see it here, above the samples.</p>}
      <ol className="bills">
        {byBill.map((b) => (
          <li key={b.id} className="card bill">
            <div className="flag-top">
              <b>{b.sample && <span className="sample-tag">Sample</span>}{b.bill.supplier.value ?? "Unknown supplier"}</b>
              <span>Bill {b.bill.billNo.value ?? "—"} · {b.bill.billDate.value ?? "no date"} · {b.bill.buyer.value ?? "buyer not read"}</span>
              <span className={b.atRisk ? "risk" : "hint"}>{b.atRisk ? `${rs(b.atRisk)} at risk` : "nothing flagged"}</span>
            </div>
            {b.flags.length > 0 && (
              <ol className="flags">
                {b.flags.map((f) => (
                  <li key={keyOf(b.id, f)} className="flag">
                    <div className="flag-top">
                      <b>{TITLES[f.rule].en}</b> <span lang="ne">{TITLES[f.rule].ne}</span>
                      <span>Line {f.line + 1}: {b.bill.lines[f.line]?.printedName.value ?? ""}</span>
                      <span className="risk">{rs(f.moneyAtRisk)} at risk</span>
                    </div>
                    <p>{reason(f, "en")}</p>
                    <p lang="ne">{reason(f, "ne")}</p>
                    <p className="meta decided">Raised by a rule in code. Source: {RULE_INFO[f.rule].source}. Gemini only reads the bill; it never decides a flag.</p>
                    <Review billId={b.id} line={f.line} rule={f.rule} initial={marks[keyOf(b.id, f)] ?? null} />
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}

export default function Dashboard() {
  return (
    <main className="shell">
      <header>
        <Nav here="/dashboard" />
        <h1>Dashboard</h1>
        <p className="lede">Every saved bill, the one with the most money at risk first, then 18 sample bills with planted problems. Mark each flag once you have looked into it.</p>
      </header>
      <Suspense fallback={<p className="hint">Loading the bills…</p>}>
        <Board />
      </Suspense>
    </main>
  );
}
