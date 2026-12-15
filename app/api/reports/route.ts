import { audit } from "@/lib/audit";
import { fail, guard, readCapped } from "@/lib/guard";
import { REPORT_STATUS, REPORT_TYPES, saveReport, setReportStatus, type ReportStatus, type ReportType } from "@/lib/reports";
import { requireRole } from "@/lib/session";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Anyone: file a report, no sign-in, nothing identifying kept. Body: { type, place, district, medicine, amount?, text, photo?, website }. */
export async function POST(req: Request) {
  const blocked = guard(req, "reports", { count: 5, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const raw = await readCapped(req, 800 * 1024);
  if (raw === "too-big" || !raw) return fail(413, "The photo is too large. Try a smaller one.");
  let b: Record<string, unknown> = {};
  try { b = JSON.parse(raw.toString("utf8")); } catch { return fail(400, "Could not read the report."); }
  if (b.website) return Response.json({ ok: true, id: "ok" }); // hidden field: only bots fill it
  const type = b.type as ReportType;
  if (!REPORT_TYPES.includes(type)) return fail(400, "Choose what happened.");
  const description = text(b.text, 1000);
  if (description.length < 10) return fail(400, "Please describe what happened in a sentence or two.");
  const photo = typeof b.photo === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.photo) && b.photo.length < 600_000 ? b.photo : undefined;
  const amount = Number(b.amount);
  const id = await saveReport({ type, place: text(b.place, 120), district: text(b.district, 60), medicine: text(b.medicine, 120), amount: Number.isFinite(amount) && amount > 0 && amount < 1e8 ? amount : undefined, text: description }, photo)
    .catch((e) => { console.error("report failed", e); return null; });
  return id ? Response.json({ ok: true, id }) : fail(503, "Could not save the report. Try again.");
}

/** Ministry monitor: move a report along. Body: { id, status }. */
export async function PATCH(req: Request) {
  const blocked = guard(req, "reports-triage", { count: 120, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const raw = await readCapped(req, 512);
  let b: { id?: unknown; status?: unknown } = {};
  try { if (raw && raw !== "too-big") b = JSON.parse(raw.toString("utf8")); } catch {}
  if (typeof b.id !== "string" || !REPORT_STATUS.includes(b.status as ReportStatus)) return fail(400, "Bad request.");
  if (!(await setReportStatus(b.id, b.status as ReportStatus))) return fail(404, "Report not found.");
  await audit(s, "report.status", `${b.id} → ${b.status}`);
  return Response.json({ ok: true });
}
