import { AGENT_PROMPT, codeDraft, describeStep, evidence, problems, type CaseFile, type Draft, type Evidence } from "@/lib/case";
import { KINDS } from "@/lib/documents";
import { ESCALATE } from "@/lib/escalate";
import { agent, type Tool } from "@/lib/gemini";
import { purchaseFile } from "@/lib/purchase-file";
import { fail, guard, readCapped } from "@/lib/guard";
import { checkRecords } from "@/lib/monitor-rules";
import { RECORDS } from "@/lib/records";
import { isOpen, statusKey } from "@/lib/risk";
import { requireRole } from "@/lib/session";
import { approveCase, escalateCase, getCase, listDocuments, listFlagStatus, liveRecords, saveCase } from "@/lib/store";

const ORDER = { type: "object", properties: { order_id: { type: "string", description: "The purchase reference, e.g. PO-H2-014" } }, required: ["order_id"] };
const SUBMIT: Tool = {
  name: "submit_draft", description: "Submit the finished brief and letters. Call once, last.",
  parameters: { type: "object", properties: { brief_en: { type: "string" }, letter_en: { type: "string" }, letter_ne: { type: "string" } }, required: ["brief_en", "letter_en", "letter_ne"] },
};

/** B-79: the tools the case agent may call, limited to this facility. Every result is kept, for the number check. */
function caseTools(facilityId: string, e: Evidence, records: Awaited<ReturnType<typeof liveRecords>>, seen: unknown[]): Tool[] {
  const file = (a: Record<string, unknown>) => {
    const p = typeof a.order_id === "string" ? purchaseFile(a.order_id, records) : null;
    if (!p || p.facility.id !== facilityId) throw new Error("No purchase with that reference at this facility.");
    return p;
  };
  const keep = <T,>(x: T) => (seen.push(x), x);
  return [
    { name: "get_open_flags", description: "The facility's open flags, numbered, with facts, sources and the documents to ask for.", parameters: { type: "object", properties: {} },
      run: () => keep(e) },
    { name: "get_purchase_file", description: "One purchase's records in process order (budget, plan, contract, order, delivery, inspection, store entry, payment), each ok, missing, problem or pending.", parameters: ORDER,
      run: (a) => { const p = file(a); return keep({ order: p.order.id, supplier: p.supplier.name, steps: p.steps.map(({ name, state, date, detail }) => ({ name, state, date, detail })) }); } },
    { name: "get_documents_on_file", description: "Which step records exist for one purchase, and which documents the facility has attached since.", parameters: ORDER,
      run: async (a) => {
        const p = file(a);
        const attached = (await listDocuments().catch(() => [])).filter((d) => d.orderId === p.order.id).map((d) => ({ document: KINDS[d.kind].en, number: d.number, date: d.date }));
        return keep({ order: p.order.id, inspection: p.inspection?.id ?? "missing", storeEntry: p.store?.id ?? "missing", payment: p.payment?.voucherNo ?? "not paid", attached });
      } },
  ];
}

// B-43: the ministry monitor drafts or approves a facility's case file. Body: { facilityId, action: "draft" | "approve" }.
export async function POST(req: Request) {
  const body = await readCapped(req, 512);
  let b: { facilityId?: unknown; action?: unknown; to?: unknown } = {};
  try {
    if (body && body !== "too-big") b = JSON.parse(body.toString("utf8"));
  } catch {}
  // Drafting calls Gemini, so it gets the tighter limit.
  const blocked = guard(req, b.action === "draft" ? "case" : "case-approve", { count: b.action === "draft" ? 5 : 30, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const facilityId = b.facilityId;
  if (typeof facilityId !== "string" || !RECORDS.facilities.some((f) => f.id === facilityId)) return fail(400, "Pick a facility.");
  if (b.action !== "draft" && b.action !== "approve" && b.action !== "escalate") return fail(400, "Draft, approve or escalate.");

  try {
    if (b.action === "escalate") {
      // B-82: only an approved case, and only once the monitor has marked one of its flags valid.
      if (typeof b.to !== "string" || !(b.to in ESCALATE)) return fail(400, "Pick where to send it.");
      const c = await getCase(facilityId), status = await listFlagStatus();
      if (!c || c.status !== "approved") return fail(409, "Approve the case file first.");
      if (!c.keys.some((k) => status[k]?.status === "valid")) return fail(409, "Mark at least one of its flags valid first.");
      await escalateCase(facilityId, b.to);
      return Response.json(await getCase(facilityId));
    }
    if (b.action === "approve") {
      return (await approveCase(facilityId)) ? Response.json(await getCase(facilityId)) : fail(404, "Draft the case file first.");
    }
    const status = await listFlagStatus();
    const records = await liveRecords();
    const flags = checkRecords(records).filter((f) => f.facilityId === facilityId && f.kind === "flag" && isOpen(status[statusKey(f)]?.status));
    if (!flags.length) return fail(409, "This facility has no open flags.");
    const e = evidence(facilityId, flags);
    let draft: Draft | null = null, steps: string[] = [];
    try {
      const seen: unknown[] = [];
      const run = await agent<Draft>(`${AGENT_PROMPT}\n\nFacility: ${e.facility}.`, caseTools(facilityId, e, records, seen), SUBMIT);
      steps = run.steps.map((st) => describeStep(st.tool, st.args));
      // The draft may use any number a tool returned, and no other.
      const why = problems(run.result, { ...e, seen } as Evidence);
      if (why) console.warn("case draft rejected:", why);
      else draft = { brief_en: run.result.brief_en, letter_en: run.result.letter_en, letter_ne: run.result.letter_ne };
    } catch (err) {
      console.warn("case agent unavailable", String(err).slice(0, 200));
    }
    const c: CaseFile = { ...(draft ?? codeDraft(e)), documents: e.documents, source: draft ? "gemini" : "code", keys: flags.map(statusKey), steps: draft ? steps : [] };
    await saveCase(facilityId, c);
    return Response.json(await getCase(facilityId));
  } catch (err) {
    console.error("case failed", err);
    return fail(502, "The case file could not be saved. Try again.");
  }
}
