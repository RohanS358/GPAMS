import { fail, guard, readCapped } from "@/lib/guard";
import { requireRole } from "@/lib/session";
import { readBill } from "@/lib/read-bill";

const MAX_BYTES = 10 * 1024 * 1024;
const LIMIT = { count: 10, windowMs: 10 * 60 * 1000 }; // per IP; each call costs Gemini credits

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

// Signed-in roles only; also size, type, rate and same-origin (each call costs Gemini credits).
export async function POST(req: Request) {
  const blocked = guard(req, "read-bill", LIMIT);
  if (blocked) return blocked;
  const s = await requireRole(["procurement_officer", "pharmacy_head", "ministry_monitor"]);
  if (s instanceof Response) return s;
  const data = await readCapped(req, MAX_BYTES);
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
