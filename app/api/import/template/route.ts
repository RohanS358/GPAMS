import { guard, fail } from "@/lib/guard";
import { templateHeader } from "@/lib/import-spec";

const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

// One placeholder row per file kind, to show the shape. Replace it with your own rows.
const EX: Record<string, Record<string, unknown>> = {
  facilities: { id: "FAC-001", name: "Your facility name", tier: "hospital", district: "Your district", province: "Your province" },
  suppliers: { id: "SUP-001", name: "Supplier name", pan: "123456789" },
  contract_items: { id: "CON-001", facilityId: "FAC-001", supplierId: "SUP-001", method: "open_bid", source: "e-GP", signed: "2026-08-01", status: "active", deliveryDays: 7, paymentDays: 30, item: "Paracetamol 500mg tablet", unit: "tablet", quantity: 10000, unitPrice: 1.2, mrp: 1.5, lifeMonths: 36, hibCode: "" },
  plan_items: { facilityId: "FAC-001", item: "Paracetamol 500mg tablet", quantity: 20000 },
  order_lines: { id: "ORD-001", contractId: "CON-001", date: "2026-08-10", item: "Paracetamol 500mg tablet", quantity: 5000 },
  delivery_lines: { id: "DEL-001", orderId: "ORD-001", invoiceNo: "INV-1001", date: "2026-08-15", item: "Paracetamol 500mg tablet", quantity: 5000, unitPrice: 1.2, batch: "B123", mfg: "2026-06", expiry: "2028-06" },
  inspections: { id: "INS-001", deliveryId: "DEL-001", date: "2026-08-16", result: "accepted" },
  storeEntries: { id: "STO-001", deliveryId: "DEL-001", date: "2026-08-17" },
  payments: { id: "PAY-001", deliveryId: "DEL-001", voucherNo: "V-501", date: "2026-09-05", amount: 6000, ldDeducted: 0 },
  stock: { facilityId: "FAC-001", item: "Paracetamol 500mg tablet", onHand: 1200, min: 500, max: 4000, eop: 300, asOf: "2026-12-01" },
  stockouts: { id: "SO-001", facilityId: "FAC-001", item: "Paracetamol 500mg tablet", date: "2026-12-02" },
};
const JSON_EXAMPLE = {
  asOf: "2026-12-01", fiscalYear: "2083/84",
  facilities: [{ id: "FAC-001", name: "Your facility name", tier: "hospital", district: "Your district", province: "Your province" }],
  suppliers: [{ id: "SUP-001", name: "Supplier name", pan: "123456789" }],
  contracts: [{ id: "CON-001", facilityId: "FAC-001", supplierId: "SUP-001", method: "open_bid", source: "e-GP", signed: "2026-08-01", status: "active", items: [{ item: "Paracetamol 500mg tablet", unit: "tablet", quantity: 10000, unitPrice: 1.2, mrp: 1.5, lifeMonths: 36 }] }],
};

/** A header and one placeholder row. ?kind=stock|contract_items|… or json. */
export async function GET(req: Request) {
  const blocked = guard(req, "template", { count: 60, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const kind = new URL(req.url).searchParams.get("kind") ?? "";
  if (kind === "json") return new Response(JSON.stringify(JSON_EXAMPLE, null, 2), { headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="records-template.json"' } });
  const head = templateHeader(kind);
  if (!head) return fail(404, "Unknown kind.");
  return new Response([head.join(","), head.map((h) => cell(EX[kind]?.[h])).join(",")].join("\n") + "\n", {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${kind}.csv"` },
  });
}
