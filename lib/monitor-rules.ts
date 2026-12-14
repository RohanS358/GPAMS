// B-37: rules on the joined purchase records, one per real step where something can go wrong. Each rule is plain code
// (product rule 1), carries the numbers it decided on (for the reason text), and cites its source in RULE_INFO
// (lib/reasons.ts). A flag means "worth checking" (product rule 2). Supply-risk signals are kept apart from flags: a real
// shortage caused by a stalled tender or an unpaid supplier is not misconduct (Bir Hospital report, docs/reference).
import { RECORDS, type Contract, type Delivery, type Order, type Records } from "@/lib/records";
import { SETTINGS, STRENGTH, fiscalYear, type RuleId, type Settings } from "@/lib/rules";

export type MonitorFlag = {
  rule: RuleId;
  kind: "flag" | "supply";
  facilityId: string;
  /** The purchase (order id) or stock-out report the flag is about: the purchase file opens on it. */
  ref: string;
  date: string;
  moneyAtRisk: number;
  strength: number;
  score: number;
  evidence: Record<string, string | number>;
};

const SUPPLY: RuleId[] = ["payment_overdue", "tender_stalled"];
const DAY = 864e5;
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
const months = (from: string, to: string) => {
  const [fy, fm] = from.split("-").map(Number), [ty, tm] = to.split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm);
};
const r2 = (n: number) => Math.round(n * 100) / 100;
const value = (d: Delivery) => r2(d.lines.reduce((t, l) => t + l.quantity * l.unitPrice, 0));

/** The records for one purchase, joined. This join is what no current system does (lib/records.ts). */
export function index(r: Records = RECORDS) {
  const contract = new Map(r.contracts.map((c) => [c.id, c]));
  const order = new Map(r.orders.map((o) => [o.id, o]));
  const deliveryOf = new Map(r.deliveries.map((d) => [d.orderId, d]));
  const inspectionOf = new Map(r.inspections.map((i) => [i.deliveryId, i]));
  const storeOf = new Map(r.storeEntries.map((s) => [s.deliveryId, s]));
  const paymentOf = new Map(r.payments.map((p) => [p.deliveryId, p]));
  const plan = new Map(r.plans.map((p) => [p.facilityId, new Set(p.items.map((i) => i.item))]));
  /** The stock record for an item on or before a day (the latest one), if one was taken within a week. */
  const stockOn = (facilityId: string, item: string, iso: string) =>
    r.stock.filter((s) => s.facilityId === facilityId && s.item === item && s.asOf <= iso && days(s.asOf, iso) <= 7)
      .sort((a, b) => b.asOf.localeCompare(a.asOf))[0];
  const facilityOf = (o: Order) => contract.get(o.contractId)!.facilityId;
  return { r, contract, order, deliveryOf, inspectionOf, storeOf, paymentOf, plan, stockOn, facilityOf };
}
export type Index = ReturnType<typeof index>;

