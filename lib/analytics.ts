// Views over the joined purchase records for the monitor: supplier scorecards, price trends, repeat direct buying,
// regions, data quality and peer benchmark. Pure functions of Records (+ flags), so scripts/check_analytics.ts can run them.
import { HIB_BY_CODE } from "@/lib/hib";
import { index, type MonitorFlag } from "@/lib/monitor-rules";
import { whatWePaid } from "@/lib/paid";
import type { Records } from "@/lib/records";
import { fiscalYear, SETTINGS } from "@/lib/rules";

const DAY = 864e5;
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const sum = (xs: number[]) => xs.reduce((t, x) => t + x, 0);
const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : null);
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };

export function supplierScores(r: Records, flags: MonitorFlag[]) {
  const ix = index(r);
  return r.suppliers.map((s) => {
    const cons = r.contracts.filter((c) => c.supplierId === s.id);
    const orders = r.orders.filter((o) => ix.contract.get(o.contractId)?.supplierId === s.id);
    const late = orders.filter((o) => {
      const d = ix.deliveryOf.get(o.id), allowed = ix.contract.get(o.contractId)?.deliveryDays;
      return d && allowed != null && days(o.date, d.date) > allowed;
    }).length;
    const delivered = orders.filter((o) => ix.deliveryOf.get(o.id)).length;
    const gaps = cons.flatMap((c) => c.items.map((i) => { const h = i.hibCode ? HIB_BY_CODE.get(i.hibCode)?.rate : undefined; return h ? (100 * (i.unitPrice - h)) / h : null; }).filter((x): x is number => x !== null));
    const mine = flags.filter((f) => f.kind === "flag" && ix.contract.get(ix.order.get(f.ref)?.contractId ?? "")?.supplierId === s.id);
    return {
      id: s.id, name: s.name, contracts: cons.length, value: Math.round(sum(cons.flatMap((c) => c.items.map((i) => i.quantity * i.unitPrice)))),
      orders: orders.length, late, delivered, avgGapPct: mean(gaps) === null ? null : Math.round(mean(gaps)!),
      flags: mine.length, moneyAtRisk: Math.round(sum(mine.map((f) => f.moneyAtRisk))), hasPan: !!s.pan,
    };
  }).sort((a, b) => b.moneyAtRisk - a.moneyAtRisk || b.value - a.value);
}

/** Same supplier, same item: later contracts priced much above earlier ones, or one price to one facility and another to a second. */
export function priceTrends(r: Records, jump = 0.2, spread = 0.25) {
  const name = new Map(r.suppliers.map((s) => [s.id, s.name]));
  const fac = new Map(r.facilities.map((f) => [f.id, f.name]));
  const by = new Map<string, { supplier: string; item: string; signed: string; price: number; facility: string }[]>();
  for (const c of r.contracts) for (const i of c.items) {
    const k = `${c.supplierId}|${i.hibCode ?? i.item}`;
    (by.get(k) ?? by.set(k, []).get(k)!).push({ supplier: name.get(c.supplierId) ?? c.supplierId, item: i.item, signed: c.signed, price: i.unitPrice, facility: fac.get(c.facilityId) ?? c.facilityId });
  }
  const rising: { supplier: string; item: string; from: number; to: number; pct: number }[] = [], uneven: { supplier: string; item: string; low: number; high: number; pct: number; facilities: number }[] = [];
  for (const rows of by.values()) {
    const s = [...rows].sort((a, b) => a.signed.localeCompare(b.signed));
    const first = s[0], last = s[s.length - 1];
    if (s.length > 1 && last.price > first.price * (1 + jump) && last.signed > first.signed) rising.push({ supplier: first.supplier, item: first.item, from: first.price, to: last.price, pct: Math.round((100 * (last.price - first.price)) / first.price) });
    const lo = Math.min(...rows.map((x) => x.price)), hi = Math.max(...rows.map((x) => x.price)), fs = new Set(rows.map((x) => x.facility)).size;
    if (fs > 1 && hi > lo * (1 + spread)) uneven.push({ supplier: rows[0].supplier, item: rows[0].item, low: lo, high: hi, pct: Math.round((100 * (hi - lo)) / lo), facilities: fs });
  }
  return { rising: rising.sort((a, b) => b.pct - a.pct).slice(0, 30), uneven: uneven.sort((a, b) => b.pct - a.pct).slice(0, 30) };
}

/** One facility buying the same item from the same supplier by direct purchase or quotation, in more than one fiscal year,
 *  and the years together pass the quotation limit: a sign that a tender was avoided by cutting the buy into years. */
