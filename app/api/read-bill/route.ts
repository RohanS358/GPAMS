import { readBill } from "@/lib/read-bill";

const MAX_BYTES = 10 * 1024 * 1024;
const LIMIT = { count: 10, windowMs: 10 * 60 * 1000 }; // per IP; each call costs Gemini credits
const seen = new Map<string, number[]>();

// The type comes from the file's first bytes, never from the name or the header the browser sent.
function sniff(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.subarray(4, 8).toString("latin1") === "ftyp" && /^(heic|heix|heif|mif1)$/.test(b.subarray(8, 12).toString("latin1")))
    return "image/heic";
  return null;
}

function limited(ip: string) {
  const now = Date.now();
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < LIMIT.windowMs);
  if (recent.length >= LIMIT.count) return true;
  seen.set(ip, [...recent, now]);
  return false;
}

/** Read the body but stop at MAX_BYTES, whatever Content-Length claims. */
async function readCapped(body: ReadableStream<Uint8Array> | null) {
  if (!body) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = body.getReader();
  for (let r = await reader.read(); !r.done; r = await reader.read()) {
    size += r.value.length;
    if (size > MAX_BYTES) return reader.cancel(), "too-big" as const;
    chunks.push(r.value);
  }
  return Buffer.concat(chunks);
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

// No login in the hackathon scope (B-30), so the guards are size, type, rate and same-origin.
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return fail(403, "Uploads must come from this site.");
  // Cloud Run appends the caller's real address last; anything before it is whatever the caller sent.
  const ip = req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "local";
  if (limited(ip)) return fail(429, "Too many bills in a short time. Try again in a few minutes.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return fail(413, "The file is over 10 MB.");

  const data = await readCapped(req.body);
  if (data === "too-big") return fail(413, "The file is over 10 MB.");
  if (!data?.length) return fail(400, "No file was sent.");
  const type = sniff(data);
  if (!type) return fail(415, "Upload a photo (JPEG, PNG, WebP, HEIC) or a PDF.");

  try {
    return Response.json(await readBill(data, type));
  } catch (e) {
    console.error("read-bill failed", e);
    return fail(502, "We couldn't read this bill. Try a sharper photo, or try again in a minute.");
  }
}
