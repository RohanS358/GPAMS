import { fail, guard, readCapped } from "@/lib/guard";
import { subscribe, unsubscribe, validContact } from "@/lib/alerts";

/** Anyone: sign up for recall alerts. Body: { contact, terms: "a, b", consent }. */
export async function POST(req: Request) {
  const blocked = guard(req, "alerts", { count: 5, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const raw = await readCapped(req, 2048);
  let b: { contact?: unknown; terms?: unknown; consent?: unknown; website?: unknown; off?: unknown } = {};
  try { if (raw && raw !== "too-big") b = JSON.parse(raw.toString("utf8")); } catch {}
  if (typeof b.off === "string") {
    const [id, token] = b.off.split(".");
    return (await unsubscribe(id ?? "", token ?? "").catch(() => false)) ? Response.json({ ok: true }) : fail(400, "That stop link is not valid.");
  }
  if (b.website) return Response.json({ ok: true });
  if (typeof b.contact !== "string" || !validContact(b.contact)) return fail(400, "Enter a phone number or an email address.");
  const terms = String(b.terms ?? "").split(/[,\n]/).map((t) => t.trim().slice(0, 60)).filter((t) => t.length >= 3);
  if (!terms.length) return fail(400, "Enter at least one medicine name (3 letters or more).");
  if (b.consent !== true) return fail(400, "Please tick the box to agree.");
  await subscribe(b.contact, terms).catch((e) => { console.error("subscribe failed", e); throw e; });
  return Response.json({ ok: true });
}
