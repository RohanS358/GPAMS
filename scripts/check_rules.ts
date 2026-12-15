// B-08 to B-15 check: `npx tsx scripts/check_rules.ts`.
// Feeds the true values of the sample bills to the rules, as Gemini would return them, and expects exactly the planted
// flags. Then shows that a low-confidence value is skipped until confirmed (B-08, product rule 3).
import { readFileSync } from "node:fs";
import { checkBills } from "../lib/rules";
import type { ReadBill } from "../lib/read-bill";
import { setRef } from "../lib/rules";
import registered from "./fixtures/dda-registered.json";
import recalls from "../data/dda-recalls.json";
setRef({ recalls: recalls.recalls, brands: registered.brands }); // the brand list is a fixture here; the app loads the real DDA list


type Truth = { id: string; billNo: string; date: string; buyer: string; supplier: string; lines: Record<string, any>[] };
const { bills } = JSON.parse(readFileSync("scripts/fixtures/sample-bills/bills.json", "utf8")) as { bills: Truth[] };
const f = <T>(value: T | null) => ({ value, confidence: "high" as const });

const read: ReadBill[] = bills.map((b) => ({
  billNo: f(b.billNo), billDate: f(b.date), supplier: f(b.supplier), buyer: f(b.buyer),
  lines: b.lines.map((l) => ({
    printedName: f(l.printed), generic: f(l.hibName.replace(/\s*\d.*$/, "").toLowerCase()), strength: f(null), form: f(null),
    pack: f(l.pack), quantity: f(l.qty), unitPrice: f(l.price), amount: f(l.amount),
    batch: f(l.batch), mfgDate: f(l.mfg), expiryDate: f(l.expiry),
    match: { code: l.hibCode, name: l.hibName, rate: l.hibRate, confidence: "high" as const },
  })),
}));

let bad = 0;
const fail = (msg: string) => (bad++, console.log("FAIL", msg));
const key = (bill: number, line: number, rule: string) => `${bills[bill].id} line ${line + 1} ${rule}`;

const want = new Set(bills.flatMap((b, bi) => b.lines.flatMap((l, li) => l.expectedFlags.map((r: string) => key(bi, li, r)))));
const flags = checkBills(read);
const got = new Set(flags.map((x) => key(x.bill, x.line, x.rule)));
for (const k of want) if (!got.has(k)) fail(`missed: ${k}`);
for (const k of got) if (!want.has(k)) fail(`extra: ${k}`);
if (flags.some((x, i) => i && x.score > flags[i - 1].score)) fail("not ranked by score");
console.log(`top flag: ${key(flags[0].bill, flags[0].line, flags[0].rule)}, NPR ${flags[0].moneyAtRisk} at risk`);

// Product rule 3: S01 line 1 is priced at 3x. Read with low confidence, it must not be flagged until confirmed.
const s01 = structuredClone(read[0]);
s01.lines[0].unitPrice = { value: 3, confidence: "low" };
if (checkBills([s01]).some((x) => x.line === 0 && x.rule === "price_above_reference")) fail("used an unconfirmed price");
s01.lines[0].unitPrice.confirmed = true;
if (!checkBills([s01]).some((x) => x.line === 0 && x.rule === "price_above_reference")) fail("ignored a confirmed price");
// An unreadable batch is not a missing batch.
const s03 = structuredClone(read[2]);
s03.lines[0].batch = { value: null, confidence: "low" };
if (checkBills([s03]).some((x) => x.rule === "missing_batch_or_expiry")) fail("flagged an unreadable batch as missing");

// With no registered-brand list loaded, the brand check stays off (it must not flag every brand).
setRef({ recalls: [], brands: [] });
if (checkBills(read).some((x) => x.rule === "not_registered")) fail("not_registered fires with no brand list");
setRef({ recalls: recalls.recalls, brands: registered.brands });

console.log(bad ? `${bad} failed` : `${want.size} planted flags found, no extras, unconfirmed values skipped`);
process.exit(bad ? 1 : 0);
