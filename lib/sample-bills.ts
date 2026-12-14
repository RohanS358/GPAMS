// B-63: the 18 sample bills (data/sample-bills/bills.json, B-03) as the bill reader returns them, every field read with
// high confidence. The dashboard shows them under saved bills, so it is never empty, even on a fresh database after a
// project move; scripts/check_rules.ts checks the rules against the same bills.
import truth from "@/data/sample-bills/bills.json";
import type { ReadBill } from "@/lib/read-bill";

export type Truth = (typeof truth.bills)[number];
export const SAMPLE_TRUTH: Truth[] = truth.bills;

const f = <T>(value: T | null) => ({ value, confidence: "high" as const });

export const toReadBill = (b: Truth): ReadBill => ({
  billNo: f(b.billNo), billDate: f(b.date), supplier: f(b.supplier), buyer: f(b.buyer),
  lines: b.lines.map((l) => ({
    printedName: f(l.printed), generic: f(l.hibName.replace(/\s*\d.*$/, "").toLowerCase()), strength: f(null), form: f(null),
    pack: f(l.pack), quantity: f(l.qty), unitPrice: f(l.price), amount: f(l.amount),
    batch: f(l.batch), mfgDate: f(l.mfg), expiryDate: f(l.expiry),
    match: { code: l.hibCode, name: l.hibName, rate: l.hibRate, confidence: "high" as const },
  })),
});

/** Shaped like saved bills; the id prefix keeps their review marks apart from real ones. */
export const SAMPLE_BILLS = SAMPLE_TRUTH.map((b) => ({ id: `sample${b.id}`, savedAt: 0, bill: toReadBill(b), sample: true as const }));
