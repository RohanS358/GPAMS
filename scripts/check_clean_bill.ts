// B-18 check: `npx tsx scripts/check_clean_bill.ts`. A bill sent back by the browser is rebuilt from known fields,
// takes HIB rates from our table (a tampered rate is ignored), and anything malformed is refused.
import { cleanBill } from "../lib/clean-bill";
import { HIB } from "../lib/hib";

const f = (value: unknown, confidence = "high") => ({ value, confidence });
const hib = HIB[0];
const line = {
  printedName: f("Calpol 500mg Tab"), generic: f("paracetamol"), strength: f("500 mg"), form: f("tablet"), pack: f(null),
  quantity: f(100), unitPrice: f(3), amount: f(300), batch: f("AP2130"), mfgDate: f("2024-11"), expiryDate: f("2026-11", "low"),
  box: [10, 20, 30, 40], match: { code: hib.code, name: "tampered", rate: 0.01, confidence: "high" }, extra: "<script>",
};
const bill = { billNo: f("1"), billDate: f("2025-03-14"), supplier: f("Sample"), buyer: f(null), lines: [line], evil: 1 };

let bad = 0;
const check = (ok: boolean, what: string) => ok ? console.log("ok  ", what) : (bad++, console.log("FAIL", what));
const c = cleanBill(bill);
check(!!c && c.lines.length === 1, "a good bill is kept");
check(c?.lines[0].match?.rate === hib.rate && c?.lines[0].match?.name === hib.name, "HIB rate and name come from our table");
check(!("evil" in (c ?? {})) && !("extra" in (c?.lines[0] ?? {})), "unknown keys are dropped");
check(c?.lines[0].expiryDate.confidence === "low" && !c?.lines[0].expiryDate.confirmed, "low confidence stays low");
check(cleanBill({ ...bill, lines: [{ ...line, quantity: f("100") }] }) === null, "a number sent as text is refused");
check(cleanBill({ ...bill, lines: [{ ...line, match: { ...line.match, code: "nope" } }] }) === null, "an unknown HIB code is refused");
check(cleanBill({ ...bill, supplier: f("x".repeat(201)) }) === null, "over-long text is refused");
check(cleanBill({ ...bill, lines: Array(101).fill(line) }) === null, "more than 100 lines is refused");
check(cleanBill({ ...bill, lines: [{ ...line, batch: f("A", "certain") }] }) === null, "an unknown confidence is refused");
check(cleanBill(null) === null && cleanBill("x") === null, "non-objects are refused");
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