export function repeatDirect(r: Records) {
  const out: { facility: string; supplier: string; item: string; years: string[]; total: number }[] = [];
  const fac = new Map(r.facilities.map((f) => [f.id, f.name])), sup = new Map(r.suppliers.map((s) => [s.id, s.name]));
  const by = new Map<string, { y: string; v: number; item: string; f: string; s: string }[]>();
  for (const c of r.contracts) {
    if (c.method !== "direct" && c.method !== "quotation") continue;
    for (const i of c.items) (by.get(`${c.facilityId}|${c.supplierId}|${i.item}`) ?? by.set(`${c.facilityId}|${c.supplierId}|${i.item}`, []).get(`${c.facilityId}|${c.supplierId}|${i.item}`)!).push({ y: fiscalYear(c.signed) as unknown as string, v: i.quantity * i.unitPrice, item: i.item, f: c.facilityId, s: c.supplierId });
  }
  for (const rows of by.values()) {
    const years = [...new Set(rows.map((x) => String(x.y)))];
    const total = sum(rows.map((x) => x.v));
    if (years.length > 1 && total > SETTINGS.quotationLimit) out.push({ facility: fac.get(rows[0].f) ?? rows[0].f, supplier: sup.get(rows[0].s) ?? rows[0].s, item: rows[0].item, years: years.sort(), total: Math.round(total) });
  }
  return out.sort((a, b) => b.total - a.total).slice(0, 30);
}

export function regions(r: Records, flags: MonitorFlag[], isOpen: (f: MonitorFlag) => boolean) {
  const g = new Map<string, { district: string; province: string; facilities: number; open: number; money: number; score: number }>();
  for (const f of r.facilities) {
    const district = f.district || "Not given", province = f.province || "Not given", k = `${province}|${district}`;
    const x = g.get(k) ?? { district, province, facilities: 0, open: 0, money: 0, score: 0 };
    x.facilities++;
    for (const fl of flags) if (fl.facilityId === f.id && fl.kind === "flag" && isOpen(fl)) { x.open++; x.money += fl.moneyAtRisk; x.score += fl.score; }
    g.set(k, x);
  }
  return [...g.values()].sort((a, b) => b.score - a.score);
}

/** How complete each facility's records are: the checks a monitor would want to be able to make. */
export function quality(r: Records) {
  const ix = index(r);
  return r.facilities.map((f) => {
    const dels = r.deliveries.filter((d) => ix.contract.get(ix.order.get(d.orderId)?.contractId ?? "")?.facilityId === f.id);
    const supOf = (d: (typeof dels)[number]) => r.suppliers.find((s) => s.id === ix.contract.get(ix.order.get(d.orderId)?.contractId ?? "")?.supplierId);
    const lines = dels.flatMap((d) => d.lines);
    const checks = [
      { name: "Batch, manufacture and expiry on every delivered line", ok: lines.filter((l) => l.batch && l.mfg && l.expiry).length, total: lines.length },
      { name: "Supplier PAN on the invoice", ok: dels.filter((d) => supOf(d)?.pan).length, total: dels.length },
      { name: "Invoice totals stated", ok: dels.filter((d) => d.stated).length, total: dels.length },
      { name: "Inspection report for each delivery", ok: dels.filter((d) => ix.inspectionOf.get(d.id)).length, total: dels.length },
      { name: "Store entry report for each delivery", ok: dels.filter((d) => ix.storeOf.get(d.id)).length, total: dels.length },
      { name: "Stock levels updated within 30 days", ok: r.stock.filter((s) => s.facilityId === f.id && days(s.asOf, r.asOf) <= 30).length, total: r.stock.filter((s) => s.facilityId === f.id).length },
    ].filter((c) => c.total > 0);
    const score = checks.length ? Math.round((100 * sum(checks.map((c) => c.ok / c.total))) / checks.length) : null;
    return { id: f.id, name: f.name, score, checks };
  }).sort((a, b) => (a.score ?? 101) - (b.score ?? 101));
}

/** Each facility's average price against what other facilities pay for the same medicine (100 = the same). */
export function benchmark(r: Records) {
  const by = new Map<string, number[]>();
  for (const p of whatWePaid(r)) if (p.peer) (by.get(p.facility) ?? by.set(p.facility, []).get(p.facility)!).push((100 * p.paid) / p.peer);
  return [...by].map(([facility, xs]) => ({ facility, index: Math.round(mean(xs)!), items: xs.length, median: Math.round(median(xs)!) })).sort((a, b) => b.index - a.index);
}
