import { gate, json } from "@/lib/api-v1";
import { HIB_BY_CODE } from "@/lib/hib";
import { getRecords, isSample } from "@/lib/records-store";
import { applyRef } from "@/lib/refdata";

/** Read-only contract prices by medicine against the HIB rate: min, median, max across facilities, no names. */
export async function GET(req: Request) {
  const g = await gate(req);
  if (g instanceof Response) return g;
  await applyRef();
  const r = await getRecords();
  const by = new Map<string, { item: string; hib: number | null; prices: number[] }>();
  for (const c of r.contracts) for (const i of c.items) {
    const k = i.hibCode ?? i.item;
    (by.get(k) ?? by.set(k, { item: i.item, hib: (i.hibCode && HIB_BY_CODE.get(i.hibCode)?.rate) || null, prices: [] }).get(k)!).prices.push(i.unitPrice);
  }
  const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  return json({ asOf: r.asOf, sampleData: isSample(r), items: [...by.entries()].map(([code, x]) => ({ code, item: x.item, hibRate: x.hib, contracts: x.prices.length, min: Math.min(...x.prices), median: med(x.prices), max: Math.max(...x.prices) })) });
}
