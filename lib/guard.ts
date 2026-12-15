// The checks every route makes before doing any work. There is no login in the hackathon scope (B-30), so a route is
// protected by: same site only, a per-IP rate limit, and a size cap on what it reads.
const seen = new Map<string, number[]>();
let swept = 0;

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** null when the request may go ahead, otherwise the response to send. bucket: one limit per kind of action. */
export function guard(req: Request, bucket: string, limit: { count: number; windowMs: number }): Response | null {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return fail(403, "Requests must come from this site.");
  // Cloud Run appends the caller's real address last; anything before it is whatever the caller sent (B-20).
  // The limit is per server instance: a brake, not a wall, so the deploy also caps instances.
  const key = `${bucket}:${req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "local"}`;
  const now = Date.now();
  if (now - swept > 300_000) { swept = now; for (const [k, v] of seen) if (!v.length || now - v[v.length - 1] > 3_600_000) seen.delete(k); } // no slow leak of old addresses
  const recent = (seen.get(key) ?? []).filter((t) => now - t < limit.windowMs);
  if (recent.length >= limit.count) return fail(429, "Too many requests in a short time. Try again in a few minutes.");
  seen.set(key, [...recent, now]);
  return null;
}

/** Read the body but stop at max bytes, whatever Content-Length claims. */
export async function readCapped(req: Request, max: number): Promise<Buffer | "too-big" | null> {
  if (Number(req.headers.get("content-length") ?? 0) > max) return "too-big";
  if (!req.body) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body.getReader();
  for (let r = await reader.read(); !r.done; r = await reader.read()) {
    size += r.value.length;
    if (size > max) return reader.cancel(), "too-big";
    chunks.push(r.value);
  }
  return Buffer.concat(chunks);
}
