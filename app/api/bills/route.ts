import { cleanBill } from "@/lib/clean-bill";
import { fail, guard, readCapped } from "@/lib/guard";
import { getSession } from "@/lib/session";
import { applyRef } from "@/lib/refdata";
import { saveBill } from "@/lib/store";

// B-18: save a reviewed bill for the dashboard. Body: the bill as the results screen holds it.
// B-44: signed in as an officer or pharmacy head, the bill also joins that facility (taken from the session, never the body).
export async function POST(req: Request) {
  const blocked = guard(req, "bills", { count: 20, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  // Only signed-in staff save to the shared dashboard. A citizen keeps bills in "My bills", on their own phone.
  const s = await getSession();
  if (!s) return fail(401, "Sign in to save to the dashboard.");
  const body = await readCapped(req, 256 * 1024);
  if (body === "too-big") return fail(413, "That bill is too large to save.");
  let bill;
  try {
    await applyRef();
    bill = cleanBill(JSON.parse(body?.toString("utf8") ?? ""));
  } catch {
    bill = null;
  }
  if (!bill) return fail(400, "That bill could not be saved: some values are not in the expected form.");
  try {
    const facilityId = s?.facilityId ?? undefined;
    return Response.json({ id: await saveBill(bill, facilityId), facilityId: facilityId ?? null });
  } catch (e) {
    console.error("save bill failed", e);
    return fail(502, "Saving failed. Try again in a minute.");
  }
}
