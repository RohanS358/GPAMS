// B-40 check: `npx tsx scripts/check_risk.ts`. The ranking puts facilities with open flags first, drops flags the
// monitor marked explained or wrong, keeps answered and valid ones open, and counts supply signals apart.
import { RECORDS } from "./fixtures/records";
import { checkRecords } from "../lib/monitor-rules";
import { rank, statusKey, WINDOWS } from "../lib/risk";

let bad = 0;
const fail = (m: string) => (bad++, console.log("FAIL", m));
const flags = checkRecords(RECORDS);
for (const w of WINDOWS) {
  const rows = rank(flags, w, {}, RECORDS);
  for (let i = 1; i < rows.length; i++) if (rows[i].score > rows[i - 1].score) fail(`${w}d not sorted`);
  if (rows.length !== 13) fail(`${w}d: ${rows.length} facilities`);
}
const r90 = rank(flags, 90, {}, RECORDS);
const top = r90[0];
const topFlags = flags.filter((f) => f.facilityId === top.id && f.kind === "flag");
const closed = Object.fromEntries(topFlags.map((f) => [statusKey(f), "explained" as const]));
if (rank(flags, 90, closed, RECORDS).find((r) => r.id === top.id)!.open !== 0) fail("explained flags still open");
const answered = Object.fromEntries(topFlags.map((f) => [statusKey(f), "answered" as const]));
const a = rank(flags, 90, answered, RECORDS).find((r) => r.id === top.id)!;
if (a.open !== top.open || a.answered !== top.open) fail("answered flags should stay open and be counted");
if (r90.find((r) => r.id === "H3")!.supply < 1) fail("H3 stalled tender not counted as supply");
if (r90.reduce((t, r) => t + r.open, 0) !== flags.filter((f) => f.kind === "flag" && (Date.parse("2026-12-12") - Date.parse(f.date)) / 864e5 < 90).length) fail("open count mismatch");
console.log(bad ? `${bad} failed` : `ranking sorted for ${WINDOWS.join("/")} days; top ${top.name} (${top.open} open); explained drops out, answered stays, supply apart`);
process.exit(bad ? 1 : 0);
