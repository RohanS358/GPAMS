// B-39 check: `npx tsx scripts/check_stockout.ts`. Each planted stock-out claim gets the right answer at its date:
// stock exists where the records show it, supply problem where the tender is stalled, order now for a real shortage.
import { RECORDS } from "./fixtures/records";
import { triage } from "../lib/stockout";

const WANT = { "H1|Metformin 500 mg SR|2026-12-04": "stock", "P1|Carbamazepine CR 200 mg|2026-11-30": "stock",
  "H3|Amiodarone HCl 100mg|2026-12-09": "supply", "P5|Ebastine 20 mg|2026-12-10": "order" } as const;
let bad = 0;
for (const [k, want] of Object.entries(WANT)) {
  const [f, item, date] = k.split("|");
  const t = triage(f, item, date, RECORDS);
  if (t?.answer !== want) (bad++, console.log(`FAIL ${k}: ${t?.answer}, want ${want}`));
  else if (!t.facts.length || t.facts.some((x) => /undefined|NaN/.test(x))) (bad++, console.log(`FAIL ${k}: facts ${t.facts}`));
}
if (triage("H1", "No such item", RECORDS.asOf, RECORDS) !== null) (bad++, console.log("FAIL unknown item gives an answer"));
console.log(bad ? `${bad} failed` : "4 planted claims: stock, stock, supply, order, each with its facts");
process.exit(bad ? 1 : 0);
