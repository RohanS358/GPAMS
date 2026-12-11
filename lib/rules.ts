// B-09 to B-15. Plain rules decide every flag (product rule 1). Gemini output is only an input, and a value read with
// low confidence is skipped until a person confirms it (rule 3). A flag means "worth checking", never "fraud" (rule 2),
// and carries the numbers it was decided on, so the reason (B-17) can be built from them alone.
import recalls from "@/data/dda-recalls.json";
import registered from "@/data/dda-registered.json";
import { usable } from "@/lib/fields";
import type { ReadBill } from "@/lib/read-bill";

export const SETTINGS = {
  priceAboveFactor: 1.25, // B-09: flag above 1.25x the HIB rate
  priceBelowFactor: 0.7, // B-10: 30% below the estimate, the cut-off in the 2026 procurement amendment
  minShelfMonths: 12, // B-11: no national rule; set it to the contract's clause
  quotationLimit: 500000, // B-13: assumed until the current threshold is confirmed (open question)
  splitWindowDays: 30, // B-13: buys of one item this close together count as one purchase
};
export type Settings = typeof SETTINGS;

export type RuleId =
  | "price_above_reference" | "price_below_estimate" | "short_shelf_life" | "missing_batch_or_expiry"
  | "split_purchase" | "not_registered" | "recalled_batch";

export type Flag = {
  bill: number; // index in the list passed to checkBills
  line: number; // 0-based
  rule: RuleId;
  moneyAtRisk: number; // NPR
  strength: number; // 0..1, how strongly the evidence points at a problem
  score: number; // moneyAtRisk x strength, for ranking (B-15)
  evidence: Record<string, string | number>;
};

// How much weight each kind of evidence carries when ranking. A recall notice is a fact; an unverified brand list is not.
const STRENGTH: Record<RuleId, number> = {
  recalled_batch: 1, price_above_reference: 0.9, split_purchase: 0.8, short_shelf_life: 0.7,
  missing_batch_or_expiry: 0.6, price_below_estimate: 0.5, not_registered: 0.4,
};

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
const RECALLED = new Map(recalls.recalls.map((r) => [norm(r.batch), r]));
const BRANDS = registered.brands.map(norm);
const firstWord = (s: string | null | undefined) => norm((s ?? "").trim().split(/[\s(]/)[0] ?? "");

/** "1x10" -> 10, "10x10" -> 100, "10's" -> 10; nothing readable -> 1. */
export function unitsPerPack(pack: string | null) {
  const n = (pack ?? "").match(/\d+/g)?.map(Number) ?? [];
  return n.length ? n.reduce((a, b) => a * b, 1) : 1;
}

function monthsBetween(from: string, to: string) {
  const [fy, fm] = from.split("-").map(Number), [ty, tm] = to.split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm);
}
const ISO_MONTH = /^\d{4}-\d{2}/;

type Line = ReadBill["lines"][number];

