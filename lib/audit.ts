import "server-only";
// Who did what, kept for the monitor to read (Dashboard → Audit). Never throws: a failed log must not block the action.
import { addDoc, listDocs } from "@/lib/store";
import type { Session } from "@/lib/session";

export type AuditRow = { id: string; at: number; role: string; facilityId: string | null; action: string; detail: string };

export async function audit(s: Pick<Session, "role" | "facilityId"> | null, action: string, detail = "") {
  try {
    await addDoc("audit", { at: Date.now(), role: s?.role ?? "public", facilityId: s?.facilityId ?? null, action, detail: detail.slice(0, 300) });
  } catch (e) {
    console.error("audit failed", e);
  }
}
export const listAudit = (limit = 200) => listDocs("audit", limit) as Promise<AuditRow[]>;
