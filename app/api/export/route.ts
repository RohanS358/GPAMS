import { guard } from "@/lib/guard";
import { requireRole } from "@/lib/session";
import { loadBoard, reason, TITLES, keyOf } from "@/lib/dash";

const cell = (v: string | number) => `"${String(v).replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`; // quotes doubled; no spreadsheet formulas

/** CSV of every flag the caller may see. */
export async function GET(req: Request) {
  const blocked = guard(req, "export", { count: 20, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["procurement_officer", "pharmacy_head", "ministry_monitor"]);
  if (s instanceof Response) return s;
  const b = await loadBoard();
  const out = [["supplier", "bill_no", "bill_date", "line", "flag", "money_at_risk_rs", "review", "reason"].join(",")];
  for (const r of b.rows) for (const f of r.flags)
    out.push([r.bill.supplier.value ?? "", r.bill.billNo.value ?? "", r.bill.billDate.value ?? "", f.line + 1, TITLES[f.rule].en, Math.round(f.moneyAtRisk), b.markOf(r.id, f) ?? "unreviewed", reason(f, "en")].map((v) => cell(v as string)).join(","));
  void keyOf;
  return new Response(out.join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="flags.csv"' } });
}
