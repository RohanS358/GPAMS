// B-39: check an "out of stock" claim against the records before anyone buys outside the contract. The Bir Hospital
// report (docs/reference/bir-hospital-stockout-kathmandu-post-2026-12-07.md) shows both causes: patients told to buy
// outside while stock may exist, and real shortages from stalled tenders and unpaid suppliers. The answer tells them
// apart. Stock levels are eLMIS-style (handbook 2079 Ch.2 §3). The checks are ours (inferred), not a legal rule.
import { checkRecords, index } from "@/lib/monitor-rules";
import { RECORDS, type Records } from "@/lib/records";

export type Answer = "stock" | "supply" | "order";
export type Triage = { answer: Answer; facts: string[]; item: string; facilityId: string; date: string };

const DAY = 864e5;
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const n = (x: number) => x.toLocaleString("en-IN");

/** Items a facility keeps stock records for: the ones a claim can be checked against. */
export const itemsOf = (facilityId: string, r: Records = RECORDS) =>
  [...new Set(r.stock.filter((s) => s.facilityId === facilityId).map((s) => s.item))].sort();

export function triage(facilityId: string, item: string, date = RECORDS.asOf, r: Records = RECORDS): Triage | null {
  const ix = index(r);
  const st = r.stock.filter((s) => s.facilityId === facilityId && s.item === item && s.asOf <= date)
    .sort((a, b) => b.asOf.localeCompare(a.asOf))[0];
  if (!st) return null;
  const out = (answer: Answer, facts: string[]): Triage => ({ answer, facts, item, facilityId, date });
  const facts = [`Stock record ${st.asOf}: ${n(st.onHand)} on hand; emergency order point ${n(st.eop)}, minimum ${n(st.min)}, maximum ${n(st.max)}.`];

  // 1. Stock exists: above the emergency order point, or entered in the store in the last 14 days.
  const entered = r.deliveries
    .filter((d) => ix.facilityOf(ix.order.get(d.orderId)!) === facilityId && d.lines.some((l) => l.item === item))
    .map((d) => ({ d, se: ix.storeOf.get(d.id) }))
    .filter((x) => x.se && x.se.date <= date && days(x.se.date, date) <= 14)
    .sort((a, b) => b.se!.date.localeCompare(a.se!.date))[0];
  if (entered) {
    const q = entered.d.lines.filter((l) => l.item === item).reduce((t, l) => t + l.quantity, 0);
    facts.push(`${n(q)} entered in the store on ${entered.se!.date} (invoice ${entered.d.invoiceNo}).`);
  }
  if (st.onHand > st.eop || entered) return out("stock", facts);

  // 2. Real shortage with a supply cause: the tender is stalled, the supplier is unpaid, or an order is late.
  const contracts = r.contracts.filter((c) => c.facilityId === facilityId && c.items.some((i) => i.item === item));
  const stalled = contracts.find((c) => c.status === "re-tender pending");
  if (stalled) facts.push(`The tender for it (${stalled.id}) is waiting to be re-run.`);
  const unpaid = checkRecords(r).find((f) => f.rule === "payment_overdue" && f.facilityId === facilityId &&
    contracts.some((c) => c.id === ix.order.get(f.ref)?.contractId));
  if (unpaid) facts.push(`The supplier has waited ${unpaid.evidence.waiting} days for payment on invoice ${unpaid.evidence.invoice} (allowed ${unpaid.evidence.allowed}).`);
  const pending = r.orders.find((o) => contracts.some((c) => c.id === o.contractId) && o.date <= date &&
    o.lines.some((l) => l.item === item) && !ix.deliveryOf.get(o.id));
  if (pending) facts.push(`Order ${pending.id} from ${pending.date} is not delivered yet.`);
  if (stalled || unpaid || pending) return out("supply", facts);

  // 3. Real shortage, nothing on the way: order now.
  facts.push("Nothing is on order and no tender or payment is holding it up.");
  return out("order", facts);
}
