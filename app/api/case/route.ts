import { codeDraft, evidence, problems, PROMPT, type CaseFile, type Draft } from "@/lib/case";
import { json } from "@/lib/gemini";
import { fail, guard, readCapped } from "@/lib/guard";
import { checkRecords } from "@/lib/monitor-rules";
import { getRecords } from "@/lib/records-store";
import { isOpen, statusKey } from "@/lib/risk";
import { requireRole } from "@/lib/session";
import { approveCase, getCase, listFlagStatus, saveCase } from "@/lib/store";

const SCHEMA = {
  type: "object",
  properties: { brief_en: { type: "string" }, letter_en: { type: "string" }, letter_ne: { type: "string" } },
  required: ["brief_en", "letter_en", "letter_ne"],
};

// B-43: the ministry monitor drafts or approves a facility's case file. Body: { facilityId, action: "draft" | "approve" }.
export async function POST(req: Request) {
  const body = await readCapped(req, 512);
  let b: { facilityId?: unknown; action?: unknown } = {};
  try {
    if (body && body !== "too-big") b = JSON.parse(body.toString("utf8"));
  } catch {}
  // Drafting calls Gemini, so it gets the tighter limit.
  const blocked = guard(req, b.action === "draft" ? "case" : "case-approve", { count: b.action === "draft" ? 5 : 30, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const facilityId = b.facilityId;
  const R = await getRecords();
  if (typeof facilityId !== "string" || !R.facilities.some((f) => f.id === facilityId)) return fail(400, "Pick a facility.");
  if (b.action !== "draft" && b.action !== "approve") return fail(400, "Draft or approve.");

  try {
    if (b.action === "approve") {
      return (await approveCase(facilityId)) ? Response.json(await getCase(facilityId)) : fail(404, "Draft the case file first.");
    }
    const status = await listFlagStatus();
    const flags = checkRecords(R).filter((f) => f.facilityId === facilityId && f.kind === "flag" && isOpen(status[statusKey(f)]?.status));
    if (!flags.length) return fail(409, "This facility has no open flags.");
    const e = evidence(facilityId, flags, R);
    let draft: Draft | null = null;
    try {
      const d = await json<Draft>([{ type: "text", text: `${PROMPT}\n\nEvidence:\n${JSON.stringify(e)}` }], SCHEMA);
      const why = problems(d, e);
      if (why) console.warn("case draft rejected:", why);
      else draft = d;
    } catch (err) {
      console.warn("case draft unavailable", String(err).slice(0, 200));
    }
    const c: CaseFile = { ...(draft ?? codeDraft(e)), documents: e.documents, source: draft ? "gemini" : "code", keys: flags.map(statusKey) };
    await saveCase(facilityId, c);
    return Response.json(await getCase(facilityId));
  } catch (err) {
    console.error("case failed", err);
    return fail(502, "The case file could not be saved. Try again.");
  }
}
