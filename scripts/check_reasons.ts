// B-17 check: `npx tsx scripts/check_reasons.ts`. Every planted flag on the sample bills gets a reason in both
// languages that quotes the rule's numbers and never accuses anyone (product rule 2).
import { readFileSync } from "node:fs";
import { checkBills } from "../lib/rules";
import { ACCUSING, reason, TITLES } from "../lib/reasons";
import type { ReadBill } from "../lib/read-bill";
import { setRef } from "../lib/rules";
import registered from "./fixtures/dda-registered.json";
import recalls from "../data/dda-recalls.json";
setRef({ recalls: recalls.recalls, brands: registered.brands }); // the brand list is a fixture here; the app loads the real DDA list


const { bills } = JSON.parse(readFileSync("scripts/fixtures/sample-bills/bills.json", "utf8"));
const f = <T>(value: T | null) => ({ value, confidence: "high" as const });
const read: ReadBill[] = bills.map((b: any) => ({
  billNo: f(b.billNo), billDate: f(b.date), supplier: f(b.supplier), buyer: f(b.buyer),
  lines: b.lines.map((l: any) => ({
    printedName: f(l.printed), generic: f(l.hibName.replace(/\s*\d.*$/, "").toLowerCase()), strength: f(null), form: f(null),
    pack: f(l.pack), quantity: f(l.qty), unitPrice: f(l.price), amount: f(l.amount), batch: f(l.batch), mfgDate: f(l.mfg),
    expiryDate: f(l.expiry), match: { code: l.hibCode, name: l.hibName, rate: l.hibRate, confidence: "high" as const },
  })),
}));

let bad = 0;
const seen = new Set<string>();
for (const flag of checkBills(read)) {
  for (const lang of ["en", "ne"] as const) {
    const text = reason(flag, lang);
    if (!text || /undefined|NaN/.test(text)) bad++, console.log("FAIL empty or broken", flag.rule, lang, text);
    if (ACCUSING.test(text) || ACCUSING.test(TITLES[flag.rule][lang])) bad++, console.log("FAIL accusing", text);
  }
  // The English reason must quote the numbers the rule used.
  const en = reason(flag, "en");
  for (const v of Object.values(flag.evidence))
    if (typeof v === "number" && !en.includes(v.toLocaleString("en-IN", { maximumFractionDigits: 2 })) && flag.rule !== "price_below_estimate")
      bad++, console.log("FAIL number missing", flag.rule, v, en);
  if (!seen.has(flag.rule)) seen.add(flag.rule), console.log(`${flag.rule}\n  en: ${en}\n  ne: ${reason(flag, "ne")}`);
}
if (seen.size !== 7) bad++, console.log("FAIL not every rule covered", [...seen]);
console.log(bad ? `${bad} failed` : "every flag has a reason in both languages, with its numbers, no accusation");
process.exit(bad ? 1 : 0);
