import { DOC_PROMPT, DOC_SCHEMA, KINDS, mismatch, type DocKind, type DocRead } from "@/lib/documents";
import { json } from "@/lib/gemini";
import { fail, guard, readCapped, sniff } from "@/lib/guard";
import { index } from "@/lib/monitor-rules";
import { RECORDS } from "@/lib/records";
import { canSee, requireRole } from "@/lib/session";
import { removeDocument, saveDocument } from "@/lib/store";

const MAX_BYTES = 10 * 1024 * 1024;

// B-80: attach a step's record to a purchase. POST /api/documents?order=PO-..&kind=inspection|store_entry, body: the file.
// The facility's procurement officer attaches its own; the ministry monitor files what a facility sent in answer to a case.
export async function POST(req: Request) {
  const blocked = guard(req, "documents", { count: 10, windowMs: 10 * 60 * 1000 }); // each read costs a Gemini call
  if (blocked) return blocked;
  const s = await requireRole(["procurement_officer", "ministry_monitor"]);
  if (s instanceof Response) return s;
  const q = new URL(req.url).searchParams;
  const orderId = q.get("order") ?? "", kind = q.get("kind") as DocKind;
  if (!/^[A-Za-z0-9-]{1,40}$/.test(orderId) || !(kind in KINDS)) return fail(400, "Pick a purchase and a step.");
  const order = index().order.get(orderId);
  if (!order || !canSee(s, index().facilityOf(order))) return fail(404, "No such purchase.");
  const data = await readCapped(req, MAX_BYTES);
  if (data === "too-big") return fail(413, "The file is over 10 MB.");
  if (!data?.length) return fail(400, "No file was sent.");
  const type = sniff(data);
  if (!type) return fail(415, "Upload a photo (JPEG, PNG, WebP, HEIC) or a PDF.");

  let read: DocRead;
  try {
    const raw = await json<DocRead>([
      { type: type === "application/pdf" ? "document" : "image", data: data.toString("base64"), mime_type: type },
      { type: "text", text: DOC_PROMPT },
    ], DOC_SCHEMA);
    // What a document says is untrusted: keep only short strings in the expected shape.
    const clip = (v: unknown) => (typeof v === "string" ? v.slice(0, 60) : null);
    read = { kind: raw.kind in KINDS ? raw.kind : "other", number: clip(raw.number), date: clip(raw.date), invoiceNo: clip(raw.invoiceNo),
      orderNo: clip(raw.orderNo), accepted: typeof raw.accepted === "boolean" ? raw.accepted : null };
  } catch (e) {
    console.error("document read failed", e);
    return fail(502, "We couldn't read this document. Try a sharper photo, or try again in a minute.");
  }
  const why = mismatch(read, kind, orderId, RECORDS);
  if (why) return Response.json({ read, filed: false, why });
  try {
    await saveDocument({ ...read, kind, orderId, at: Date.now(), by: s.role });
  } catch (e) {
    console.error("document save failed", e);
    return fail(502, "The document was read but could not be saved. Try again.");
  }
  return Response.json({ read, filed: true });
}

// Take an attached document off again (the step goes back to what the records hold). Same callers as POST.
export async function DELETE(req: Request) {
  const blocked = guard(req, "documents-remove", { count: 30, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["procurement_officer", "ministry_monitor"]);
  if (s instanceof Response) return s;
  const q = new URL(req.url).searchParams;
  const orderId = q.get("order") ?? "", kind = q.get("kind") ?? "";
  if (!/^[A-Za-z0-9-]{1,40}$/.test(orderId) || !(kind in KINDS)) return fail(400, "Pick a purchase and a step.");
  const order = index().order.get(orderId);
  if (!order || !canSee(s, index().facilityOf(order))) return fail(404, "No such purchase.");
  try {
    await removeDocument(orderId, kind);
    return Response.json({ removed: true });
  } catch (e) {
    console.error("document remove failed", e);
    return fail(502, "Could not remove it. Try again.");
  }
}
