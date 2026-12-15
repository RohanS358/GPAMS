// B-25: what each facility paid per unit for each medicine, next to the HIB 2081 rate. Prices only: no flags, no suppliers.
import { RECORDS, type Records } from "@/lib/records";
import { HIB_BY_CODE } from "@/lib/hib";

export type Paid = { item: string; unit: string; facility: string; paid: number; hib: number | null; pct: number | null; peer: number | null };

export function whatWePaid(r: Records = RECORDS): Paid[] {
  const name = new Map(r.facilities.map((f) => [f.id, f.name]));
  const median = (xs: number[]) => { xs.sort((a, b) => a - b); const m = xs.length >> 1; return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2; };
  return r.contracts.flatMap((c) => c.items.map((i) => {
    const others = r.contracts.filter((x) => x.facilityId !== c.facilityId).flatMap((x) => x.items.filter((y) => y.hibCode && y.hibCode === i.hibCode).map((y) => y.unitPrice));
    const hib = (i.hibCode && HIB_BY_CODE.get(i.hibCode)?.rate) || null;
    return { item: i.item, unit: i.unit, facility: name.get(c.facilityId) ?? c.facilityId, paid: i.unitPrice, hib, pct: hib ? Math.round((100 * (i.unitPrice - hib)) / hib) : null, peer: others.length ? Math.round(median(others) * 100) / 100 : null };
  })).sort((a, b) => a.item.localeCompare(b.item) || a.facility.localeCompare(b.facility));
}
