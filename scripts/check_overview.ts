// Run: npx tsx scripts/check_overview.ts
import assert from "node:assert";
import { daily, flagsByMonth, kpis, riskByWeek, states, type Row } from "../lib/overview";

const now = Date.UTC(2026, 11, 15), D = 864e5;
const fl = (rule: string, mark?: string) => ({ rule, mark, moneyAtRisk: 100 }) as unknown as Row["flags"][number];
const rows: Row[] = [
  { savedAt: now - 2 * D, atRisk: 300, flags: [fl("a", "valid"), fl("b"), fl("a")] },
  { savedAt: now - 40 * D, atRisk: 100, flags: [fl("a")] },
  { savedAt: now - 5 * D, atRisk: 0, flags: [] },
];
const k = kpis(rows, now);
assert.equal(k.bills.value, 2); assert.equal(k.bills.previous, 1); assert.equal(k.bills.pct, 100);
assert.equal(k.atRisk.value, 300); assert.equal(k.flags.value, 3); assert.equal(k.reviewed.value, 33);
assert.equal(kpis([], now).bills.pct, 0);
assert.equal(kpis(rows.slice(0, 1), now).bills.pct, null); // from nothing: no percentage
const w = riskByWeek(rows, now, 4);
assert.equal(w.length, 4); assert.equal(w.reduce((t, x) => t + x.current, 0), 300);
const m = flagsByMonth(rows, now, 3);
assert.equal(m.rows.length, 3); assert.equal(m.top[0], "a");
assert.equal(m.rows[2].total, 3);
assert.equal(daily(rows, now, 28).current.reduce((t, x) => t + x.bills, 0), 2);
assert.deepEqual(states(rows, now, 28).map((s) => s.value), [2, 1, 0, 0]);
console.log("overview ok");
