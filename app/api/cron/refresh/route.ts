import { fail } from "@/lib/guard";
import { fetchRef, getSources, REF_KINDS } from "@/lib/refdata";

// Vercel Cron (vercel.json) calls this daily with `Authorization: Bearer $CRON_SECRET`. It re-reads each list that has an address.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return fail(401, "Not allowed.");
  const src = await getSources(), out: Record<string, string> = {};
  for (const k of REF_KINDS) if (src[k]) out[k] = await fetchRef(k).then((n) => `${n} rows`).catch((e) => `failed: ${String(e.message ?? e).slice(0, 100)}`);
  return Response.json(out);
}
