import "server-only"; // Firestore credentials stay on the server
// Storage behind one tiny interface (put/get/del/add/list/all). Firestore when FIREBASE_SERVICE_ACCOUNT (Vercel) or
// GOOGLE_CLOUD_PROJECT is set; otherwise a JSON file, so the app runs with zero setup for a demo or on a laptop
// (on Vercel that file is /tmp: it forgets on cold start, so set Firebase for real data).
import { Firestore } from "@google-cloud/firestore";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { ReadBill } from "@/lib/read-bill";
import type { Status } from "@/lib/risk";
import type { CaseFile } from "@/lib/case";

type Doc = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const sa = () => (process.env.FIREBASE_SERVICE_ACCOUNT ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) : null);
export const usingFirestore = !!(process.env.FIREBASE_SERVICE_ACCOUNT || process.env.GOOGLE_CLOUD_PROJECT);

let fdb: Firestore | undefined;
const fire = () => (fdb ??= new Firestore({
  projectId: sa()?.project_id ?? process.env.GOOGLE_CLOUD_PROJECT,
  ...(sa() && { credentials: { client_email: sa().client_email, private_key: sa().private_key } }),
  databaseId: process.env.FIRESTORE_DATABASE || "(default)",
  ignoreUndefinedProperties: true,
}));

const FILE = path.join(process.env.VERCEL ? os.tmpdir() : path.join(process.cwd(), ".data"), "db.json");
type Disk = Record<string, Record<string, Doc>>;
const load = (): Disk => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return {}; } };
const save = (d: Disk) => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(d)); };
const clean = (o: Doc) => JSON.parse(JSON.stringify(o)) as Doc; // drops undefined

async function put(col: string, id: string, data: Doc, merge = false) {
  bust(col);
  if (usingFirestore) return void (await fire().collection(col).doc(id).set(clean(data), { merge }));
  const d = load();
  (d[col] ??= {})[id] = merge ? { ...d[col][id], ...clean(data) } : clean(data);
  save(d);
}
async function get(col: string, id: string): Promise<Doc | null> {
  if (usingFirestore) { const s = await fire().collection(col).doc(id).get(); return s.exists ? (s.data() as Doc) : null; }
  return load()[col]?.[id] ?? null;
}
async function del(col: string, id: string) {
  bust(col);
  if (usingFirestore) return void (await fire().collection(col).doc(id).delete());
  const d = load();
  if (d[col]) delete d[col][id];
  save(d);
}
async function add(col: string, data: Doc): Promise<string> {
  const id = usingFirestore ? fire().collection(col).doc().id : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  await put(col, id, data);
  return id;
}
/** Newest first by `at`, at most `limit` (Firestore: one indexed read, never a scan). */
async function list(col: string, limit: number): Promise<(Doc & { id: string })[]> {
  if (usingFirestore) {
    const s = await fire().collection(col).orderBy("at", "desc").limit(limit).get();
    return s.docs.map((x) => ({ id: x.id, ...(x.data() as Doc) }));
  }
  return Object.entries(load()[col] ?? {}).map(([id, v]): Doc & { id: string } => ({ id, ...v })).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).slice(0, limit);
}

// Per-instance read cache: a dashboard load costs a read per document, so repeat loads inside a few seconds reuse it.
const cache = new Map<string, { t: number; v: unknown }>();
const bust = (col: string) => { for (const k of cache.keys()) if (k.startsWith(col + ":")) cache.delete(k); };
async function memo<T>(col: string, key: string, ttl: number, f: () => Promise<T>): Promise<T> {
  const k = `${col}:${key}`, hit = cache.get(k);
  if (hit && performance.now() - hit.t < ttl) return hit.v as T;
  const v = await f();
  cache.set(k, { t: performance.now(), v });
  return v;
}

export type Mark = "valid" | "explained" | "wrong";
export const MARKS: Mark[] = ["valid", "explained", "wrong"];
export type SavedBill = { id: string; savedAt: number; bill: ReadBill; facilityId?: string };

/** facilityId: set when a signed-in officer or pharmacy head saves the bill, so it joins their facility's desk (B-44). */
export async function saveBill(bill: ReadBill, facilityId?: string): Promise<string> {
  const now = Date.now();
  return add("bills", { bill, facilityId, at: now, savedAt: now });
}

/** The newest `limit` bills. Split-purchase checks need bills side by side, so rules run on this window. */
export const listBills = (limit = 500): Promise<SavedBill[]> => memo("bills", `l${limit}`, 30_000, async () =>
  (await list("bills", limit)).map((d) => ({ id: d.id, savedAt: d.at ?? 0, bill: d.bill as ReadBill, facilityId: d.facilityId })));

