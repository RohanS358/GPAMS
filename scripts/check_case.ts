// B-43 check: `npx tsx scripts/check_case.ts`. For every facility with flags, the letter built in code passes the
// draft check and asks for documents; a draft with a number not in the evidence, accusing words, or an empty part is
// rejected; a faithful draft that reformats the evidence's numbers (Nepali digits, commas) is accepted.
import { codeDraft, evidence, problems } from "../lib/case";
import { checkRecords } from "../lib/monitor-rules";
import { RECORDS } from "./fixtures/records";

let bad = 0;
const fail = (m: string) => (bad++, console.log("FAIL", m));
const all = checkRecords(RECORDS).filter((f) => f.kind === "flag");
let n = 0;
for (const fac of RECORDS.facilities) {
  const flags = all.filter((f) => f.facilityId === fac.id);
  if (!flags.length) continue;
  n++;
  const e = evidence(fac.id, flags, RECORDS);
  const d = codeDraft(e);
  const why = problems(d, e);
  if (why) fail(`${fac.id} code draft: ${why}`);
  if (!e.documents.length) fail(`${fac.id}: no documents requested`);
}
const e = evidence("P4", all.filter((f) => f.facilityId === "P4"), RECORDS);
const good = codeDraft(e);
const cases: [string, typeof good, boolean][] = [
  ["invented deadline", { ...good, letter_en: good.letter_en + " Reply within 7 days." }, false],
  ["invented amount", { ...good, brief_en: "P4 paid Rs 5,10,000 without a store entry; ask for the store entry report." }, false],
  ["accusing", { ...good, letter_en: good.letter_en.replace("worth checking", "a fraud") }, false],
  ["accusing ne", { ...good, letter_ne: good.letter_ne + " यो भ्रष्टाचार हो।" }, false],
  ["empty", { ...good, letter_ne: "" }, false],
  ["numbered documents", { ...good, letter_en: good.letter_en + "\nDocuments:\n" + e.documents.map((d, i) => `${i + 1}. ${d.en}`).join("\n") }, true],
  ["Nepali digits of evidence numbers", { ...good, brief_en: "One open flag: Rs 4,98,000 paid on 2026-11-14 with no store entry for invoice INV-S7-22220.", letter_ne: good.letter_ne + " रु ४,९८,०००" }, true],
];
for (const [name, d, ok] of cases) if ((problems(d, e) === null) !== ok) fail(`${name}: ${problems(d, e) ?? "accepted"}`);
console.log(bad ? `${bad} failed` : `code letters pass for ${n} facilities; invented numbers, accusations and empty parts rejected; faithful reformatting accepted`);
process.exit(bad ? 1 : 0);
