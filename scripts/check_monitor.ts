// B-37 check: `npx tsx scripts/check_monitor.ts`. The record rules find every case planted in data/sample-monitor.json
// and nothing else, every flag carries a reason in both languages and a cited source, and the clean late delivery
// (damages deducted) and the real shortages (no stock, nothing recent) are not flagged.
import { checkRecords } from "../lib/monitor-rules";
import { RECORDS } from "../lib/records";
import { reason, RULE_INFO, TITLES } from "../lib/reasons";

const ACCUSING = /fraud|corrupt|cheat|steal|theft|guilty|ठगी|भ्रष्टाचार|चोरी|दोषी|जालसाजी/i;

let bad = 0;
const fail = (m: string) => (bad++, console.log("FAIL", m));
const key = (x: { rule: string; facilityId: string; ref: string }) => `${x.facilityId} ${x.rule} ${x.ref}`;
const flags = checkRecords();
const want = new Set(RECORDS.planted.map(key));
const got = new Set(flags.map(key));
for (const k of want) if (!got.has(k)) fail(`missed: ${k}`);
for (const k of got) if (!want.has(k)) fail(`extra: ${k}`);
for (const f of flags) {
  for (const lang of ["en", "ne"] as const) {
    const t = reason(f, lang);
    if (!t || /undefined|NaN|\[object/.test(t)) fail(`reason ${f.rule} ${lang}: ${t}`);
    if (ACCUSING.test(t) || ACCUSING.test(TITLES[f.rule][lang])) fail(`accusing words in ${f.rule} ${lang}: ${t}`);
  }
  if (!RULE_INFO[f.rule]?.source || !RULE_INFO[f.rule]?.step) fail(`no step or source for ${f.rule}`);
}
const top = flags.filter((f) => f.kind === "flag");
console.log(`${top.length} flags, ${flags.length - top.length} supply signals. Top: ${top[0].facilityId} ${top[0].rule} Rs ${top[0].moneyAtRisk.toLocaleString("en-IN")}`);
for (const f of top.slice(0, 3)) console.log(`  ${f.facilityId} ${reason(f, "en")}`);
console.log(bad ? `${bad} failed` : `all ${want.size} planted cases found, no extras, every flag has en/ne reasons and a source, no accusing words`);
process.exit(bad ? 1 : 0);
