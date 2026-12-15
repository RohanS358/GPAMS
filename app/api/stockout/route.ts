import { fail, guard, readCapped } from "@/lib/guard";
import { getRecords } from "@/lib/records-store";
import { canSee, requireRole } from "@/lib/session";
import { itemsOf, triage } from "@/lib/stockout";
import { logStockout } from "@/lib/store";

// B-39: check an "out of stock" claim against the records. Body: { facilityId?, item }. The pharmacy head checks their
// own facility; the ministry monitor names one. The check is logged; if logging fails the answer still comes back.
export async function POST(req: Request) {
  const blocked = guard(req, "stockout", { count: 60, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["pharmacy_head", "ministry_monitor"]);
  if (s instanceof Response) return s;
  const body = await readCapped(req, 1024);
  let b: { facilityId?: unknown; item?: unknown } = {};
  try {
    if (body && body !== "too-big") b = JSON.parse(body.toString("utf8"));
  } catch {}
  const facilityId = s.facilityId ?? b.facilityId;
  const R = await getRecords();
  if (typeof facilityId !== "string" || !R.facilities.some((f) => f.id === facilityId) || !canSee(s, facilityId))
    return fail(400, "Pick one of your facilities.");
  if (typeof b.item !== "string" || !itemsOf(facilityId, R).includes(b.item)) return fail(400, "Pick an item from the list.");
  const t = triage(facilityId, b.item, R.asOf, R)!;
  let logged = true;
  try {
    await logStockout({ facilityId, item: b.item, answer: t.answer, role: s.role });
  } catch (e) {
    console.error("log stock-out failed", e);
    logged = false;
  }
  return Response.json({ ...t, logged });
}
