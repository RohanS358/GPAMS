// What an import accepts: JSON with any of the tables, or CSV for one table (flat) or one kind of line file (grouped).
// Pure functions (no server-only), so scripts/check_import.ts can run them.
import type { Table } from "@/lib/records-store";

type Row = Record<string, unknown>;
const NUM = new Set(["quantity", "unitPrice", "mrp", "lifeMonths", "deliveryDays", "paymentDays", "onHand", "min", "max", "eop", "amount", "ldDeducted"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const FLAT: Record<string, { table: Table; cols: string[] }> = {
  facilities: { table: "facilities", cols: ["id", "name", "tier", "district", "province"] },
  suppliers: { table: "suppliers", cols: ["id", "name", "pan"] },
  inspections: { table: "inspections", cols: ["id", "deliveryId", "date", "result"] },
  storeEntries: { table: "storeEntries", cols: ["id", "deliveryId", "date"] },
  payments: { table: "payments", cols: ["id", "deliveryId", "voucherNo", "date", "amount", "ldDeducted"] },
  stock: { table: "stock", cols: ["facilityId", "item", "onHand", "min", "max", "eop", "asOf"] },
  stockouts: { table: "stockouts", cols: ["id", "facilityId", "item", "date"] },
};
export const GROUPED: Record<string, { table: Table; head: string[]; arr: string; line: string[] }> = {
  contract_items: { table: "contracts", head: ["id", "facilityId", "supplierId", "method", "source", "signed", "status", "deliveryDays", "paymentDays"], arr: "items", line: ["item", "unit", "quantity", "unitPrice", "mrp", "lifeMonths", "hibCode"] },
  order_lines: { table: "orders", head: ["id", "contractId", "date"], arr: "lines", line: ["item", "quantity"] },
  delivery_lines: { table: "deliveries", head: ["id", "orderId", "invoiceNo", "date"], arr: "lines", line: ["item", "quantity", "unitPrice", "batch", "mfg", "expiry"] },
  plan_items: { table: "plans", head: ["facilityId"], arr: "items", line: ["item", "quantity"] },
};
export const KINDS = ["json", ...Object.keys(FLAT), ...Object.keys(GROUPED)];

/** Key that makes a row "the same row" when merging. */
export const KEY: Record<Table, (r: Row) => string> = {
  facilities: (r) => String(r.id), suppliers: (r) => String(r.id), plans: (r) => String(r.facilityId), contracts: (r) => String(r.id),
  orders: (r) => String(r.id), deliveries: (r) => String(r.id), inspections: (r) => String(r.id), storeEntries: (r) => String(r.id),
  payments: (r) => String(r.id), stock: (r) => `${r.facilityId}|${r.item}`, stockouts: (r) => String(r.id),
};

// Required fields per table: s text, n number, d date (YYYY-MM-DD), a non-empty list.
const SHAPE: Record<Table, Record<string, "s" | "n" | "d" | "a">> = {
  facilities: { id: "s", name: "s", tier: "s" }, suppliers: { id: "s", name: "s" }, plans: { facilityId: "s", items: "a" },
  contracts: { id: "s", facilityId: "s", supplierId: "s", method: "s", signed: "d", items: "a" },
  orders: { id: "s", contractId: "s", date: "d", lines: "a" }, deliveries: { id: "s", orderId: "s", invoiceNo: "s", date: "d", lines: "a" },
  inspections: { id: "s", deliveryId: "s", date: "d", result: "s" }, storeEntries: { id: "s", deliveryId: "s", date: "d" },
  payments: { id: "s", deliveryId: "s", voucherNo: "s", date: "d", amount: "n", ldDeducted: "n" },
  stock: { facilityId: "s", item: "s", onHand: "n", min: "n", max: "n", eop: "n", asOf: "d" }, stockouts: { id: "s", facilityId: "s", item: "s", date: "d" },
};
const METHODS = ["open_bid", "quotation", "direct", "emergency"];

export function checkRow(t: Table, r: Row): string | null {
  if (!r || typeof r !== "object") return "not an object";
  for (const [f, k] of Object.entries(SHAPE[t])) {
    const v = r[f];
    if (k === "s" && (typeof v !== "string" || !v.trim() || v.length > 200)) return `${f} is missing`;
    if (k === "n" && (typeof v !== "number" || !Number.isFinite(v) || v < 0)) return `${f} must be a number`;
    if (k === "d" && !(typeof v === "string" && DATE.test(v))) return `${f} must be a date like 2026-12-31`;
    if (k === "a" && !(Array.isArray(v) && v.length && v.length <= 500)) return `${f} must be a list`;
  }
  if (t === "contracts" && !METHODS.includes(String(r.method))) return `method must be one of ${METHODS.join(", ")}`;
  if (t === "inspections" && !["accepted", "rejected"].includes(String(r.result))) return "result must be accepted or rejected";
  if (t === "facilities" && !["hospital", "palika"].includes(String(r.tier))) return "tier must be hospital or palika";
  return null;
}

/** RFC 4180 CSV: quoted fields, doubled quotes, CRLF or LF. Returns rows of cells. */
export function parseCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(cell); cell = ""; if (row.some((x) => x.trim())) out.push(row); row = []; }
    else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) out.push(row);
  return out;
}

