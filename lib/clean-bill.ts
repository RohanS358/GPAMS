// A bill coming back from the browser is untrusted. Rebuild it from named fields only, with types and lengths checked,
// and take each HIB name and rate from our own table, never from the request: a tampered rate would change the flags.
import { HIB_BY_CODE } from "@/lib/hib";
import type { Field, ReadBill } from "@/lib/read-bill";

const MAX_LINES = 100;
const MAX_TEXT = 200;
const LINE_TEXT = ["printedName", "generic", "strength", "form", "pack", "batch", "mfgDate", "expiryDate"] as const;
const LINE_NUM = ["quantity", "unitPrice", "amount"] as const;
const BILL_TEXT = ["billNo", "billDate", "supplier", "buyer"] as const;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

function field<T extends "string" | "number">(v: unknown, type: T): Field<T extends "string" ? string : number> {
  if (!isObj(v)) throw new Error("field");
  const value = v.value;
  const ok = value === null ||
    (type === "string" ? typeof value === "string" && value.length <= MAX_TEXT : typeof value === "number" && Number.isFinite(value) && Math.abs(value) < 1e12);
  if (!ok || (v.confidence !== "high" && v.confidence !== "low")) throw new Error("field");
  return { value: value as never, confidence: v.confidence, ...(v.confirmed === true && { confirmed: true }) };
}

/** The clean bill, or null if anything is off. */
export function cleanBill(input: unknown): ReadBill | null {
  try {
    if (!isObj(input) || !Array.isArray(input.lines) || input.lines.length > MAX_LINES) return null;
    const bill = Object.fromEntries(BILL_TEXT.map((k) => [k, field(input[k], "string")])) as Omit<ReadBill, "lines">;
    const lines = input.lines.map((l) => {
      if (!isObj(l)) throw new Error("line");
      const out = {
        ...Object.fromEntries(LINE_TEXT.map((k) => [k, field(l[k], "string")])),
        ...Object.fromEntries(LINE_NUM.map((k) => [k, field(l[k], "number")])),
      } as unknown as ReadBill["lines"][number];
      const box = l.box;
      if (Array.isArray(box) && box.length === 4 && box.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000)) out.box = box as number[];
      out.match = null;
      if (isObj(l.match)) {
        const hib = HIB_BY_CODE.get(String(l.match.code));
        const conf = l.match.confidence;
        if (!hib || (conf !== "high" && conf !== "low")) throw new Error("match");
        out.match = { ...hib, confidence: conf, ...(l.match.confirmed === true && { confirmed: true }) };
      }
      return out;
    });
    return { ...bill, lines };
  } catch {
    return null;
  }
}
