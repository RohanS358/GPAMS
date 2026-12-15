import { fail, guard, readCapped } from "@/lib/guard";
import { requireRole } from "@/lib/session";
import { audit } from "@/lib/audit";
import { billExists, flagKey, MARKS, setMark, type Mark } from "@/lib/store";
import type { RuleId } from "@/lib/rules";

const RULES: RuleId[] = ["price_above_reference", "price_below_estimate", "short_shelf_life", "missing_batch_or_expiry",
  "split_purchase", "not_registered", "recalled_batch"];

// B-18: mark a flag valid, explained or wrong (or clear the mark with null). Body: { billId, line, rule, mark }.
export async function POST(req: Request) {
  const blocked = guard(req, "reviews", { count: 120, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["procurement_officer", "pharmacy_head", "ministry_monitor"]);
  if (s instanceof Response) return s;
  const body = await readCapped(req, 2048);
  if (body === "too-big" || !body) return fail(400, "Nothing to save.");
  let b: { billId?: unknown; line?: unknown; rule?: unknown; mark?: unknown };
  try {
    b = JSON.parse(body.toString("utf8"));
  } catch {
    return fail(400, "Nothing to save.");
  }
  const ok = typeof b.billId === "string" && /^[A-Za-z0-9]{1,40}$/.test(b.billId) && Number.isInteger(b.line) &&
    (b.line as number) >= 0 && (b.line as number) < 100 && RULES.includes(b.rule as RuleId) && (b.mark === null || MARKS.includes(b.mark as Mark));
  if (!ok) return fail(400, "That mark is not one of valid, explained or wrong.");
  try {
    if (!(await billExists(b.billId as string))) return fail(404, "That bill is not on the dashboard.");
    await setMark(flagKey(b.billId as string, b.line as number, b.rule as string), b.mark as Mark | null);
    await audit(s, "review.mark", `${b.rule} line ${(b.line as number) + 1} → ${b.mark ?? "cleared"}`);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("save mark failed", e);
    return fail(502, "Saving the mark failed. Try again.");
  }
}
