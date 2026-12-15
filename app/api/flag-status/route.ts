import { fail, guard, readCapped } from "@/lib/guard";
import { checkRecords } from "@/lib/monitor-rules";
import { statusKey, type Status } from "@/lib/risk";
import { canSee, requireRole } from "@/lib/session";
import { getRecords } from "@/lib/records-store";
import { audit } from "@/lib/audit";
import { listFlagStatus, setFlagStatus } from "@/lib/store";

// B-40: the facility answers a flag; the monitor marks it. Body: { key, status, note? }.
// Officer and pharmacy head: status "answered" with a note, on their own facility's flags, until the monitor marks it.
// Monitor: "valid", "explained", "wrong", or null to clear.
export async function POST(req: Request) {
  const blocked = guard(req, "flag-status", { count: 120, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["procurement_officer", "pharmacy_head", "ministry_monitor"]);
  if (s instanceof Response) return s;
  const body = await readCapped(req, 4096);
  let b: { key?: unknown; status?: unknown; note?: unknown } = {};
  try {
    if (body && body !== "too-big") b = JSON.parse(body.toString("utf8"));
  } catch {}
  const flag = typeof b.key === "string" ? checkRecords(await getRecords()).find((f) => f.kind === "flag" && statusKey(f) === b.key) : undefined;
  if (!flag || !canSee(s, flag.facilityId)) return fail(404, "That flag is not on your desk.");
  const monitor = s.role === "ministry_monitor";
  const allowed: (Status | null)[] = monitor ? ["valid", "explained", "wrong", null] : ["answered"];
  if (!allowed.includes(b.status as Status | null)) return fail(403, "Your role can't set that.");
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 1000) : "";
  if (!monitor && !note) return fail(400, "Write the answer first.");
  try {
    const now = (await listFlagStatus())[b.key as string];
    if (!monitor && now && now.status !== "answered") return fail(409, "The monitor has already marked this flag.");
    // Clearing the monitor's mark keeps the facility's answer.
    const next = !monitor ? { status: "answered" as Status, note, by: s.role }
      : b.status !== null ? { status: b.status as Status, by: s.role }
      : now?.note ? { status: "answered" as Status, by: now.by } : null;
    await setFlagStatus(b.key as string, next);
    await audit(s, "flag.status", `${b.key} → ${next?.status ?? "cleared"}`);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("save flag status failed", e);
    return fail(502, "Saving failed. Try again.");
  }
}
