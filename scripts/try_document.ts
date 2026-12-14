// B-80 live try: `GOOGLE_CLOUD_PROJECT=<id> npx tsx scripts/try_document.ts`. Gemini reads both sample documents with
// the route's prompt and schema; prints what it read and whether code would file it. Writes nothing.
import { readFileSync } from "node:fs";
import { DOC_PROMPT, DOC_SCHEMA, mismatch, withDocuments, type DocKind, type DocRead } from "../lib/documents";
import { json } from "../lib/gemini";
import { checkRecords } from "../lib/monitor-rules";

const SAMPLES: [string, DocKind, string][] = [["PO-P4-033", "store_entry", "public/sample-docs/PO-P4-033-store-entry.png"], ["PO-H1-005", "inspection", "public/sample-docs/PO-H1-005-inspection.png"]];
(async () => {
  for (const [orderId, kind, path] of SAMPLES) {
    const t = Date.now();
    const read = await json<DocRead>([{ type: "image", data: readFileSync(path).toString("base64"), mime_type: "image/png" }, { type: "text", text: DOC_PROMPT }], DOC_SCHEMA);
    const why = mismatch(read, kind, orderId);
    const after = checkRecords(withDocuments(why ? [] : [{ ...read, kind, orderId, at: 0, by: "test" }])).filter((f) => f.ref === orderId).map((f) => f.rule);
    console.log(`${orderId} ${kind} ${((Date.now() - t) / 1000).toFixed(0)} s:`, JSON.stringify(read), why ?? "filed", "→ flags now:", after.join(", ") || "none");
  }
})();
