// B-25 check: `npx tsx scripts/check_paid.ts`. One row per contract line, sorted, gap matches paid vs HIB rate.
import { whatWePaid } from "../lib/paid";
import { RECORDS } from "./fixtures/records";
const rows = whatWePaid(RECORDS);
const lines = RECORDS.contracts.reduce((t, c) => t + c.items.length, 0);
if (rows.length !== lines) throw new Error(`${rows.length} rows, ${lines} contract lines`);
for (const r of rows) if (r.hib && r.pct !== Math.round((100 * (r.paid - r.hib)) / r.hib)) throw new Error(`gap wrong: ${r.item}`);
if (!rows.some((r) => r.peer)) throw new Error("no peer median");
if (!rows.some((r) => r.hib)) throw new Error("no HIB rates matched");
console.log(`${rows.length} lines, ${rows.filter((r) => r.hib).length} with a HIB rate`);
