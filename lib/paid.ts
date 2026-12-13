// B-25: what each facility paid per unit for each medicine, next to the HIB 2081 rate. Prices only: no flags, no suppliers.
import { RECORDS } from "@/lib/records";
import { HIB_BY_CODE } from "@/lib/hib";

export type Paid = { item: string; unit: string; facility: string; paid: number; hib: number | null; pct: number | null };

export function whatWePaid(): Paid[] {
  const name = new Map(RECORDS.facilities.map((f) => [f.id, f.name]));
  return RECORDS.contracts.flatMap((c) => c.items.map((i) => {
    const hib = (i.hibCode && HIB_BY_CODE.get(i.hibCode)?.rate) || null;
    return { item: i.item, unit: i.unit, facility: name.get(c.facilityId) ?? c.facilityId, paid: i.unitPrice, hib, pct: hib ? Math.round((100 * (i.unitPrice - hib)) / hib) : null };
  })).sort((a, b) => a.item.localeCompare(b.item) || a.facility.localeCompare(b.facility));
}
