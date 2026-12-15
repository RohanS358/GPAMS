import "server-only";
// The purchase records the desk works on: whatever the monitor imported (Dashboard → Import), else empty.
// Each table is one doc, records/<table> = { rows, at }, so an import touches only the tables it brings.
import { RECORDS, type Records } from "@/lib/records";
import { delDoc, getDoc, memo, putDoc } from "@/lib/store";

export const TABLES = ["facilities", "suppliers", "plans", "contracts", "orders", "deliveries", "inspections", "storeEntries", "payments", "stock", "stockouts"] as const;
export type Table = (typeof TABLES)[number];
type Row = Record<string, unknown>;

/** True until something is imported. */
export const noRecords = (r: Records) => r === RECORDS;

export const getRecords = (): Promise<Records> => memo("records", "all", 60_000, async () => {
  const [meta, ...tabs] = await Promise.all([getDoc("records", "_meta"), ...TABLES.map((t) => getDoc("records", t))]);
  if (!meta) return RECORDS;
  const r = { about: meta.about ?? "Imported records.", asOf: meta.asOf, fiscalYear: meta.fiscalYear ?? "", fyStart: meta.fyStart, planted: [] } as unknown as Records;
  TABLES.forEach((t, i) => ((r as unknown as Record<string, Row[]>)[t] = tabs[i]?.rows ?? []));
  return r;
});

export const rowsOf = async (t: Table): Promise<Row[]> => ((await getDoc("records", t))?.rows as Row[]) ?? [];
export type Meta = { asOf: string; fiscalYear?: string; fyStart?: string };
export const getMeta = async () => (await getDoc("records", "_meta")) as (Meta & { about?: string; at: number }) | null;

const DOC_LIMIT = 900_000; // Firestore stops a document at 1 MiB
export async function writeTables(tables: Partial<Record<Table, Row[]>>, meta: Meta) {
  for (const [t, rows] of Object.entries(tables)) {
    if (JSON.stringify(rows).length > DOC_LIMIT) throw new Error(`${t} is too large to store as one table (about 900 KB). Split it by facility.`);
  }
  for (const [t, rows] of Object.entries(tables)) await putDoc("records", t, { rows, at: Date.now() });
  await putDoc("records", "_meta", { ...meta, about: "Imported records.", at: Date.now() }, true);
}
export async function resetRecords() {
  for (const t of [...TABLES, "_meta"]) await delDoc("records", t);
}
