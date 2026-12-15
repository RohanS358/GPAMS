import "server-only";
// The three reference lists the checks lean on, kept fresh from Dashboard → Data → Reference lists: HIB 2081 rates, DDA registered
// brands, DDA recall notices. Stored in ref/<kind>; the bundled files are the fallback. applyRef() loads them into the
// matcher and the rules (module state, same value for every request), so it is called before any check on the server.
import { parseCsv } from "@/lib/import-spec";
import { setHib, type HibMedicine } from "@/lib/hib";
import { setRef } from "@/lib/rules";
import { notifyRecalls } from "@/lib/alerts";
import { getDoc, memo, putDoc, delDoc } from "@/lib/store";
import recallsFile from "@/data/dda-recalls.json";
import registeredFile from "@/data/dda-registered.json";

export type Recall = (typeof recallsFile.recalls)[number];
export type RefKind = "hib" | "registered" | "recalls" | "free";
export const REF_KINDS: RefKind[] = ["hib", "registered", "recalls", "free"];
export type Free = { name: string; note?: string };

type Ref = { hib: HibMedicine[] | null; brands: string[]; recalls: Recall[]; free: Free[]; custom: Record<RefKind, number | null> };

/** Text → rows for one list. CSV or JSON. Throws plain words. */
export function parseRef(kind: RefKind, text: string): HibMedicine[] | string[] | Recall[] | Free[] {
  const t = text.trim();
  const rowsOfCsv = () => { const [h, ...b] = parseCsv(t); const cols = h.map((x) => x.trim()); return b.map((r) => Object.fromEntries(cols.map((c, i) => [c, (r[i] ?? "").trim()]))); };
  const data = t.startsWith("[") || t.startsWith("{") ? JSON.parse(t) : null;
  if (kind === "registered") {
    const list: unknown[] = data ? (Array.isArray(data) ? data : data.brands) : t.split(/\r?\n/).map((l) => l.split(",")[0]).filter((l, i) => i > 0 || !/^brand$/i.test(l.trim()));
    const out = [...new Set(list.map((x) => String(x).trim()).filter(Boolean))];
    if (!out.length || out.length > 50_000) throw new Error("No brand names found.");
    return out;
  }
  if (kind === "free") {
    const list: unknown[] = data ? (Array.isArray(data) ? data : data.medicines) : (() => { const [h, ...b] = parseCsv(t); const hasHead = /name/i.test(h[0] ?? ""); return (hasHead ? b : [h, ...b]).map((r) => ({ name: r[0], note: r[1] })); })();
    const out = list.map((x) => (typeof x === "string" ? { name: x.trim() } : { name: String((x as Free).name ?? "").trim(), note: (x as Free).note ? String((x as Free).note).trim() : undefined })).filter((x) => x.name);
    if (!out.length || out.length > 20_000) throw new Error("No medicine names found.");
    return out;
  }
  if (kind === "hib") {
    const list: Record<string, unknown>[] = data ? (Array.isArray(data) ? data : data.medicines) : rowsOfCsv();
    const out = list.map((r) => ({ code: String(r.code ?? "").trim(), name: String(r.name ?? "").trim(), rate: Number(r.rate) })).filter((r) => r.code && r.name);
    if (!out.length) throw new Error("No rows with code, name and rate.");
    const bad = out.find((r) => !Number.isFinite(r.rate) || r.rate < 0);
    if (bad) throw new Error(`Rate for ${bad.code} is not a number.`);
    return out;
  }
  const list: Record<string, unknown>[] = data ? (Array.isArray(data) ? data : data.recalls) : rowsOfCsv();
  const out = list.map((r) => ({ product: String(r.product ?? ""), generic: String(r.generic ?? ""), batch: String(r.batch ?? ""), mfg: String(r.mfg ?? ""), expiry: String(r.expiry ?? ""), reason: String(r.reason ?? ""), noticeDate: String(r.noticeDate ?? ""), source: String(r.source ?? "") })).filter((r) => r.batch && r.product);
  if (!out.length) throw new Error("No rows with product and batch.");
  return out;
}

export async function saveRef(kind: RefKind, rows: unknown[], source = "upload") {
  const before = kind === "recalls" ? new Set((await getRef()).recalls.map((r) => r.batch.toUpperCase())) : null;
  await putDoc("ref", kind, { rows, source, at: Date.now() });
  if (before) await notifyRecalls((rows as Recall[]).filter((r) => !before.has(r.batch.toUpperCase()))).catch((e) => console.error("recall alerts failed", e));
}
export const resetRef = (kind: RefKind) => delDoc("ref", kind);

export const getRef = (): Promise<Ref> => memo("ref", "all", 60_000, async () => {
  const [h, r, c, f] = await Promise.all(REF_KINDS.map((k) => getDoc("ref", k)));
  return {
    hib: (h?.rows as HibMedicine[]) ?? null, brands: (r?.rows as string[]) ?? registeredFile.brands, recalls: (c?.rows as Recall[]) ?? recallsFile.recalls, free: (f?.rows as Free[]) ?? [],
    custom: { hib: h?.at ?? null, registered: r?.at ?? null, recalls: c?.at ?? null, free: f?.at ?? null },
  };
});
/** Load the current lists into the matcher and the rules. Cheap: cached for a minute. */
export async function applyRef() {
  const r = await getRef();
  if (r.hib) setHib(r.hib);
  setRef({ recalls: r.recalls, brands: r.brands });
  return r;
}

export const getSources = async () => ((await getDoc("ref", "_sources")) ?? {}) as Partial<Record<RefKind, string>>;
export const setSources = (s: Partial<Record<RefKind, string>>) => putDoc("ref", "_sources", s, true);

/** https only, and no address that points inside our own network. */
export function safeUrl(u: string): URL | null {
  try {
    const x = new URL(u);
    if (x.protocol !== "https:" || /^(localhost|.*\.local|.*\.internal)$/i.test(x.hostname) || /^[\d.]+$/.test(x.hostname) || x.hostname.includes(":")) return null;
    return x;
  } catch { return null; }
}
export async function fetchRef(kind: RefKind): Promise<number> {
  const url = safeUrl((await getSources())[kind] ?? "");
  if (!url) throw new Error("Set an https address for this list first.");
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: "error" });
  if (!res.ok) throw new Error(`The address answered ${res.status}.`);
  const text = await res.text();
  if (text.length > 5_000_000) throw new Error("The file is over 5 MB.");
  const rows = parseRef(kind, text);
  await saveRef(kind, rows, url.href);
  return rows.length;
}
