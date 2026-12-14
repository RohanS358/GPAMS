// B-08 to B-15 check: `npx tsx scripts/check_rules.ts`.
// Feeds the true values of the sample bills to the rules, as Gemini would return them, and expects exactly the planted
// flags. Then shows that a low-confidence value is skipped until confirmed (B-08, product rule 3).
import { checkBills } from "../lib/rules";
import { SAMPLE_TRUTH as bills, toReadBill } from "../lib/sample-bills";

const read = bills.map(toReadBill);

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

console.log(bad ? `${bad} failed` : `${want.size} planted flags found, no extras, unconfirmed values skipped`);
process.exit(bad ? 1 : 0);
