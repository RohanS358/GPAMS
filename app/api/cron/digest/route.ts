import { fail } from "@/lib/guard";
import { sendDigest } from "@/lib/digest";

// Vercel Cron, weekly (vercel.json). Needs `Authorization: Bearer $CRON_SECRET`.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return fail(401, "Not allowed.");
  return Response.json(await sendDigest());
}
