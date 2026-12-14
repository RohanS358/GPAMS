// B-80 check: `npx tsx scripts/check_documents.ts`. An attached store entry dated before payment clears "paid before
// store entry"; one dated after keeps it; an inspection report fills the missing step; a document for another invoice,
// of the wrong kind or dated before delivery is refused.
import { mismatch, withDocuments, type StepDoc } from "../lib/documents";
import { checkRecords } from "../lib/monitor-rules";
import { purchaseFile } from "../lib/purchase-file";

let bad = 0;
const fail = (m: string) => (bad++, console.log("FAIL", m));
const doc = (o: Partial<StepDoc>): StepDoc => ({ kind: "store_entry", number: "SE-1", date: "2026-11-10", invoiceNo: "INV-S7-22220", orderNo: null, accepted: null, orderId: "PO-P4-033", at: 0, by: "ministry_monitor", ...o });
const ghost = (r = withDocuments([])) => checkRecords(r).some((f) => f.ref === "PO-P4-033" && f.rule === "paid_without_store_entry");

if (!ghost()) fail("planted ghost delivery not flagged without documents");
if (ghost(withDocuments([doc({})]))) fail("store entry before payment did not clear the flag");
if (!ghost(withDocuments([doc({ date: "2026-11-20" })]))) fail("store entry after payment cleared the flag");
const insp = doc({ kind: "inspection", number: "IR-9", date: "2026-12-12", invoiceNo: "INV-S1-70900", orderId: "PO-H1-005", accepted: true });
if (purchaseFile("PO-H1-005", withDocuments([insp]))!.steps.find((s) => s.name === "Inspection")!.state !== "ok") fail("inspection report did not fill the step");
if (!mismatch(doc({ invoiceNo: "INV-X", orderNo: "PO-X" }), "store_entry", "PO-P4-033")) fail("other invoice accepted");
if (!mismatch(doc({ kind: "inspection" }), "store_entry", "PO-P4-033")) fail("wrong kind accepted");
if (!mismatch(doc({ date: "2026-11-01" }), "store_entry", "PO-P4-033")) fail("dated before delivery accepted");
console.log(bad ? `${bad} failed` : "documents: before payment clears, after payment stays, inspection fills its step, wrong ones refused");
process.exit(bad ? 1 : 0);
