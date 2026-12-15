// B-36: build scripts/fixtures/sample-monitor.json, SAMPLE records shaped like the real ones (lib/records.ts).
// Run: npx tsx scripts/make_sample_monitor.ts
//
// What is real: the hospital contract's item names, units and quantities come from the PoAHS Medicine Package I tender
// (docs/reference/poahs-tender-package-1-items.csv), and reference prices come from the HIB 2081 list. Everything else
// (facilities, suppliers, prices, dates, orders, deliveries, payments, stock) is made up and labelled sample. Facility
// and supplier names are fictional, so no real body carries a made-up flag. Same output every run (fixed seed).
import { readFileSync, writeFileSync } from "node:fs";
import { matchHib } from "../lib/hib";
import type { Contract, Delivery, Inspection, Order, Payment, Records, Stock, StockOut, StoreEntry } from "../lib/records";

const AS_OF = "2026-12-12";
let seed = 2083;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
const day = (iso: string, n: number) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
const month = (iso: string, n: number) => { const d = new Date(iso); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const round2 = (n: number) => Math.round(n * 100) / 100;

// ---- The real tender items that match an HIB medicine clearly (single medicines, tablets, capsules, vials, ampoules).
const rows = readFileSync("docs/reference/poahs-tender-package-1-items.csv", "utf8").trim().split("\n").slice(1).map((line) => {
  const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)!.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"'));
  return { item: cells[1].trim(), unit: cells[2].trim(), quantity: Number(cells[3]) };
});
const POOL = rows
  .filter((r) => !r.item.includes("+") && ["Tab", "Cap", "Vial", "Amp"].includes(r.unit) && r.quantity >= 500)
  .map((r) => ({ ...r, hib: matchHib([r.item], r.item, r.unit) }))
  .filter((r) => r.hib?.confidence === "high" && r.hib.rate > 0)
  .map((r) => ({ item: r.item, unit: r.unit, quantity: r.quantity, hibCode: r.hib!.code, rate: r.hib!.rate }));
if (POOL.length < 70) throw new Error(`only ${POOL.length} tender items match HIB clearly`);

const facilities: Records["facilities"] = [
  { id: "H1", name: "Sample Regional Hospital", tier: "hospital", sample: true },
  { id: "H2", name: "Sample District Hospital A", tier: "hospital", sample: true },
  { id: "H3", name: "Sample District Hospital B", tier: "hospital", sample: true },
  ...Array.from({ length: 6 }, (_, i) => ({ id: `P${i + 1}`, name: `Sample Rural Municipality ${i + 1} health section`, tier: "palika" as const, sample: true as const })),
  ...Array.from({ length: 4 }, (_, i) => ({ id: `P${i + 7}`, name: `Sample Municipality ${i + 1} health section`, tier: "palika" as const, sample: true as const })),
];
const suppliers: Records["suppliers"] = Array.from({ length: 8 }, (_, i) => ({ id: `S${i + 1}`, name: `Sample Pharma Traders ${i + 1}`, sample: true }));

const contracts: Contract[] = [], orders: Order[] = [], deliveries: Delivery[] = [], inspections: Inspection[] = [];
const storeEntries: StoreEntry[] = [], payments: Payment[] = [], stock: Stock[] = [], stockouts: StockOut[] = [];
const planted: Records["planted"] = [];
const planItems = new Map<string, Map<string, number>>();
const n = { c: 0, o: 0, d: 0 };
const batch = () => `${String.fromCharCode(65 + Math.floor(rnd() * 26))}${String.fromCharCode(65 + Math.floor(rnd() * 26))}${1000 + Math.floor(rnd() * 9000)}`;

type Line = { item: (typeof POOL)[number]; quantity: number };
type Chain = {
  deliverAfter?: number; inspect?: boolean; storeAfter?: number | null; payAfter?: number | null;
  /** Deduct liquidated damages at payment: 0.05% of the value a day late, capped at 10% (T SCC GCC 26.1). */
  deductLd?: boolean; shelfUsedMonths?: number;
};

