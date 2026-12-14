import "server-only"; // Firestore credentials stay on the server
// B-18 storage: Firestore in GOOGLE_CLOUD_PROJECT, reached only from the server (signed in as the service account on
// Cloud Run, or the gcloud login locally). Security rules deny all browser access.
import { Firestore, FieldValue } from "@google-cloud/firestore";
import type { ReadBill } from "@/lib/read-bill";
import type { Status } from "@/lib/risk";
import type { CaseFile } from "@/lib/case";
import { withDocuments, type StepDoc } from "@/lib/documents";

export type Mark = "valid" | "explained" | "wrong";
export const MARKS: Mark[] = ["valid", "explained", "wrong"];
export type SavedBill = { id: string; savedAt: number; bill: ReadBill; facilityId?: string };

let db: Firestore | undefined;
const store = () => (db ??= new Firestore({
  projectId: process.env.GOOGLE_CLOUD_PROJECT,
  databaseId: process.env.FIRESTORE_DATABASE || "(default)",
  ignoreUndefinedProperties: true,
}));

/** facilityId: set when a signed-in officer or pharmacy head saves the bill, so it joins their facility's desk (B-44). */
export async function saveBill(bill: ReadBill, facilityId?: string): Promise<string> {
  const ref = await store().collection("bills").add({ bill, facilityId, savedAt: FieldValue.serverTimestamp() });
  return ref.id;
}

export async function listBills(): Promise<SavedBill[]> {
  const snap = await store().collection("bills").orderBy("savedAt", "desc").limit(500).get();
  return snap.docs.map((d) => ({ id: d.id, savedAt: d.get("savedAt")?.toMillis?.() ?? 0, bill: d.get("bill") as ReadBill, facilityId: d.get("facilityId") }));
}

/** The key of one flag: bill, line and rule. The same flag keeps its mark across reloads and new bills. */
export const flagKey = (billId: string, line: number, rule: string) => `${billId}_${line}_${rule}`;

export async function setMark(key: string, mark: Mark | null) {
  const ref = store().collection("reviews").doc(key);
  await (mark ? ref.set({ mark, at: FieldValue.serverTimestamp() }) : ref.delete());
}

export async function listMarks(): Promise<Record<string, Mark>> {
  const snap = await store().collection("reviews").get();
  return Object.fromEntries(snap.docs.map((d) => [d.id, d.get("mark") as Mark]));
}

export async function billExists(id: string) {
  return (await store().collection("bills").doc(id).get()).exists;
}

/** B-39: one stock-out check and its answer, so monitors can see the pattern across facilities. */
export type StockoutLog = { facilityId: string; item: string; answer: string; role: string; at: number };

export async function logStockout(e: Omit<StockoutLog, "at">) {
  await store().collection("stockouts").add({ ...e, at: FieldValue.serverTimestamp() });
}

export async function listStockouts(facilityId: string | null, limit = 20): Promise<StockoutLog[]> {
  const q = store().collection("stockouts").orderBy("at", "desc").limit(200);
  const snap = await q.get();
  return snap.docs.map((d) => ({ ...(d.data() as StockoutLog), at: d.get("at")?.toMillis?.() ?? 0 }))
    .filter((e) => !facilityId || e.facilityId === facilityId).slice(0, limit);
}

/** B-40: a record flag's status. The facility answers (with a note); the monitor marks valid, explained or wrong. */
export type FlagStatus = { status: Status; note?: string; by: string; at: number };

export async function setFlagStatus(key: string, s: Omit<FlagStatus, "at"> | null) {
  const ref = store().collection("flagStatus").doc(key);
  await (s ? ref.set({ ...s, at: FieldValue.serverTimestamp() }, { merge: true }) : ref.delete());
}

export async function listFlagStatus(): Promise<Record<string, FlagStatus>> {
  const snap = await store().collection("flagStatus").get();
  return Object.fromEntries(snap.docs.map((d) => [d.id, { ...(d.data() as FlagStatus), at: d.get("at")?.toMillis?.() ?? 0 }]));
}

/** B-43: one facility's case file. Drafted, then approved by the monitor; never sent automatically. */
export type SavedCase = CaseFile & { status: "draft" | "approved"; at: number; approvedAt?: number; escalated?: { to: string; at: number } };

export async function saveCase(facilityId: string, c: CaseFile) {
  await store().collection("cases").doc(facilityId).set({ ...c, status: "draft", at: FieldValue.serverTimestamp() });
}

export async function approveCase(facilityId: string): Promise<boolean> {
  const ref = store().collection("cases").doc(facilityId);
  if (!(await ref.get()).exists) return false;
  await ref.update({ status: "approved", approvedAt: FieldValue.serverTimestamp() });
  return true;
}

/** B-82: record that an approved case went on to another body. Nothing is sent from here. */
export async function escalateCase(facilityId: string, to: string): Promise<boolean> {
  const ref = store().collection("cases").doc(facilityId);
  const d = await ref.get();
  if (!d.exists || d.get("status") !== "approved") return false;
  await ref.update({ escalated: { to, at: Date.now() } });
  return true;
}

export async function getCase(facilityId: string): Promise<SavedCase | null> {
  const d = await store().collection("cases").doc(facilityId).get();
  return d.exists ? { ...(d.data() as SavedCase), at: d.get("at")?.toMillis?.() ?? 0, approvedAt: d.get("approvedAt")?.toMillis?.() } : null;
}

// B-80: documents a facility attached to a purchase step, one per step (a new one replaces the last).
export async function saveDocument(d: StepDoc) {
  await store().collection("documents").doc(`${d.orderId}_${d.kind}`).set(d);
}
export async function listDocuments(): Promise<StepDoc[]> {
  const snap = await store().collection("documents").limit(500).get();
  return snap.docs.map((x) => x.data() as StepDoc);
}
/** The records with every attached document filed in. Without Firestore, the sample records as they are. */
export async function liveRecords() {
  return withDocuments(await listDocuments().catch(() => []));
}
export async function removeDocument(orderId: string, kind: string) {
  await store().collection("documents").doc(`${orderId}_${kind}`).delete();
}
