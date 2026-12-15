import { fail, guard } from "@/lib/guard";
import { getPhoto } from "@/lib/reports";
import { requireRole } from "@/lib/session";

export async function GET(req: Request) {
  const blocked = guard(req, "report-photo", { count: 120, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const p = /^[A-Za-z0-9]{6,40}$/.test(id) ? await getPhoto(id) : null;
  if (!p) return fail(404, "No photo.");
  return new Response(Buffer.from(p.split(",")[1], "base64"), { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=3600" } });
}