function contract(facilityId: string, supplierId: string, method: Contract["method"], signed: string, lines: Line[],
  extra: Partial<Contract> = {}, price = (r: number) => round2(r * (0.9 + rnd() * 0.2)), mrp = (p: number) => round2(p * (1.25 + rnd() * 0.3))): Contract {
  const c: Contract = {
    id: `C-${facilityId}-${String(++n.c).padStart(3, "0")}`, facilityId, supplierId, method, signed, status: "active",
    source: method === "open_bid" ? "e-GP award (sample)" : method === "emergency" ? "Emergency purchase file (sample)" : "Quotation / direct purchase file (sample)",
    items: lines.map(({ item, quantity }) => {
      const unitPrice = price(item.rate);
      return { item: item.item, unit: item.unit, quantity, unitPrice, mrp: mrp(unitPrice), lifeMonths: pick([24, 36]), hibCode: item.hibCode };
    }),
    ...extra,
  };
  contracts.push(c);
  const plan = planItems.get(facilityId) ?? new Map();
  for (const l of c.items) plan.set(l.item, (plan.get(l.item) ?? 0) + l.quantity);
  planItems.set(facilityId, plan);
  return c;
}

/** One order and what follows it. Clean by default: delivered in 4 days, inspected, entered, paid 20 days later. */
function order(c: Contract, date: string, lines: { item: string; quantity: number }[], ch: Chain = {}): Order {
  const o: Order = { id: `PO-${c.facilityId}-${String(++n.o).padStart(3, "0")}`, contractId: c.id, date, lines };
  orders.push(o);
  const dDate = day(date, ch.deliverAfter ?? 4);
  if (dDate > AS_OF) return o;
  const dId = `D-${String(++n.d).padStart(4, "0")}`;
  deliveries.push({
    id: dId, orderId: o.id, invoiceNo: `INV-${c.supplierId}-${20000 + Math.floor(rnd() * 70000)}`, date: dDate,
    lines: lines.map((l) => {
      const term = c.items.find((t) => t.item === l.item)!;
      const mfg = month(dDate, -(ch.shelfUsedMonths ?? 2));
      return { item: l.item, quantity: l.quantity, unitPrice: term.unitPrice, batch: batch(), mfg, expiry: month(mfg, term.lifeMonths) };
    }),
  });
  const storeDate = ch.storeAfter === null ? null : day(dDate, ch.storeAfter ?? 1);
  if (ch.inspect !== false && day(dDate, 1) <= AS_OF) inspections.push({ id: `IR-${dId}`, deliveryId: dId, date: day(dDate, 1), result: "accepted" });
  if (storeDate && storeDate <= AS_OF) storeEntries.push({ id: `SE-${dId}`, deliveryId: dId, date: storeDate });
  const payDate = ch.payAfter === null ? null : day(dDate, ch.payAfter ?? 20);
  if (payDate && payDate <= AS_OF) {
    const d = deliveries.at(-1)!;
    const value = d.lines.reduce((t, l) => t + l.quantity * l.unitPrice, 0);
    const late = Math.max(0, (ch.deliverAfter ?? 4) - (c.deliveryDays ?? Infinity));
    const ld = ch.deductLd ? round2(Math.min(value * 0.0005 * late, value * 0.1)) : 0;
    payments.push({ id: `PV-${dId}`, deliveryId: dId, voucherNo: `V-${c.facilityId}-${3000 + payments.length}`, date: payDate, amount: round2(value - ld), ldDeducted: ld });
  }
  return o;
}
const plant = (rule: string, facilityId: string, ref: string) => planted.push({ rule, facilityId, ref });
const qty = (q: number, f: number) => Math.max(10, Math.round((q * f) / 10) * 10);
/** A quantity worth about this many rupees at the HIB rate, in tens. */
const worth = (it: { rate: number }, rupees: number) => Math.max(10, Math.round(rupees / it.rate / 10) * 10);

// Items are drawn without repeats so no two purchases accidentally collide.
const pool = [...POOL];
const take = () => pool.splice(Math.floor(rnd() * pool.length), 1)[0];

