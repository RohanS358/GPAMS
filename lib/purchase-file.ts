// B-38: one purchase file, its records in process order, and whether it is ready for the procurement officer to
// recommend payment. The officer collects the store entry report and recommends payment (docs/reference/
// procurement-handbook-2079.md Ch.1 §2); payment follows certified supply (Ch.1 §16). Today those records sit apart.
import { checkRecords, index, type MonitorFlag } from "@/lib/monitor-rules";
import { RECORDS, type Records } from "@/lib/records";
import { SETTINGS } from "@/lib/rules";

export type StepState = "ok" | "missing" | "problem" | "pending";
export type Step = { name: string; system: string; date: string | null; state: StepState; detail: string };

const rs = (n: number) => `Rs ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const DAY = 864e5;

export function purchaseFile(orderId: string, r: Records = RECORDS) {
  const ix = index(r);
  const order = ix.order.get(orderId);
  if (!order) return null;
  const contract = ix.contract.get(order.contractId)!;
  const facility = r.facilities.find((f) => f.id === contract.facilityId)!;
  const supplier = r.suppliers.find((s) => s.id === contract.supplierId)!;
  const delivery = ix.deliveryOf.get(order.id);
  const inspection = delivery && ix.inspectionOf.get(delivery.id);
  const store = delivery && ix.storeOf.get(delivery.id);
  const payment = delivery && ix.paymentOf.get(delivery.id);
  const flags = checkRecords(r).filter((f) => f.ref === order.id);
  const has = (rule: string) => flags.some((f) => f.rule === rule);
  const value = order.lines.reduce((t, l) => t + l.quantity * (contract.items.find((i) => i.item === l.item)?.unitPrice ?? 0), 0);

  const budget = r.budgets?.find((b) => b.facilityId === facility.id);
  const steps: Step[] = [
    { name: "Budget", system: budget?.system ?? "Budget system", date: null, state: has("over_budget") ? "problem" : budget ? "ok" : "missing",
      detail: budget ? `${budget.head}, ${budget.fiscalYear}: ${rs(budget.amount)}${has("over_budget") ? "; this order goes past it" : ""}` : "No budget head on record" },
    { name: "Annual plan", system: "Procurement unit", date: null, state: has("outside_annual_plan") ? "problem" : "ok",
      detail: has("outside_annual_plan") ? "An item is not in the approved plan" : "All items are in the approved plan" },
    { name: contract.method === "emergency" ? "Emergency purchase file" : "Contract", system: contract.source, date: contract.signed,
      state: has("emergency_without_basis") || has("price_above_mrp") || has("price_above_peers") || has("split_purchase") ? "problem" : "ok",
      detail: `${contract.id}, ${contract.method.replace("_", " ")}, ${supplier.name}` },
    { name: "Order", system: "PAMS", date: order.date, state: has("qty_beyond_award_band") ? "problem" : "ok",
      detail: `${order.lines.length} line${order.lines.length > 1 ? "s" : ""}, ${rs(value)}` },
    { name: "Delivery and invoice", system: "Supplier", date: delivery?.date ?? null,
      state: !delivery ? "pending" : has("late_delivery") || has("short_shelf_life_at_delivery") || has("invoice_arithmetic") || has("supplier_without_pan") ? "problem" : "ok",
      detail: delivery ? `Invoice ${delivery.invoiceNo}` : "Not delivered yet" },
    { name: "Inspection", system: "Inspection committee", date: inspection?.date ?? null,
      state: !delivery ? "pending" : !inspection ? "missing" : store && inspection.date > store.date ? "problem" : "ok",
      detail: inspection ? `Report ${inspection.id}, ${inspection.result}` : delivery ? "No inspection report" : "" },
    { name: "Store entry (दाखिला)", system: "PAMS", date: store?.date ?? null,
      state: !delivery ? "pending" : !store ? (payment ? "missing" : "pending") : payment && store.date > payment.date ? "problem" : "ok",
      detail: store ? `Report ${store.id}` : delivery ? "No store entry report" : "" },
    { name: "Payment", system: "Accounts", date: payment?.date ?? null,
      state: payment ? (has("paid_without_store_entry") || has("late_delivery") ? "problem" : "ok") : "pending",
      detail: payment ? `Voucher ${payment.voucherNo}, ${rs(payment.amount)}${payment.ldDeducted ? `, damages deducted ${rs(payment.ldDeducted)}` : ""}` : "Not paid yet" },
  ];

  // "Ready to recommend payment?" Only meaningful before payment. Informational: the officer decides.
  const late = delivery && contract.deliveryDays ? Math.round((Date.parse(delivery.date) - Date.parse(order.date)) / DAY) - contract.deliveryDays : 0;
  const deliveredValue = delivery ? delivery.lines.reduce((t, l) => t + l.quantity * l.unitPrice, 0) : 0;
  const checks = [
    { ok: !has("over_budget"), text: "Within this year's budget head (MoHP guideline 2081 (ग)3)" },
    { ok: !has("outside_annual_plan"), text: "Items in the approved annual plan (handbook Annex 1)" },
    { ok: !has("emergency_without_basis") && !has("split_purchase"), text: "Buying method followed the rules (handbook Ch.1 §11, Ch.3, Annex 1 item 18)" },
    { ok: !!delivery, text: "Goods delivered with an invoice" },
    { ok: !!inspection && (!store || inspection.date <= store.date), text: "Inspected before store entry (handbook Ch.1 §13)" },
    { ok: !!store, text: "Store entry report collected (handbook Ch.1 §2, §13)" },
    { ok: !has("short_shelf_life_at_delivery"), text: `At least ${SETTINGS.minShelfFraction * 4}/4 of shelf life left (tender TS 5)` },
    { ok: !has("qty_beyond_award_band"), text: "Within the contract quantity band (tender BDS ITB 40.1)" },
    { ok: !has("price_above_peers"), text: "Price in line with what other facilities pay (our check)" },
    { ok: !has("price_above_mrp"), text: "Price at or below the declared MRP (pharmacy directive 2078 cl. 4)" },
  ];
  const ld = late > 0 ? Math.min(deliveredValue * 0.0005 * late, deliveredValue * 0.1) : 0;
  return {
    order, contract, facility, supplier, delivery, inspection, store, payment, steps, value,
    flags: flags as MonitorFlag[],
    readiness: payment ? null : { ready: checks.every((c) => c.ok), checks, ld: Math.round(ld * 100) / 100, late },
  };
}

/** The purchases one facility's officer works on: unpaid first, then the rest, newest first. */
export function purchasesOf(facilityId: string, r: Records = RECORDS) {
  const ix = index(r);
  const flags = checkRecords(r);
  return r.orders
    .filter((o) => ix.facilityOf(o) === facilityId)
    .map((o) => {
      const d = ix.deliveryOf.get(o.id);
      return { id: o.id, date: o.date, paid: !!(d && ix.paymentOf.get(d.id)), delivered: !!d, flags: flags.filter((f) => f.ref === o.id && f.kind === "flag").length };
    })
    .sort((a, b) => Number(a.paid) - Number(b.paid) || b.date.localeCompare(a.date));
}
