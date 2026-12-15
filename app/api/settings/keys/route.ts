import { fail, guard, readCapped } from "@/lib/guard";
import { ping } from "@/lib/gemini";
import { audit } from "@/lib/audit";
import { addKey, keyById, primeKey, removeKey } from "@/lib/keys";
import { requireRole } from "@/lib/session";

// Gemini keys, managed from Dashboard → Settings. Monitor only. Body: { action: "add" | "remove" | "prime" | "test", ... }.
export async function POST(req: Request) {
  const blocked = guard(req, "keys", { count: 30, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const body = await readCapped(req, 1024);
  let b: { action?: unknown; key?: unknown; label?: unknown; id?: unknown } = {};
  try { if (body && body !== "too-big") b = JSON.parse(body.toString("utf8")); } catch {}
  try {
    if (b.action === "add") {
      const key = typeof b.key === "string" ? b.key.trim() : "";
      if (key.length < 20 || /\s/.test(key)) return fail(400, "That does not look like a Gemini API key.");
      const bad = await ping(key);
      if (bad) return fail(400, "Google rejected this key. Check it and try again.");
      await addKey(key, typeof b.label === "string" ? b.label : "");
    } else if (b.action === "remove" && typeof b.id === "string") await removeKey(b.id);
    else if (b.action === "prime" && typeof b.id === "string") await primeKey(b.id);
    else if (b.action === "test" && typeof b.id === "string") {
      const k = await keyById(b.id);
      if (!k) return fail(404, "Key not found. Add it again.");
      const bad = await ping(k);
      return Response.json({ ok: !bad, error: bad });
    } else return fail(400, "Unknown action.");
  } catch (e) {
    console.error("keys failed", e);
    return fail(503, "Could not save. Try again.");
  }
  await audit(s, `gemini.key.${b.action}`, typeof b.label === "string" ? b.label : "");
  return Response.json({ ok: true });
}
