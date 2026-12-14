// The checks every route makes before doing any work. There is no login in the hackathon scope (B-30), so a route is
// protected by: same site only, a per-IP rate limit, and a size cap on what it reads.
const seen = new Map<string, number[]>();

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** null when the request may go ahead, otherwise the response to send. bucket: one limit per kind of action. */
export function guard(req: Request, bucket: string, limit: { count: number; windowMs: number }): Response | null {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return fail(403, "Requests must come from this site.");
  // Cloud Run appends the caller's real address last; anything before it is whatever the caller sent (B-20).
  // The limit is per server instance: a brake, not a wall, so the deploy also caps instances.
  const key = `${bucket}:${req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "local"}`;
  const now = Date.now();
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

// The type comes from the file's first bytes, never from the name or the header the browser sent.
export function sniff(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.subarray(4, 8).toString("latin1") === "ftyp" && /^(heic|heix|heif|mif1)$/.test(b.subarray(8, 12).toString("latin1")))
    return "image/heic";
  return null;
}
