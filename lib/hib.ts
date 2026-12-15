import table from "@/data/hib-2081-medicines.json";

export type HibMedicine = { code: string; name: string; rate: number };

export let HIB: HibMedicine[] = table.medicines.map(({ code, name, rate }) => ({ code, name, rate }));
export let HIB_BY_CODE = new Map(HIB.map((m) => [m.code, m]));
/** Swap in a newer rate list (Dashboard → Data → Reference lists). Imports see the new value: these are live bindings. */
export function setHib(rows: HibMedicine[]) {
  HIB = rows; HIB_BY_CODE = new Map(rows.map((m) => [m.code, m])); INDEX = rows.map((m) => ({ m, t: trigrams(normalise(m.name)) }));
}

// "Amoxicillin 500 mg tablet" and "AMOXYCILLIN 500MG TAB." should land close together.
const FORMS: [RegExp, string][] = [
  [/\bTABLETS?\b/g, "TAB"], [/\bCAPSULES?\b/g, "CAP"], [/\bINJECTIONS?\b|\bINJECTABLE\b/g, "INJ"],
  [/\bSYRUP\b/g, "SYP"], [/\bSUSPENSION\b/g, "SUSP"], [/\bOINTMENT\b/g, "OINT"], [/\bDROPS\b/g, "DROP"],
];
export function normalise(s: string) {
  let n = s.toUpperCase().replace(/[^A-Z0-9.%+/ ]/g, " ").replace(/(\d)\s+(MG|MCG|GM|G|ML|IU|%)\b/g, "$1$2").replace(/(\d)G\b/g, "$1GM");
  for (const [re, to] of FORMS) n = n.replace(re, to);
  return ` ${n.replace(/\bTAB\.|\bCAP\.|\bINJ\./g, (m) => m.slice(0, -1)).replace(/\s+/g, " ").trim()} `;
}

function trigrams(s: string) {
  const out = new Set<string>();
  for (let i = 0; i < s.length - 2; i++) out.add(s.slice(i, i + 3));
  return out;
}

let INDEX = HIB.map((m) => ({ m, t: trigrams(normalise(m.name)) }));

function ranked(query: string) {
  const q = trigrams(normalise(query));
  return INDEX.map(({ m, t }) => {
    let shared = 0;
    for (const g of q) if (t.has(g)) shared++;
    return { m, score: (2 * shared) / (q.size + t.size) };
  }).sort((a, b) => b.score - a.score);
}

/** Best matches for a typed name, e.g. "amoxicillin 500" (nearest first). */
export function searchHib(query: string, limit = 8) {
  if (!normalise(query).trim()) return [];
  return ranked(query).slice(0, limit).filter((x) => x.score > 0.2).map((x) => x.m);
}

export type Match = (HibMedicine & { confidence: "high" | "low"; confirmed?: boolean }) | null;

function edits(a: string, b: string) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}
const firstWord = (s: string) => normalise(s).trim().split(" ")[0];
const FORM_WORDS = ["TAB", "CAP", "INJ", "SYP", "SUSP", "OINT", "DROP", "CREAM", "GEL"];

/**
 * B-07, in code. A candidate must share the drug name (first word, up to a small spelling slip such as
 * AMOXICILLIN/AMOXYCILLIN) and every number in the strength. Gemini's generic name is tried first, then the name as
 * printed (the HIB list says "NORMAL SALINE" where Gemini says "sodium chloride"). "high" also needs the same form and
 * a clear lead over the next candidate. A name match whose numbers differ ("1L" vs "/LTR") is offered as "low".
 * Anything "low" goes to a person (B-08). No candidate: null.
 */
export function matchHib(names: (string | null)[], strength: string | null, form: string | null): Match {
  const nums = (strength ?? "").match(/\d+(\.\d+)?/g) ?? [];
  const sameNums = (m: HibMedicine) => nums.every((n) => new RegExp(`(?<![\\d.])${n.replace(".", "\\.")}(?![\\d.])`).test(m.name));
  const byName = (name: string) => {
    const drug = firstWord(name);
    return !drug ? [] : ranked(`${name} ${strength ?? ""} ${form ?? ""}`).slice(0, 25).filter(({ m }) => {
      const w = firstWord(m.name);
      return edits(drug, w) <= Math.max(1, Math.floor(w.length * 0.15));
    });
  };
  const lists = names.filter((n): n is string => !!n?.trim()).map(byName);
  for (const list of lists) {
    const [best, next] = list.filter(({ m }) => sameNums(m));
    if (!best) continue;
    const f = FORM_WORDS.find((w) => normalise(form ?? "").includes(` ${w} `));
    const sameForm = !f || normalise(best.m.name).includes(` ${f} `);
    const clear = !next || best.score - next.score >= 0.02;
    return { ...best.m, confidence: sameForm && clear ? "high" : "low" };
  }
  const near = lists.find((l) => l.length)?.[0];
  return near ? { ...near.m, confidence: "low" } : null;
}
