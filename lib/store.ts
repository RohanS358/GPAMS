import "server-only"; // Firestore credentials stay on the server
// Storage: Firestore, reached only from the server. On Vercel the service account comes from FIREBASE_SERVICE_ACCOUNT
// (the JSON key as one env value); elsewhere application-default credentials. Security rules deny all browser access.
import { Firestore, FieldValue } from "@google-cloud/firestore";
import type { ReadBill } from "@/lib/read-bill";
import type { Status } from "@/lib/risk";
import type { CaseFile } from "@/lib/case";

export type Mark = "valid" | "explained" | "wrong";
export const MARKS: Mark[] = ["valid", "explained", "wrong"];
export type SavedBill = { id: string; savedAt: number; bill: ReadBill; facilityId?: string };

let db: Firestore | undefined;
const sa = () => (process.env.FIREBASE_SERVICE_ACCOUNT ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) : null);
const store = () => (db ??= new Firestore({
  projectId: sa()?.project_id ?? process.env.GOOGLE_CLOUD_PROJECT,
  ...(sa() && { credentials: { client_email: sa().client_email, private_key: sa().private_key } }),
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
export type SavedCase = CaseFile & { status: "draft" | "approved"; at: number; approvedAt?: number };

export async function saveCase(facilityId: string, c: CaseFile) {
  await store().collection("cases").doc(facilityId).set({ ...c, status: "draft", at: FieldValue.serverTimestamp() });
}

export async function approveCase(facilityId: string): Promise<boolean> {
  const ref = store().collection("cases").doc(facilityId);
  if (!(await ref.get()).exists) return false;
  await ref.update({ status: "approved", approvedAt: FieldValue.serverTimestamp() });
  return true;
}

export async function getCase(facilityId: string): Promise<SavedCase | null> {
  const d = await store().collection("cases").doc(facilityId).get();
  return d.exists ? { ...(d.data() as SavedCase), at: d.get("at")?.toMillis?.() ?? 0, approvedAt: d.get("approvedAt")?.toMillis?.() } : null;
}

/** Role of a Firebase Auth user: the doc users/{uid} = { role }. No doc, no access. */
export async function userRole(uid: string): Promise<string | null> {
  return (await store().collection("users").doc(uid).get()).data()?.role ?? null;
}
