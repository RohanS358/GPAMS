import { fail, guard, readCapped } from "@/lib/guard";
import { getSession } from "@/lib/session";
import { once } from "@/lib/limit";
import { applyRef } from "@/lib/refdata";
import { readBill } from "@/lib/read-bill";

const MAX_BYTES = 10 * 1024 * 1024;
// Per IP; each call costs Gemini credits. Anyone may check a bill (citizens too), staff get a higher limit.
const LIMIT = (staff: boolean) => ({ count: staff ? 20 : 5, windowMs: 10 * 60 * 1000 });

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

// Guards: size, type, rate and same-origin.
export async function POST(req: Request) {
  const blocked = guard(req, "read-bill", LIMIT(!!(await getSession())));
  if (blocked) return blocked;
  const data = await readCapped(req, MAX_BYTES);
  if (data === "too-big") return fail(413, "The file is over 10 MB.");
  if (!data?.length) return fail(400, "No file was sent.");
  const type = sniff(data);
  if (!type) return fail(415, "Upload a photo (JPEG, PNG, WebP, HEIC) or a PDF.");

  try {
    await applyRef();
    return Response.json(await once(data, () => readBill(data, type)));
  } catch (e) {
    if ((e as { busy?: boolean }).busy) return fail(503, "Many bills are being read right now. Try again in a minute.");
    console.error("read-bill failed", e);
    return fail(502, "We couldn't read this bill. Try a sharper photo, or try again in a minute.");
  }
}
