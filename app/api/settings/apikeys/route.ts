import { audit } from "@/lib/audit";
import { createKey, revokeKey } from "@/lib/apikeys";
import { fail, guard, readCapped } from "@/lib/guard";
import { requireRole } from "@/lib/session";

export async function POST(req: Request) {
  const blocked = guard(req, "apikeys", { count: 20, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const raw = await readCapped(req, 512);
  let b: { action?: string; name?: string; id?: string } = {};
  try { if (raw && raw !== "too-big") b = JSON.parse(raw.toString("utf8")); } catch {}
  if (b.action === "create") { const key = await createKey(b.name?.trim() || "API key"); await audit(s, "apikey.create", b.name ?? ""); return Response.json({ ok: true, key }); }
  if (b.action === "revoke" && typeof b.id === "string") { await revokeKey(b.id); await audit(s, "apikey.revoke", b.id); return Response.json({ ok: true }); }
  return fail(400, "Unknown action.");
}
