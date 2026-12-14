// B-79 live try: `GOOGLE_CLOUD_PROJECT=<id> npx tsx scripts/try_case_agent.ts H2`. Runs the case agent with the same
// tools as /api/case (without attached documents) and prints its steps and whether the draft passes the check.
import { AGENT_PROMPT, describeStep, evidence, problems, type Draft, type Evidence } from "../lib/case";
import { agent, type Tool } from "../lib/gemini";
import { checkRecords } from "../lib/monitor-rules";
import { purchaseFile } from "../lib/purchase-file";

const fac = process.argv[2] ?? "H2";
const flags = checkRecords().filter((f) => f.facilityId === fac && f.kind === "flag");
const e = evidence(fac, flags), seen: unknown[] = [];
const keep = <T,>(x: T) => (seen.push(x), x);
const file = (a: Record<string, unknown>) => { const p = purchaseFile(String(a.order_id)); if (!p || p.facility.id !== fac) throw new Error("No purchase with that reference at this facility."); return p; };
const ORDER = { type: "object", properties: { order_id: { type: "string" } }, required: ["order_id"] };
const tools: Tool[] = [
  { name: "get_open_flags", description: "The facility's open flags.", parameters: { type: "object", properties: {} }, run: () => keep(e) },
  { name: "get_purchase_file", description: "One purchase's records in process order.", parameters: ORDER, run: (a) => { const p = file(a); return keep({ order: p.order.id, steps: p.steps }); } },
  { name: "get_documents_on_file", description: "Which step records exist for one purchase.", parameters: ORDER, run: (a) => { const p = file(a); return keep({ order: p.order.id, inspection: p.inspection?.id ?? "missing", storeEntry: p.store?.id ?? "missing", attached: [] }); } },
];
(async () => {
const t = Date.now();
const run = await agent<Draft>(`${AGENT_PROMPT}\n\nFacility: ${e.facility}.`, tools, { name: "submit_draft", description: "Submit the finished brief and letters.", parameters: { type: "object", properties: { brief_en: { type: "string" }, letter_en: { type: "string" }, letter_ne: { type: "string" } }, required: ["brief_en", "letter_en", "letter_ne"] } });
console.log(run.steps.map((s) => "- " + describeStep(s.tool, s.args)).join("\n"));
console.log(`${((Date.now() - t) / 1000).toFixed(0)} s; check: ${problems(run.result, { ...e, seen } as Evidence) ?? "passes"}`);
console.log(run.result.brief_en);
})();
