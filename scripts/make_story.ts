// B-42: `npx tsx scripts/make_story.ts`. Writes data/story-s01.json: sample bill S01's known values in the shape the
// reader returns. The story page plays it when the live reader (Gemini) is busy or unreachable, and says so.
import { readFileSync, writeFileSync } from "node:fs";
import { checkBills } from "../lib/rules";
import type { ReadBill } from "../lib/read-bill";

const b = JSON.parse(readFileSync("data/sample-bills/bills.json", "utf8")).bills.find((x: { id: string }) => x.id === "S01");
const f = <T>(value: T | null) => ({ value, confidence: "high" as const });
const bill: ReadBill = {
  billNo: f(b.billNo), billDate: f(b.date), supplier: f(b.supplier), buyer: f(b.buyer),
  lines: b.lines.map((l: Record<string, any>) => ({
    printedName: f(l.printed), generic: f(l.hibName.replace(/\s*\d.*$/, "").toLowerCase()), strength: f(null), form: f(null),
    pack: f(l.pack), quantity: f(l.qty), unitPrice: f(l.price), amount: f(l.amount),
    batch: f(l.batch), mfgDate: f(l.mfg), expiryDate: f(l.expiry), box: null,
    match: { code: l.hibCode, name: l.hibName, rate: l.hibRate, confidence: "high" as const },
  })),
};
const flags = checkBills([bill]);
if (flags.length !== 2) throw new Error(`S01 should give 2 flags, got ${flags.length}`);
writeFileSync("data/story-s01.json", JSON.stringify(bill) + "\n");
console.log(`S01: ${bill.lines.length} lines, flags: ${flags.map((x) => `line ${x.line + 1} ${x.rule} Rs ${Math.round(x.moneyAtRisk)}`).join(", ")}`);