// ---- H1: the hospital's open-bid contract, real PoAHS items and quantities, sample prices. Ordered month by month.
const h1Items = Array.from({ length: 30 }, take);
const H1 = contract("H1", "S1", "open_bid", "2026-11-12", h1Items.map((item) => ({ item, quantity: item.quantity })), { deliveryDays: 7, paymentDays: 30 });
for (const [k, date] of ["2026-11-14", "2026-11-28", "2026-12-06"].entries())
  order(H1, date, h1Items.slice(k * 8, k * 8 + 8).map((i) => ({ item: i.item, quantity: qty(i.quantity, 0.15) })));
// Planted: ordered past the +15% award band (T BDS ITB 40.1): 0.7 + 0.5 of the contract quantity.
const band = h1Items[25];
order(H1, "2026-11-20", [{ item: band.item, quantity: qty(band.quantity, 0.7) }]);
plant("qty_beyond_award_band", "H1", order(H1, "2026-12-08", [{ item: band.item, quantity: qty(band.quantity, 0.5) }]).id);
// Planted: delivered 12 days after the order, nothing deducted at payment (T Schedule 2, GCC 26.1).
plant("late_delivery", "H1", order(H1, "2026-11-16", [{ item: h1Items[26].item, quantity: qty(h1Items[26].quantity, 0.2) }], { deliverAfter: 12, payAfter: 10 }).id);
// Clean: late, but the damages were deducted.
order(H1, "2026-11-18", [{ item: h1Items[27].item, quantity: qty(h1Items[27].quantity, 0.1) }], { deliverAfter: 10, payAfter: 12, deductLd: true });
// Planted: half the shelf life already gone on delivery (T TS 5 asks for 3/4 left).
plant("short_shelf_life_at_delivery", "H1", order(H1, "2026-11-24", [{ item: h1Items[28].item, quantity: qty(h1Items[28].quantity, 0.1) }], { shelfUsedMonths: 14 }).id);
// Supply risk: entered in the store 45 days ago and still unpaid (T GCC 15.1: pay within 30 days).
plant("payment_overdue", "H1", order(H1, "2026-10-24", [{ item: h1Items[29].item, quantity: qty(h1Items[29].quantity, 0.1) }], { payAfter: null }).id);

// ---- H2: quotation contract with tender terms.
const h2Items = Array.from({ length: 6 }, take);
const H2 = contract("H2", "S2", "quotation", "2026-10-30", h2Items.map((item) => ({ item, quantity: qty(item.quantity, 0.1) })),
  { deliveryDays: 7, paymentDays: 30 });
// Planted: one item priced above the MRP the supplier declared (D cl. 4; T Price Schedule).
H2.items[0].mrp = round2(H2.items[0].unitPrice * 0.85);
plant("price_above_mrp", "H2", order(H2, "2026-11-02", [{ item: H2.items[0].item, quantity: H2.items[0].quantity / 2 }]).id);
order(H2, "2026-11-09", H2.items.slice(1, 4).map((i) => ({ item: i.item, quantity: i.quantity / 2 })));
plant("late_delivery", "H2", order(H2, "2026-11-20", [{ item: H2.items[4].item, quantity: H2.items[4].quantity / 2 }], { deliverAfter: 15, payAfter: 3 }).id);
plant("payment_overdue", "H2", order(H2, "2026-10-31", [{ item: H2.items[5].item, quantity: H2.items[5].quantity / 2 }], { payAfter: null }).id);
// Planted: emergency buy above Rs 10 lakh with the public notice 9 days after the contract (H Ch.3 §12: within 3 days).
const h2e = take();
const H2E = contract("H2", "S3", "emergency", "2026-11-18", [{ item: h2e, quantity: Math.ceil(1_400_000 / h2e.rate / 10) * 10 }], {
  emergency: { writeUp: true, approvedBy: "Sample provincial health directorate", approvedOn: "2026-11-17", noticeOn: "2026-11-27" },
});
plant("emergency_without_basis", "H2", order(H2E, "2026-11-18", [{ item: h2e.item, quantity: H2E.items[0].quantity }]).id);

