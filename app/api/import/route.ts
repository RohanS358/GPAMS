import { audit } from "@/lib/audit";
import { fail, guard, readCapped } from "@/lib/guard";
import { checkRow, fromCsv, KINDS, merge, orphans } from "@/lib/import-spec";
import { resetRecords, rowsOf, TABLES, writeTables, getMeta, type Table } from "@/lib/records-store";
import { requireRole } from "@/lib/session";

type Row = Record<string, unknown>;
type Body = { action?: string; kind?: string; text?: string; mode?: string; dryRun?: boolean; asOf?: string; fiscalYear?: string; fyStart?: string };

const today = () => new Date().toISOString().slice(0, 10);
const fyStartOf = (asOf: string) => { const y = +asOf.slice(0, 4); return `${asOf >= `${y}-07-17` ? y : y - 1}-07-17`; };

// Ministry monitor: import purchase records (JSON of any tables, or CSV of one kind). `dryRun` checks and counts without saving.
export async function POST(req: Request) {
  const blocked = guard(req, "import", { count: 30, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const raw = await readCapped(req, 5 * 1024 * 1024);
  if (raw === "too-big") return fail(413, "The file is over 5 MB. Split it by facility or by table.");
  let b: Body = {};
  try { if (raw) b = JSON.parse(raw.toString("utf8")); } catch { return fail(400, "Could not read the request."); }

  if (b.action === "reset") {
    await resetRecords();
    await audit(s, "records.reset", "removed all imported records");
    return Response.json({ ok: true });
  }
  if (!b.kind || !KINDS.includes(b.kind) || typeof b.text !== "string" || !b.text.trim()) return fail(400, "Choose a file kind and a file.");
  const mode = b.mode === "replace" ? "replace" : "merge";

  // 1. Parse into { table: rows }.
  const incoming: Partial<Record<Table, Row[]>> = {};
  let meta: { asOf?: string; fiscalYear?: string; fyStart?: string } = {};
  try {
    if (b.kind === "json") {
      const j = JSON.parse(b.text);
      const src = j && typeof j === "object" && j.records && typeof j.records === "object" ? j.records : j;
      for (const t of TABLES) if (Array.isArray(src?.[t])) incoming[t] = src[t];
      meta = { asOf: src?.asOf, fiscalYear: src?.fiscalYear, fyStart: src?.fyStart };
      if (!Object.keys(incoming).length) return fail(400, `No tables found. Expected any of: ${TABLES.join(", ")}.`);
    } else {
      const { table, rows } = fromCsv(b.kind, b.text);
      incoming[table] = rows;
    }
  } catch (e) {
    return fail(400, e instanceof Error ? e.message : "Could not read the file.");
  }

  // 2. Validate every row; one bad row stops the import, with the first few reasons.
  const errors: string[] = [];
  for (const [t, rows] of Object.entries(incoming) as [Table, Row[]][]) {
    if (rows.length > 5000) return fail(400, `${t}: more than 5,000 rows. Split the file.`);
    rows.forEach((r, i) => { const e = checkRow(t, r); if (e && errors.length < 6) errors.push(`${t} row ${i + 1}: ${e}`); });
  }
  if (errors.length) return fail(400, `Nothing was imported. ${errors.join(" · ")}`);

  // 3. Merge with what is stored; count; look for rows pointing at missing parents.
  const finalTables: Partial<Record<Table, Row[]>> = {};
  const counts: Record<string, { added: number; updated: number; total: number }> = {};
  const stored = Object.fromEntries(await Promise.all(TABLES.map(async (t) => [t, await rowsOf(t)] as const))) as Record<Table, Row[]>;
  for (const t of TABLES) {
    if (incoming[t]) { const m = merge(t, stored[t], incoming[t]!, mode); finalTables[t] = m.rows; counts[t] = { added: m.added, updated: m.updated, total: m.rows.length }; }
    else finalTables[t] = stored[t];
  }
  const warnings = orphans(finalTables);
  if (b.dryRun) return Response.json({ ok: true, saved: false, counts, warnings });

  const old = await getMeta();
  const asOf = [b.asOf, meta.asOf, old?.asOf].find((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) ?? today();
  const toWrite = Object.fromEntries(Object.keys(incoming).map((t) => [t, finalTables[t as Table]])) as Partial<Record<Table, Row[]>>;
  try {
    await writeTables(toWrite, { asOf, fiscalYear: b.fiscalYear || meta.fiscalYear || old?.fiscalYear || "", fyStart: b.fyStart || meta.fyStart || old?.fyStart || fyStartOf(asOf) });
  } catch (e) {
    return fail(400, e instanceof Error ? e.message : "Could not save.");
  }
  await audit(s, "records.import", `${b.kind} ${mode}: ${Object.entries(counts).map(([t, c]) => `${t} +${c.added} ~${c.updated}`).join(", ")}`);
  return Response.json({ ok: true, saved: true, counts, warnings });
}
