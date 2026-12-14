// B-80: a facility sends the record a purchase step left, such as the inspection report or the store entry report
// (दाखिला प्रतिवेदन). Gemini reads it into fields; code checks it belongs to this purchase, files it as that step's record,
// and the same rules run again, so a flag clears or stays. Records the sample data already holds are never replaced.
import { index } from "@/lib/monitor-rules";
import { RECORDS, type Records } from "@/lib/records";

export type DocKind = "inspection" | "store_entry";
export const KINDS: Record<DocKind, { en: string; ne: string; step: string }> = {
  inspection: { en: "Inspection and acceptance report", ne: "निरीक्षण तथा स्वीकृति प्रतिवेदन", step: "Inspection" },
  store_entry: { en: "Store entry report", ne: "दाखिला प्रतिवेदन", step: "Store entry (दाखिला)" },
};

/** What Gemini reads off the document. Nulls where it can't read a value. */
export type DocRead = { kind: DocKind | "other"; number: string | null; date: string | null; invoiceNo: string | null; orderNo: string | null; accepted: boolean | null };
export type StepDoc = DocRead & { orderId: string; kind: DocKind; at: number; by: string };

const S = { type: ["string", "null"] };
export const DOC_SCHEMA = {
  type: "object",
  properties: {
    kind: { type: "string", enum: ["inspection", "store_entry", "other"] }, number: S, date: { ...S, description: "YYYY-MM-DD (AD)" },
    invoiceNo: S, orderNo: S, accepted: { type: ["boolean", "null"] },
  },
  required: ["kind", "number", "date", "invoiceNo", "orderNo", "accepted"],
};
export const DOC_PROMPT = `This is a record from a Nepal public health facility's medicine purchase. Say which it is:
"inspection" (inspection and acceptance report, निरीक्षण प्रतिवेदन), "store_entry" (store entry report, दाखिला प्रतिवेदन),
or "other". Read its own number, its date as YYYY-MM-DD in AD (convert a BS date only if the AD date is not printed),
the supplier invoice number and the purchase order number it refers to, and for an inspection whether the goods were
accepted. Copy values exactly; use null for anything not printed or not readable. Never guess.`;

/** Why a read document can't be filed as this step of this purchase, or null when it can. */
export function mismatch(d: DocRead, kind: DocKind, orderId: string, r: Records = RECORDS): string | null {
  const ix = index(r);
  const delivery = ix.deliveryOf.get(orderId);
  if (!delivery) return "This purchase has no delivery yet, so there is nothing to inspect or enter.";
  if (d.kind !== kind) return `This reads as ${d.kind === "other" ? "another kind of document" : `an ${KINDS[d.kind].en.toLowerCase()}`}, not the ${KINDS[kind].en.toLowerCase()}.`;
  if (d.invoiceNo !== delivery.invoiceNo && d.orderNo !== orderId)
    return `It refers to invoice ${d.invoiceNo ?? "(not read)"} and order ${d.orderNo ?? "(not read)"}; this purchase is order ${orderId}, invoice ${delivery.invoiceNo}.`;
  if (!d.date || !/^\d{4}-\d{2}-\d{2}$/.test(d.date) || Number.isNaN(Date.parse(d.date))) return "Its date could not be read.";
  if (d.date < delivery.date) return `It is dated ${d.date}, before the goods were delivered on ${delivery.date}.`;
  if (d.date > r.asOf) return `It is dated ${d.date}, after the records end (${r.asOf}).`;
  return null;
}

/** The records with each attached document filed as its step's record, where the records have none. */
export function withDocuments(docs: StepDoc[], r: Records = RECORDS): Records {
  if (!docs.length) return r;
  const ix = index(r);
  const out = { ...r, inspections: [...r.inspections], storeEntries: [...r.storeEntries] };
  for (const d of docs) {
    const delivery = ix.deliveryOf.get(d.orderId);
    if (!delivery || mismatch(d, d.kind, d.orderId, r)) continue;
    const id = d.number || `${d.kind}-${d.orderId}`;
    if (d.kind === "inspection" && !ix.inspectionOf.get(delivery.id))
      out.inspections.push({ id, deliveryId: delivery.id, date: d.date!, result: d.accepted === false ? "rejected" : "accepted" });
    if (d.kind === "store_entry" && !ix.storeOf.get(delivery.id)) out.storeEntries.push({ id, deliveryId: delivery.id, date: d.date! });
  }
  return out;
}