// ---- H3: payment before store entry; store entry without inspection; a stalled tender behind a real shortage.
const h3Items = Array.from({ length: 4 }, take);
const H3 = contract("H3", "S4", "quotation", "2026-10-20", h3Items.map((item) => ({ item, quantity: qty(item.quantity, 0.08) })), { deliveryDays: 7, paymentDays: 30 });
plant("paid_without_store_entry", "H3", order(H3, "2026-11-05", [{ item: h3Items[0].item, quantity: H3.items[0].quantity }], { storeAfter: 9, payAfter: 3 }).id);
plant("store_entry_without_inspection", "H3", order(H3, "2026-11-12", [{ item: h3Items[1].item, quantity: H3.items[1].quantity }], { inspect: false }).id);
order(H3, "2026-11-20", [{ item: h3Items[2].item, quantity: H3.items[2].quantity }]);
// Planted: an item bought that is not in the approved annual plan (H Annex 1; G (ग)1).
const off = take();
const H3D = contract("H3", "S5", "direct", "2026-11-26", [{ item: off, quantity: worth(off, 180_000) }]);
plant("outside_annual_plan", "H3", order(H3D, "2026-11-26", [{ item: off.item, quantity: H3D.items[0].quantity }]).id);
planItems.get("H3")!.delete(off.item);
// Real shortage, supply problem: the tender for this item is stalled and stock is gone (the Bir pattern, KP).
const stalled = take();
const stalledC = contract("H3", "S6", "open_bid", "2026-07-30", [{ item: stalled, quantity: 2000 }]);
stalledC.status = "re-tender pending";
plant("tender_stalled", "H3", stalledC.id);
stock.push({ facilityId: "H3", item: stalled.item, onHand: 0, min: 400, max: 1600, eop: 200, asOf: "2026-12-09" });
stockouts.push({ id: "SO-H3-01", facilityId: "H3", item: stalled.item, date: "2026-12-09" });

