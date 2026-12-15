import "server-only";
// Anonymous public reports (overcharge, expired stock, asked to buy outside, no stock). No name, no contact and no IP is
// stored. The photo lives in its own doc so lists stay small.
import { addDoc, delDoc, getDoc, listDocs, memo, putDoc } from "@/lib/store";

export const REPORT_TYPES = ["overcharge", "expired", "buy_outside", "no_stock", "other"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];
export const REPORT_STATUS = ["new", "looking", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUS)[number];
export type Report = { id: string; at: number; type: ReportType; place: string; district: string; medicine: string; amount?: number; text: string; status: ReportStatus; hasPhoto: boolean };

export async function saveReport(r: Omit<Report, "id" | "at" | "status" | "hasPhoto">, photo?: string) {
  const id = await addDoc("reports", { ...r, at: Date.now(), status: "new", hasPhoto: !!photo });
  if (photo) await putDoc("reportPhotos", id, { photo, at: Date.now() });
  return id;
}
export const listReports = (limit = 300) => memo("reports", `l${limit}`, 30_000, () => listDocs("reports", limit) as Promise<Report[]>);
export async function setReportStatus(id: string, status: ReportStatus) {
  if (!(await getDoc("reports", id))) return false;
  await putDoc("reports", id, { status }, true);
  return true;
}
export const getPhoto = async (id: string) => ((await getDoc("reportPhotos", id))?.photo as string | undefined) ?? null;
export const deleteReport = async (id: string) => { await delDoc("reports", id); await delDoc("reportPhotos", id); };
