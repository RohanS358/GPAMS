import { audit } from "@/lib/audit";
import { validContact } from "@/lib/alerts";
import { sendDigest, setDigestContacts } from "@/lib/digest";
import { fail, guard, readCapped } from "@/lib/guard";
import { requireRole } from "@/lib/session";

export async function POST(req: Request) {
  const blocked = guard(req, "digest", { count: 20, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const raw = await readCapped(req, 2048);
  let b: { action?: string; contacts?: string } = {};
  try { if (raw && raw !== "too-big") b = JSON.parse(raw.toString("utf8")); } catch {}
  if (b.action === "now") { await audit(s, "digest.send"); return Response.json({ ok: true, ...(await sendDigest()) }); }
  const list = String(b.contacts ?? "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
  if (list.length > 50 || list.some((c) => !validContact(c))) return fail(400, "Each recipient must be a phone number or an email, at most 50.");
  await setDigestContacts(list);
  await audit(s, "digest.recipients", `${list.length}`);
  return Response.json({ ok: true });
}