// ---- Palikas: direct buys and quotations, mostly clean.
for (const f of facilities.filter((x) => x.tier === "palika")) {
  for (let k = 0; k < 1; k++) {
    const items = [take(), take()];
    const c = contract(f.id, pick(suppliers.slice(4)).id, "quotation", day("2026-08-01", Math.floor(rnd() * 90)), items.map((item) => ({ item, quantity: worth(item, 60_000 + rnd() * 140_000) })));
    order(c, day(c.signed, 2), c.items.map((i) => ({ item: i.item, quantity: i.quantity })));
  }
}
// Planted: same firm direct-bought twice in the year, together above the Rs 10 lakh direct limit (H Annex 1 item 18; PPA 8(2)).
for (const [f, s, amounts] of [["P3", "S2", [620_000, 540_000]], ["P5", "S4", [210_000, 160_000]]] as const) {
  let last = "";
  for (const [k, amount] of amounts.entries()) {
    const it = take();
    const c = contract(f, s, "direct", day("2026-09-10", k * 40), [{ item: it, quantity: Math.round(amount / it.rate / 10) * 10 }], {}, (r) => r);
    last = order(c, day(c.signed, 1), [{ item: it.item, quantity: c.items[0].quantity }]).id;
  }
  plant("split_purchase", f, last);
}
// Planted: paid, never entered in the store (ghost delivery pattern; H Ch.1 §12, §13, §16; PPA 57).
{
  const it = take();
  const c = contract("P4", "S7", "direct", "2026-11-03", [{ item: it, quantity: worth(it, 480_000) }]);
  plant("paid_without_store_entry", "P4", order(c, "2026-11-04", [{ item: it.item, quantity: c.items[0].quantity }], { storeAfter: null, payAfter: 6 }).id);
}
// Planted: price above declared MRP; store entry without inspection; short shelf life; outside plan.
{
  const it = take();
  const c = contract("P6", "S8", "direct", "2026-10-15", [{ item: it, quantity: worth(it, 250_000) }], {}, undefined, (p) => round2(p * 0.8));
  plant("price_above_mrp", "P6", order(c, "2026-10-16", [{ item: it.item, quantity: c.items[0].quantity }]).id);
  const it2 = take();
  const c2 = contract("P7", "S5", "quotation", "2026-11-01", [{ item: it2, quantity: worth(it2, 310_000) }]);
  plant("store_entry_without_inspection", "P7", order(c2, "2026-11-02", [{ item: it2.item, quantity: c2.items[0].quantity }], { inspect: false }).id);
  const it3 = take();
  const c3 = contract("P8", "S6", "quotation", "2026-11-10", [{ item: it3, quantity: worth(it3, 220_000) }]);
  plant("short_shelf_life_at_delivery", "P8", order(c3, "2026-11-11", [{ item: it3.item, quantity: c3.items[0].quantity }], { shelfUsedMonths: 15 }).id);
  const it4 = take();
  const c4 = contract("P2", "S7", "direct", "2026-11-21", [{ item: it4, quantity: worth(it4, 175_000) }]);
  plant("outside_annual_plan", "P2", order(c4, "2026-11-22", [{ item: it4.item, quantity: c4.items[0].quantity }]).id);
  planItems.get("P2")!.delete(it4.item);
}
// Planted: emergency buy with no approval from one level up (H Ch.3 §2).
{
  const it = take();
  const c = contract("P9", "S3", "emergency", "2026-11-29", [{ item: it, quantity: worth(it, 360_000) }], {
    emergency: { writeUp: true, approvedBy: null, approvedOn: null, noticeOn: null },
  });
  plant("emergency_without_basis", "P9", order(c, "2026-11-29", [{ item: it.item, quantity: c.items[0].quantity }]).id);
}
// Planted: emergency buy while eLMIS showed stock above the emergency order point (H Ch.2 §3; inferred check).
{
  const it = take();
  stock.push({ facilityId: "P10", item: it.item, onHand: 3200, min: 800, max: 3000, eop: 400, asOf: "2026-12-01" });
  const c = contract("P10", "S8", "emergency", "2026-12-02", [{ item: it, quantity: worth(it, 290_000) }], {
    emergency: { writeUp: true, approvedBy: "Sample municipal executive", approvedOn: "2026-12-01", noticeOn: null },
  });
  plant("emergency_without_basis", "P10", order(c, "2026-12-02", [{ item: it.item, quantity: c.items[0].quantity }]).id);
}
// Planted: "out of stock" reported while stock records show units (KP; H Ch.2 §3; inferred check). At H1 the item was
// entered 5 days before; at P1 the claim was followed by a direct buy of the same item from a known supplier.
{
  const it = h1Items[3];
  stock.push({ facilityId: "H1", item: it.item, onHand: 4200, min: 1500, max: 9000, eop: 800, asOf: "2026-12-04" });
  stockouts.push({ id: "SO-H1-01", facilityId: "H1", item: it.item, date: "2026-12-04" });
  plant("stockout_while_in_stock", "H1", "SO-H1-01");
  const it2 = take();
  stock.push({ facilityId: "P1", item: it2.item, onHand: 900, min: 300, max: 1500, eop: 150, asOf: "2026-11-30" });
  stockouts.push({ id: "SO-P1-01", facilityId: "P1", item: it2.item, date: "2026-11-30" });
  const c = contract("P1", "S2", "direct", "2026-12-02", [{ item: it2, quantity: worth(it2, 140_000) }]);
  order(c, "2026-12-02", [{ item: it2.item, quantity: c.items[0].quantity }]);
  plant("stockout_while_in_stock", "P1", "SO-P1-01");
}
// Real shortage, order now: below the emergency order point and nothing on order (no flag; the stock-out check says so).
{
  const it = take();
  stock.push({ facilityId: "P5", item: it.item, onHand: 40, min: 300, max: 1200, eop: 120, asOf: "2026-12-10" });
  stockouts.push({ id: "SO-P5-01", facilityId: "P5", item: it.item, date: "2026-12-10" });
}

