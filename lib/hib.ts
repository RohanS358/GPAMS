import table from "@/data/hib-2081-medicines.json";

export type HibMedicine = { code: string; name: string; rate: number };

export const HIB: HibMedicine[] = table.medicines.map(({ code, name, rate }) => ({ code, name, rate }));
export const HIB_BY_CODE = new Map(HIB.map((m) => [m.code, m]));

// "Amoxicillin 500 mg tab." and "AMOXYCILLIN 500MG TAB." should land close together.
export function normalise(s: string) {
  return ` ${s.toUpperCase().replace(/[^A-Z0-9.%+/ ]/g, " ").replace(/(\d)\s+(MG|MCG|GM|G|ML|IU|%)\b/g, "$1$2").replace(/\s+/g, " ").trim()} `;
}

function trigrams(s: string) {
  const out = new Set<string>();
  for (let i = 0; i < s.length - 2; i++) out.add(s.slice(i, i + 3));
  return out;
}

const INDEX = HIB.map((m) => ({ m, t: trigrams(normalise(m.name)) }));

/** The closest HIB entries by name (Dice score on trigrams). Gemini picks among these, so it can't invent a code. */
export function shortlist(query: string, n = 8): HibMedicine[] {
  const q = trigrams(normalise(query));
  return INDEX.map(({ m, t }) => {
    let shared = 0;
    for (const g of q) if (t.has(g)) shared++;
    return { m, score: (2 * shared) / (q.size + t.size) };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.m);
}
