import { gate, json } from "@/lib/api-v1";
import { checkRecords } from "@/lib/monitor-rules";
import { getRecords, isSample } from "@/lib/records-store";
import { applyRef } from "@/lib/refdata";
import { checkBills } from "@/lib/rules";
import { listBills } from "@/lib/store";

/** Read-only totals by flag type and district. No facility, supplier or person is named. */
export async function GET(req: Request) {
  const g = await gate(req);
  if (g instanceof Response) return g;
  await applyRef();
  const [r, bills] = await Promise.all([getRecords(), listBills()]);
  const rf = checkRecords(r).filter((f) => f.kind === "flag");
  const district = new Map(r.facilities.map((f) => [f.id, f.district || "unknown"]));
  const byRule: Record<string, { count: number; moneyAtRisk: number }> = {}, byDistrict: Record<string, number> = {};
  for (const f of rf) { const x = (byRule[f.rule] ??= { count: 0, moneyAtRisk: 0 }); x.count++; x.moneyAtRisk += Math.round(f.moneyAtRisk); const d = district.get(f.facilityId)!; byDistrict[d] = (byDistrict[d] ?? 0) + 1; }
  return json({ asOf: r.asOf, sampleData: isSample(r), purchaseRecordFlags: { total: rf.length, byRule, byDistrict }, billsChecked: bills.length, billLineFlags: checkBills(bills.map((b) => b.bill)).length });
}