// Stock for everything else that was delivered: what came in, less some use, inside the min and max band.
for (const d of deliveries) {
  const o = orders.find((x) => x.id === d.orderId)!;
  const f = contracts.find((c) => c.id === o.contractId)!.facilityId;
  for (const l of d.lines) {
    if (stock.some((s) => s.facilityId === f && s.item === l.item)) continue;
    const max = Math.round(l.quantity * 1.5);
    stock.push({ facilityId: f, item: l.item, onHand: Math.round(l.quantity * (0.4 + rnd() * 0.4)), min: Math.round(max / 4), max, eop: Math.round(max / 8), asOf: AS_OF });
  }
}

// ---- B-26: one HIB item bought by five facilities by quotation at about the HIB rate; one pays about 1.6x. Appended last so
// nothing above changes. No stock records are made for these deliveries (no rule here reads them).
{
  const it = take();
  const [a, b, c2, d2, odd] = ["P7", "P8", "P9", "P10", "P3"];
  [a, b, c2, d2, odd].forEach((f, i) => {
    const c = contract(f, "S3", "quotation", "2026-11-05", [{ item: it, quantity: worth(it, 90_000) }], {}, (r) => round2(r * (i === 4 ? 1.6 : 0.95 + i * 0.03)));
    const o = order(c, "2026-11-08", [{ item: it.item, quantity: c.items[0].quantity }]);
    if (i === 4) plant("price_above_peers", f, o.id);
  });
}

// ---- Invoice record (docs/reference/hospital-records-requirements.md): every delivery states net, VAT and total, and every supplier
// but one has a PAN (all made up). Planted: P2 receives an invoice stated 8% above its lines; P6 buys from a supplier with no PAN.
{
  const [ia, ib] = [take(), take()];
  const c1 = contract("P2", "S7", "quotation", "2026-11-03", [{ item: ia, quantity: worth(ia, 80_000) }]);
  const o1 = order(c1, "2026-11-06", [{ item: ia.item, quantity: c1.items[0].quantity }]);
  suppliers.push({ id: "S9", name: "Sample Pharma Traders 9", sample: true });
  const c2 = contract("P6", "S9", "quotation", "2026-11-04", [{ item: ib, quantity: worth(ib, 70_000) }]);
  const o2 = order(c2, "2026-11-07", [{ item: ib.item, quantity: c2.items[0].quantity }]);
  for (const d of deliveries) {
    const net = round2(d.lines.reduce((t, l) => t + l.quantity * l.unitPrice, 0));
    d.stated = { net, vat: 0, total: d.orderId === o1.id ? round2(net * 1.08) : net };
  }
  plant("invoice_arithmetic", "P2", o1.id);
  plant("supplier_without_pan", "P6", o2.id);
  suppliers.forEach((s, i) => { if (s.id !== "S9") s.pan = String(600000000 + (i + 1) * 7654321).slice(0, 9); });
}

const out: Records = {
  about: "SAMPLE data for the AushadhiLens demo, shaped like real purchase records (see lib/records.ts). Hospital contract items, units and quantities are from the PoAHS Medicine Package I tender (NCB-10, FY 2083/84); reference prices from the HIB 2081 list. All facilities, suppliers, prices, dates, orders, deliveries, payments and stock are made up. Made by scripts/make_sample_monitor.ts.",
  asOf: AS_OF, fiscalYear: "2083/84", fyStart: "2026-07-17",
  facilities, suppliers,
  plans: [...planItems].map(([facilityId, m]) => ({ facilityId, items: [...m].map(([item, quantity]) => ({ item, quantity: Math.round(quantity * 1.1) })) })),
  contracts, orders, deliveries, inspections, storeEntries, payments, stock, stockouts, planted,
};
writeFileSync("scripts/fixtures/sample-monitor.json", JSON.stringify(out, null, 1) + "\n");
console.log(`${facilities.length} facilities, ${contracts.length} contracts, ${orders.length} orders, ${deliveries.length} deliveries, ${payments.length} payments, ${stockouts.length} stock-outs, ${planted.length} planted cases from ${POOL.length} matched tender items`);
