// Run: npx tsx scripts/check_analytics.ts. One pass over the sample records: every view returns something sane.
import assert from "node:assert";
import { benchmark, priceTrends, quality, regions, repeatDirect, supplierScores } from "../lib/analytics";
import { checkRecords } from "../lib/monitor-rules";
import { RECORDS } from "./fixtures/records";

const flags = checkRecords(RECORDS);
const s = supplierScores(RECORDS, flags);
assert.equal(s.length, RECORDS.suppliers.length);
assert.ok(s.some((x) => x.value > 0));
const q = quality(RECORDS);
assert.ok(q.every((x) => x.score === null || (x.score >= 0 && x.score <= 100)));
assert.ok(regions(RECORDS, flags, () => true).length >= 1);
assert.ok(benchmark(RECORDS).every((b) => b.index > 0));
priceTrends(RECORDS); repeatDirect(RECORDS);
console.log("analytics ok", { suppliers: s.length, quality: q[0]?.score });