const coerce = (k: string, v: string): unknown => (v.trim() === "" ? undefined : NUM.has(k) ? Number(v) : v.trim());

/** CSV text of one kind → rows of that table. Throws a plain-words error for a bad header. */
export function fromCsv(kind: string, text: string): { table: Table; rows: Row[] } {
  const [head, ...body] = parseCsv(text);
  if (!head) throw new Error("The file is empty.");
  const cols = head.map((h) => h.trim());
  const flat = FLAT[kind], grp = GROUPED[kind];
  const want = flat ? flat.cols : grp ? [...grp.head, ...grp.line] : null;
  if (!want) throw new Error("Unknown file kind.");
  const required = flat ? flat.cols.filter((c) => c !== "district" && c !== "province" && c !== "pan") : [...grp.head.filter((c) => !["source", "status", "deliveryDays", "paymentDays"].includes(c)), ...grp.line.filter((c) => c !== "hibCode" && c !== "mrp" && c !== "lifeMonths" && c !== "unit")];
  const missing = required.filter((c) => !cols.includes(c));
  if (missing.length) throw new Error(`Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Download the template for the exact header.`);
  const objs = body.map((cells) => Object.fromEntries(cols.map((c, i) => [c, coerce(c, cells[i] ?? "")]).filter(([, v]) => v !== undefined)));
  if (flat) return { table: flat.table, rows: objs };
  const by = new Map<string, Row>();
  for (const o of objs) {
    const id = String(o[grp.head[0]]);
    let g = by.get(id);
    if (!g) {
      const head: Row = Object.fromEntries(grp.head.map((h) => [h, o[h]]).filter(([, v]) => v !== undefined));
      if (grp.table === "contracts") { head.source ??= "imported"; head.status ??= "active"; }
      head[grp.arr] = [];
      by.set(id, (g = head));
    }
    (g[grp.arr] as Row[]).push(Object.fromEntries(grp.line.map((l) => [l, o[l]]).filter(([, v]) => v !== undefined)));
  }
  if (grp.table === "contracts") for (const g of by.values()) for (const i of g.items as Row[]) { i.unit ??= "unit"; i.mrp ??= i.unitPrice; i.lifeMonths ??= 36; }
  return { table: grp.table, rows: [...by.values()] };
}

/** Merge new rows into old by key (or replace). Returns the final rows and how many were added or updated. */
export function merge(t: Table, old: Row[], add: Row[], mode: "merge" | "replace") {
  const m = new Map((mode === "replace" ? [] : old).map((r) => [KEY[t](r), r]));
  let added = 0, updated = 0;
  for (const r of add) { const k = KEY[t](r); m.has(k) ? updated++ : added++; m.set(k, r); }
  return { rows: [...m.values()], added, updated };
}

/** Rows that point at something that is not there. Plain words, at most `max`. */
export function orphans(f: Partial<Record<Table, Row[]>>, max = 8): string[] {
  const ids = (t: Table) => new Set((f[t] ?? []).map((r) => String(r.id ?? r.facilityId)));
  const has = { fac: ids("facilities"), sup: ids("suppliers"), con: ids("contracts"), ord: ids("orders"), del: ids("deliveries") };
  const w: string[] = [];
  const chk = (t: Table, field: string, set: Set<string>, label: string) => {
    if (!f[t]?.length || !set.size) return;
    const bad = f[t]!.filter((r) => !set.has(String(r[field])));
    if (bad.length) w.push(`${bad.length} ${t} row${bad.length > 1 ? "s" : ""} point${bad.length > 1 ? "" : "s"} to a ${label} that is not in the data (first: ${String(bad[0][field])}).`);
  };
  chk("contracts", "facilityId", has.fac, "facility"); chk("contracts", "supplierId", has.sup, "supplier");
  chk("orders", "contractId", has.con, "contract"); chk("deliveries", "orderId", has.ord, "order");
  for (const t of ["inspections", "storeEntries", "payments"] as Table[]) chk(t, "deliveryId", has.del, "delivery");
  chk("stock", "facilityId", has.fac, "facility"); chk("stockouts", "facilityId", has.fac, "facility");
  return w.slice(0, max);
}

/** The header (and one example row) a template download shows. */
export function templateHeader(kind: string): string[] | null {
  return FLAT[kind]?.cols ?? (GROUPED[kind] ? [...GROUPED[kind].head, ...GROUPED[kind].line] : null);
}
