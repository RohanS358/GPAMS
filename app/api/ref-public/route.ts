import { getRef } from "@/lib/refdata";

/** The public DDA lists (registered brands, recall notices) for the bill check running in the browser. Cached at the edge. */
export async function GET() {
  const r = await getRef();
  return Response.json({ brands: r.brands, recalls: r.recalls }, { headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=3600" } });
}
