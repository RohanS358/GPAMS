import { fail, guard, readCapped, sniff } from "@/lib/guard";
import { readBill } from "@/lib/read-bill";

const MAX_BYTES = 10 * 1024 * 1024;
const LIMIT = { count: 10, windowMs: 10 * 60 * 1000 }; // per IP; each call costs Gemini credits

// No login in the hackathon scope (B-30), so the guards are size, type, rate and same-origin.
export async function POST(req: Request) {
  const blocked = guard(req, "read-bill", LIMIT);
  if (blocked) return blocked;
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
