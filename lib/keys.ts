import "server-only";
// Gemini keys managed from the dashboard (Settings). Stored in settings/gemini, encrypted with AES-256-GCM under a key
// derived from SESSION_SECRET, so a copy of the database alone does not reveal them. Env GEMINI_API_KEYS still works
// as the fallback. Order = the order tried.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { getSetting, setSetting } from "@/lib/store";

type Row = { id: string; enc: string; last4: string; label: string; addedAt: number };
const k = () => createHash("sha256").update(process.env.SESSION_SECRET || `aushadhilens-dev:${process.cwd()}`).digest();

function seal(t: string) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", k(), iv);
  const body = Buffer.concat([c.update(t, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
function open(s: string): string | null {
  try {
    const b = Buffer.from(s, "base64"), d = createDecipheriv("aes-256-gcm", k(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return null; // SESSION_SECRET changed: the key must be added again
  }
}
const rows = async (): Promise<Row[]> => ((await getSetting("gemini"))?.keys as Row[]) ?? [];

/** Keys in the order to try: dashboard keys first, then env. */
export async function geminiKeys(): Promise<string[]> {
  const env = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || "").split(",").map((x) => x.trim()).filter(Boolean);
  return [...(await rows()).map((r) => open(r.enc)).filter((x): x is string => !!x), ...env];
}
/** What the Settings page may show: never the key itself. */
export async function keyInfo() {
  return { keys: (await rows()).map(({ id, last4, label, addedAt }) => ({ id, last4, label, addedAt })), env: !!(process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY) };
}
export async function addKey(key: string, label: string) {
  const r = await rows();
  await setSetting("gemini", { keys: [...r, { id: randomBytes(6).toString("hex"), enc: seal(key), last4: key.slice(-4), label: label.slice(0, 40), addedAt: Date.now() }] });
}
export async function removeKey(id: string) {
  await setSetting("gemini", { keys: (await rows()).filter((r) => r.id !== id) });
}
/** Move a key to the front so it is tried first. */
export async function primeKey(id: string) {
  const r = await rows();
  await setSetting("gemini", { keys: [...r.filter((x) => x.id === id), ...r.filter((x) => x.id !== id)] });
}
export async function keyById(id: string) {
  const r = (await rows()).find((x) => x.id === id);
  return r ? open(r.enc) : null;
}