/** The key of one flag: bill, line and rule. The same flag keeps its mark across reloads and new bills. */
export const flagKey = (billId: string, line: number, rule: string) => `${billId}_${line}_${rule}`;

export async function setMark(key: string, mark: Mark | null) {
  await (mark ? put("reviews", key, { mark, at: Date.now() }) : del("reviews", key));
}
export const listMarks = (): Promise<Record<string, Mark>> => memo("reviews", "all", 60_000, async () =>
  Object.fromEntries((await list("reviews", 5000)).map((d) => [d.id, d.mark as Mark])));

export async function billExists(id: string) {
  return !!(await get("bills", id));
}

/** B-39: one stock-out check and its answer, so monitors can see the pattern across facilities. */
export type StockoutLog = { facilityId: string; item: string; answer: string; role: string; at: number };

export async function logStockout(e: Omit<StockoutLog, "at">) {
  await add("stockouts", { ...e, at: Date.now() });
}
export async function listStockouts(facilityId: string | null, limit = 20): Promise<StockoutLog[]> {
  return (await memo("stockouts", "l200", 30_000, () => list("stockouts", 200)) as unknown as StockoutLog[])
    .filter((e) => !facilityId || e.facilityId === facilityId).slice(0, limit);
}

/** B-40: a record flag's status. The facility answers (with a note); the monitor marks valid, explained or wrong. */
export type FlagStatus = { status: Status; note?: string; by: string; at: number };

export async function setFlagStatus(key: string, s: Omit<FlagStatus, "at"> | null) {
  await (s ? put("flagStatus", key, { ...s, at: Date.now() }, true) : del("flagStatus", key));
}
export const listFlagStatus = (): Promise<Record<string, FlagStatus>> => memo("flagStatus", "all", 60_000, async () =>
  Object.fromEntries((await list("flagStatus", 5000)).map(({ id, ...v }) => [id, v as FlagStatus])));

/** B-43: one facility's case file. Drafted, then approved by the monitor; never sent automatically. */
export type CaseStatus = "draft" | "approved" | "sent" | "responded" | "closed";
export type SavedCase = CaseFile & { status: CaseStatus; at: number; approvedAt?: number; sentAt?: number; dueAt?: number; response?: string; closedAt?: number };

export async function saveCase(facilityId: string, c: CaseFile) {
  await put("cases", facilityId, { ...c, status: "draft", at: Date.now() });
}
export async function approveCase(facilityId: string): Promise<boolean> {
  if (!(await get("cases", facilityId))) return false;
  await put("cases", facilityId, { status: "approved", approvedAt: Date.now() }, true);
  return true;
}
const NEXT: Record<string, CaseStatus[]> = { send: ["approved"], respond: ["sent"], close: ["sent", "responded"] };
/** Move a case along after approval: send (starts the clock), respond (note), close. Returns false if the step is not allowed now. */
export async function advanceCase(facilityId: string, step: "send" | "respond" | "close", note?: string, dueDays = 15): Promise<boolean> {
  const c = await get("cases", facilityId);
  if (!c || !NEXT[step].includes(c.status)) return false;
  const now = Date.now();
  await put("cases", facilityId, step === "send" ? { status: "sent", sentAt: now, dueAt: now + dueDays * 864e5 } : step === "respond" ? { status: "responded", response: (note ?? "").slice(0, 2000) } : { status: "closed", closedAt: now }, true);
  return true;
}
export const listCases = () => list("cases", 300).then((x) => x as unknown as (SavedCase & { id: string })[]);

export async function getCase(facilityId: string): Promise<SavedCase | null> {
  return (await get("cases", facilityId)) as SavedCase | null;
}

/** A Firebase Auth user's profile: the doc users/{uid} = { role, facilityId }. No doc, no access. */
export async function userProfile(uid: string): Promise<{ role: string; facilityId: string | null } | null> {
  const d = await get("users", uid);
  return d?.role ? { role: d.role, facilityId: d.facilityId ?? null } : null;
}

export { get as getDoc, put as putDoc, del as delDoc, add as addDoc, list as listDocs, memo };

/** Small settings docs (settings/gemini …). Not cached: they are read rarely and must show a change at once. */
export const getSetting = (name: string) => get("settings", name);
export const setSetting = (name: string, data: Doc) => put("settings", name, { ...data, at: Date.now() });
