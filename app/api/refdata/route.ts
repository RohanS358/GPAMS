import { audit } from "@/lib/audit";
import { fail, guard, readCapped } from "@/lib/guard";
import { fetchRef, getRef, getSources, parseRef, REF_KINDS, resetRef, saveRef, safeUrl, setSources, type RefKind } from "@/lib/refdata";
import { requireRole } from "@/lib/session";

// Ministry monitor: replace a reference list by upload or from its address, or set the address. Body: { action, kind, text?, url? }.
export async function POST(req: Request) {
  const blocked = guard(req, "refdata", { count: 30, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const raw = await readCapped(req, 5 * 1024 * 1024);
  let b: { action?: string; kind?: string; text?: string; url?: string } = {};
  try { if (raw && raw !== "too-big") b = JSON.parse(raw.toString("utf8")); else if (raw === "too-big") return fail(413, "The file is over 5 MB."); } catch { return fail(400, "Could not read the request."); }
  if (!REF_KINDS.includes(b.kind as RefKind)) return fail(400, "Unknown list.");
  const kind = b.kind as RefKind;
  try {
    if (b.action === "upload" && typeof b.text === "string") { const rows = parseRef(kind, b.text); await saveRef(kind, rows); await audit(s, "ref.upload", `${kind}: ${rows.length}`); return Response.json({ ok: true, count: rows.length }); }
    if (b.action === "reset") { await resetRef(kind); await audit(s, "ref.reset", kind); return Response.json({ ok: true }); }
    if (b.action === "source") {
      if (b.url && !safeUrl(b.url)) return fail(400, "Use a public https address.");
      await setSources({ [kind]: b.url || "" }); await audit(s, "ref.source", `${kind} ${b.url ?? ""}`); return Response.json({ ok: true });
    }
    if (b.action === "fetch") { const n = await fetchRef(kind); await audit(s, "ref.fetch", `${kind}: ${n}`); return Response.json({ ok: true, count: n }); }
  } catch (e) {
    return fail(400, e instanceof Error ? e.message : "Could not read the list.");
  }
  return fail(400, "Unknown action.");
}

export async function GET(req: Request) {
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  void req;
  const r = await getRef();
  return Response.json({ custom: r.custom, counts: { hib: r.hib?.length ?? null, registered: r.brands.length, recalls: r.recalls.length, free: r.free.length || null }, sources: await getSources() });
}