/** Every flag and supply signal in the records, highest score first. */
export function checkRecords(r: Records = RECORDS, s: Settings = SETTINGS): MonitorFlag[] {
  const ix = index(r);
  const out: MonitorFlag[] = [];
  const add = (rule: RuleId, facilityId: string, ref: string, date: string, moneyAtRisk: number, evidence: MonitorFlag["evidence"]) =>
    out.push({ rule, kind: SUPPLY.includes(rule) ? "supply" : "flag", facilityId, ref, date, moneyAtRisk: r2(moneyAtRisk), strength: STRENGTH[rule], score: 0, evidence });

  // Step 1: spending this fiscal year past the facility's budget head (MoHP guideline 2081 (ग)3; H Annex 1). The order that
  // crosses it is at risk for the excess; every later order for its whole value.
  const spent = new Map<string, number>();
  for (const o of [...r.orders].filter((o) => o.date >= r.fyStart).sort((a, b) => a.date.localeCompare(b.date))) {
    const c = ix.contract.get(o.contractId)!, b = r.budgets?.find((x) => x.facilityId === c.facilityId);
    if (!b) continue;
    const v = r2(o.lines.reduce((t, l) => t + l.quantity * (c.items.find((i) => i.item === l.item)?.unitPrice ?? 0), 0));
    const before = spent.get(c.facilityId) ?? 0, after = r2(before + v);
    spent.set(c.facilityId, after);
    if (after > b.amount)
      add("over_budget", c.facilityId, o.id, o.date, Math.min(v, after - b.amount), { order: o.id, head: b.head, budget: b.amount, spent: Math.round(after), over: Math.round(after - b.amount) });
  }

  const panSeen = new Set<string>();
  for (const o of [...r.orders].sort((a, b) => a.date.localeCompare(b.date))) {
    const c = ix.contract.get(o.contractId)!;
    const f = c.facilityId;
    const d = ix.deliveryOf.get(o.id);

    // Step 2: buying an item that is not in the approved annual plan (H Annex 1; G (ग)1).
    for (const l of o.lines)
      if (!ix.plan.get(f)?.has(l.item))
        add("outside_annual_plan", f, o.id, o.date, l.quantity * (c.items.find((t) => t.item === l.item)?.unitPrice ?? 0), { item: l.item });

    if (!d) continue;
    const se = ix.storeOf.get(d.id), insp = ix.inspectionOf.get(d.id), pay = ix.paymentOf.get(d.id);

    // Steps 8-10: payment needs certified supply and a store entry for the invoice (H Ch.1 §12, §13, §16; PPA 57).
    if (pay && (!se || se.date > pay.date))
      add("paid_without_store_entry", f, o.id, pay.date, pay.amount,
        se ? { voucher: pay.voucherNo, invoice: d.invoiceNo, paid: pay.date, entered: se.date, days: days(pay.date, se.date), amount: pay.amount }
          : { voucher: pay.voucherNo, invoice: d.invoiceNo, paid: pay.date, entered: "none", amount: pay.amount });

    // Step 7: the invoice must add up, and show the supplier's PAN (invoice record in docs/reference/hospital-records-requirements.md).
    if (d.stated) {
      const net = value(d), off = Math.max(Math.abs(d.stated.net - net), Math.abs(d.stated.net + d.stated.vat - d.stated.total));
      if (off > 1) add("invoice_arithmetic", f, o.id, d.date, off, { invoice: d.invoiceNo, lines: net, net: d.stated.net, vat: d.stated.vat, total: d.stated.total });
    }
    const sup = r.suppliers.find((x) => x.id === c.supplierId);
    if (sup && !sup.pan && !panSeen.has(f + c.supplierId) && panSeen.add(f + c.supplierId))
      add("supplier_without_pan", f, o.id, d.date, value(d), { invoice: d.invoiceNo, supplier: sup.name });

    // Step 8-9: goods are entered in the store only after quantity and quality are confirmed (H Ch.1 §13).
    if (se && (!insp || insp.date > se.date))
      add("store_entry_without_inspection", f, o.id, se.date, value(d), { invoice: d.invoiceNo, entered: se.date });

    // Step 7, 10: late delivery, and no liquidated damages taken at payment (T Schedule 2, SCC GCC 26.1; G (घ)3).
    if (c.deliveryDays) {
      const late = days(o.date, d.date) - c.deliveryDays;
      if (late > 0 && pay && pay.ldDeducted === 0)
        add("late_delivery", f, o.id, d.date, Math.min(value(d) * 0.0005 * late, value(d) * 0.1),
          { invoice: d.invoiceNo, taken: days(o.date, d.date), allowed: c.deliveryDays, due: r2(Math.min(value(d) * 0.0005 * late, value(d) * 0.1)) });
    }

    // Step 8: at least 3/4 of the shelf life left on delivery (T Technical Specification 5; G (घ)2).
    for (const l of d.lines) {
      const life = c.items.find((t) => t.item === l.item)?.lifeMonths;
      const left = months(d.date.slice(0, 7), l.expiry);
      if (life && left < life * s.minShelfFraction)
        add("short_shelf_life_at_delivery", f, o.id, d.date, l.quantity * l.unitPrice,
          { item: l.item, monthsLeft: left, life, needed: Math.ceil(life * s.minShelfFraction), expiry: l.expiry });
    }

    // Step 10, supply risk: goods in the store, still unpaid past the contract's days (T SCC GCC 15.1).
    const allowed = c.paymentDays ?? s.paymentDays;
    if (se && !pay && days(se.date, r.asOf) > allowed)
      add("payment_overdue", f, o.id, se.date, value(d), { invoice: d.invoiceNo, waiting: days(se.date, r.asOf), allowed });
  }

  for (const c of r.contracts) {
    const f = c.facilityId;
    const orders = r.orders.filter((o) => o.contractId === c.id).sort((a, b) => a.date.localeCompare(b.date));
    const contractValue = c.items.reduce((t, i) => t + i.quantity * i.unitPrice, 0);

    // Step 5-6: ordered beyond the quantity band allowed at award (T BDS ITB 40.1). Flag the order that crosses it.
    for (const t of c.items) {
      let total = 0;
      for (const o of orders) {
        const before = total;
        total += o.lines.filter((l) => l.item === t.item).reduce((a, l) => a + l.quantity, 0);
        const limit = t.quantity * (1 + s.awardBand);
        if (before <= limit && total > limit)
          add("qty_beyond_award_band", f, o.id, o.date, (total - limit) * t.unitPrice,
            { item: t.item, ordered: total, contracted: t.quantity, limit: Math.floor(limit) });
      }
    }

    // Step 5, 11: price above the MRP the supplier declared (D cl. 4; T Price Schedule).
    for (const t of c.items) {
      const first = orders.find((o) => o.lines.some((l) => l.item === t.item));
      const ordered = orders.flatMap((o) => o.lines).filter((l) => l.item === t.item).reduce((a, l) => a + l.quantity, 0);
      if (first && t.unitPrice > t.mrp)
        add("price_above_mrp", f, first.id, first.date, (t.unitPrice - t.mrp) * ordered, { item: t.item, price: t.unitPrice, mrp: t.mrp });
    }

    // Step 5, B-26/B-29: the same HIB item at a price well above what other facilities pay (median of their contracts).
    for (const t of c.items) {
      const peers = r.contracts.filter((x) => x.facilityId !== f).flatMap((x) => x.items.filter((i) => i.hibCode && i.hibCode === t.hibCode).map((i) => i.unitPrice)).sort((a, b) => a - b);
      if (peers.length < s.peerMin) continue;
      const median = peers.length % 2 ? peers[(peers.length - 1) / 2] : (peers[peers.length / 2 - 1] + peers[peers.length / 2]) / 2;
      const first = orders.find((o) => o.lines.some((l) => l.item === t.item));
      const ordered = orders.flatMap((o) => o.lines).filter((l) => l.item === t.item).reduce((a, l) => a + l.quantity, 0);
      if (first && t.unitPrice > median * s.peerFactor)
        add("price_above_peers", f, first.id, first.date, (t.unitPrice - median) * ordered, { item: t.item, price: t.unitPrice, median: r2(median), peers: peers.length });
    }

    // Step 4, emergency: needs a write-up, a decision one level up, and a public notice within 3 days above Rs 10 lakh
    // (H Ch.3 §2, §12). Stock above the emergency order point on the day is our own check (inferred, H Ch.2 §3).
    if (c.method === "emergency" && c.emergency && orders[0]) {
      const e = c.emergency;
      const why: string[] = [];
      const ev: MonitorFlag["evidence"] = { value: r2(contractValue) };
      if (!e.writeUp) why.push("no_writeup");
      if (!e.approvedBy) why.push("no_approval");
      if (contractValue > s.emergencyNoticeAbove && (!e.noticeOn || days(c.signed, e.noticeOn) > s.emergencyNoticeDays)) {
        why.push("notice");
        ev.noticeDays = e.noticeOn ? days(c.signed, e.noticeOn) : "none";
      }
      for (const t of c.items) {
        const st = ix.stockOn(f, t.item, c.signed);
        if (st && st.onHand > st.eop) { why.push("stock"); Object.assign(ev, { item: t.item, onHand: st.onHand, eop: st.eop }); }
      }
      if (why.length) add("emergency_without_basis", f, orders[0].id, c.signed, contractValue, { ...ev, why: why.join(",") });
    }

    // Step 5, supply risk: the tender for an item is stalled (the Bir pattern: real shortage, not misconduct).
    if (c.status === "re-tender pending")
      add("tender_stalled", f, c.id, c.signed, 0, { items: c.items.map((i) => i.item).join(", ") });
  }

  // Step 4: the same firm direct-bought more than once in a fiscal year (H Annex 1 item 18; PPA 8(2)).
  const direct = new Map<string, Contract[]>();
  for (const c of r.contracts.filter((x) => x.method === "direct")) {
    const k = `${c.facilityId}|${c.supplierId}|${fiscalYear(c.signed)}`;
    direct.set(k, [...(direct.get(k) ?? []), c]);
  }
  for (const cs of direct.values()) {
    if (cs.length < 2) continue;
    cs.sort((a, b) => a.signed.localeCompare(b.signed));
    const last = r.orders.filter((o) => o.contractId === cs.at(-1)!.id).sort((a, b) => b.date.localeCompare(a.date))[0];
    const together = cs.reduce((t, c) => t + c.items.reduce((a, i) => a + i.quantity * i.unitPrice, 0), 0);
    if (last) add("split_purchase", cs[0].facilityId, last.id, last.date, together,
      { buys: cs.length, supplier: r.suppliers.find((x) => x.id === cs[0].supplierId)?.name ?? cs[0].supplierId, together: Math.round(together), limit: s.directLimit });
  }

  // Step 11: "out of stock" reported while stock records show units above the emergency order point, or the item was
  // entered in the store in the 14 days before (KP; H Ch.2 §3; inferred check). A few units below that point is a real
  // shortage, and the stock-out check (B-39) says "order now" instead. Money at risk: the stock the claim says is not there, or what was bought
  // outside the contract in the 30 days after, whichever is larger.
  for (const so of r.stockouts) {
    const st = ix.stockOn(so.facilityId, so.item, so.date);
    const recent = r.deliveries.find((d) => {
      const o = ix.order.get(d.orderId)!;
      const se = ix.storeOf.get(d.id);
      return ix.facilityOf(o) === so.facilityId && d.lines.some((l) => l.item === so.item) && se && se.date <= so.date && days(se.date, so.date) <= 14;
    });
    if (!(st && st.onHand > st.eop) && !recent) continue;
    const price = r.contracts.flatMap((c) => (c.facilityId === so.facilityId ? c.items : [])).find((t) => t.item === so.item)?.unitPrice ?? 0;
    const after = r.orders.filter((o) => {
      const c = ix.contract.get(o.contractId)!;
      return c.facilityId === so.facilityId && ["direct", "emergency"].includes(c.method) && o.date >= so.date && days(so.date, o.date) <= 30;
    }).flatMap((o) => o.lines.filter((l) => l.item === so.item).map((l) => l.quantity * (ix.contract.get(o.contractId)!.items.find((t) => t.item === l.item)?.unitPrice ?? 0)))
      .reduce((a, b) => a + b, 0);
    add("stockout_while_in_stock", so.facilityId, so.id, so.date, Math.max(after, (st?.onHand ?? 0) * price), {
      item: so.item, onHand: st?.onHand ?? 0, eop: st?.eop ?? 0, asOf: st?.asOf ?? "none", entered: recent ? ix.storeOf.get(recent.id)!.date : "none", boughtAfter: r2(after),
    });
  }

  return out.map((f) => ({ ...f, score: Math.round(f.moneyAtRisk * f.strength) })).sort((a, b) => b.score - a.score);
}