function lineFlags(bill: ReadBill, l: Line, s: Settings): Omit<Flag, "bill" | "line" | "score">[] {
  const out: Omit<Flag, "bill" | "line" | "score">[] = [];
  const amount = usable(l.amount) && l.amount.value !== null ? l.amount.value : 0;
  const add = (rule: RuleId, moneyAtRisk: number, evidence: Flag["evidence"]) =>
    out.push({ rule, moneyAtRisk: Math.round(moneyAtRisk * 100) / 100, strength: STRENGTH[rule], evidence });

  // B-09, B-10: price per HIB unit against the HIB rate.
  if (l.match && usable(l.match) && usable(l.unitPrice) && usable(l.pack) && usable(l.quantity) && l.unitPrice.value && l.quantity.value) {
    const units = unitsPerPack(l.pack.value);
    const perUnit = l.unitPrice.value / units;
    const ratio = perUnit / l.match.rate;
    const evidence = { perUnit: Math.round(perUnit * 100) / 100, reference: l.match.rate, ratio: Math.round(ratio * 100) / 100, hibCode: l.match.code, hibName: l.match.name };
    if (ratio > s.priceAboveFactor) add("price_above_reference", (perUnit - l.match.rate) * units * l.quantity.value, evidence);
    if (ratio < s.priceBelowFactor) add("price_below_estimate", amount, evidence);
  }

  // B-11: shelf life left on the bill date.
  if (usable(l.expiryDate) && usable(bill.billDate) && ISO_MONTH.test(l.expiryDate.value ?? "") && ISO_MONTH.test(bill.billDate.value ?? "")) {
    const left = monthsBetween(bill.billDate.value!.slice(0, 7), l.expiryDate.value!.slice(0, 7));
    if (left < s.minShelfMonths) add("short_shelf_life", amount, { monthsLeft: left, minimum: s.minShelfMonths, expiry: l.expiryDate.value! });
  }

  // B-12: a batch or expiry the bill does not show. Only a confident "not there" counts, never an unreadable one.
  const missing = [usable(l.batch) && !l.batch.value && "batch", usable(l.expiryDate) && !l.expiryDate.value && "expiry"].filter(Boolean);
  if (missing.length) add("missing_batch_or_expiry", amount, { missing: missing.join(", ") });

  // B-14: batch on a DDA recall notice; branded product not on the registered list.
  const recall = usable(l.batch) && l.batch.value ? RECALLED.get(norm(l.batch.value)) : undefined;
  if (recall) add("recalled_batch", amount, { batch: l.batch.value!, product: recall.product, reason: recall.reason, source: recall.source });
  if (usable(l.printedName) && l.printedName.value) {
    const printed = norm(l.printedName.value);
    const generic = [firstWord(l.generic.value), firstWord(l.match?.name)].filter(Boolean);
    const isGeneric = generic.some((g) => firstWord(l.printedName.value) === g);
    if (!isGeneric && !BRANDS.some((b) => printed.includes(b))) add("not_registered", amount, { product: l.printedName.value });
  }
  return out;
}

/** B-13: one item bought from one supplier by one buyer in several bills, each under the quotation limit, together over it. */
function splitFlags(bills: ReadBill[], s: Settings): Omit<Flag, "score">[] {
  const total = (b: ReadBill) => b.lines.reduce((t, l) => t + (usable(l.amount) && l.amount.value ? l.amount.value : 0), 0);
  const groups = new Map<string, { bill: number; line: number; day: number; amount: number }[]>();
  bills.forEach((b, bi) => {
    if (!usable(b.billDate) || !/^\d{4}-\d{2}-\d{2}$/.test(b.billDate.value ?? "") || !usable(b.supplier)) return;
    const day = Date.parse(b.billDate.value!) / 86400000;
    b.lines.forEach((l, li) => {
      if (!l.match || !usable(l.match)) return;
      const key = [usable(b.buyer) ? norm(b.buyer.value ?? "") : "", norm(b.supplier.value ?? ""), l.match.code].join("|");
      groups.set(key, [...(groups.get(key) ?? []), { bill: bi, line: li, day, amount: usable(l.amount) && l.amount.value ? l.amount.value : 0 }]);
    });
  });
  const out: Omit<Flag, "score">[] = [];
  for (const items of groups.values()) {
    const billsIn = [...new Set(items.map((i) => i.bill))];
    if (billsIn.length < 2) continue;
    const days = items.map((i) => i.day);
    const span = Math.max(...days) - Math.min(...days);
    const totals = billsIn.map((bi) => total(bills[bi]));
    const together = totals.reduce((a, b) => a + b, 0);
    if (span <= s.splitWindowDays && totals.every((t) => t < s.quotationLimit) && together > s.quotationLimit)
      for (const i of items)
        out.push({ bill: i.bill, line: i.line, rule: "split_purchase", moneyAtRisk: i.amount, strength: STRENGTH.split_purchase,
          evidence: { bills: billsIn.length, days: Math.round(span), together: Math.round(together), limit: s.quotationLimit } });
  }
  return out;
}

/** Every flag across the bills, highest score (money at risk x strength of evidence) first: B-15. */
export function checkBills(bills: ReadBill[], s: Settings = SETTINGS): Flag[] {
  const flags = [
    ...bills.flatMap((b, bi) => b.lines.flatMap((l, li) => lineFlags(b, l, s).map((f) => ({ ...f, bill: bi, line: li })))),
    ...splitFlags(bills, s),
  ];
  return flags.map((f) => ({ ...f, score: Math.round(f.moneyAtRisk * f.strength) })).sort((a, b) => b.score - a.score);
}
