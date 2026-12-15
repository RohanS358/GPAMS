import "server-only";
// Recall alerts. A person leaves a phone or email and the medicines they use; when a new DDA recall notice names one of
// them, we send a message through ALERT_WEBHOOK_URL (any SMS/email bridge: it receives { to, text }). With no webhook set,
// messages wait in the `outbox` collection so nothing is lost. Each message carries a one-tap stop link.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { addDoc, delDoc, getDoc, listDocs, putDoc } from "@/lib/store";
import type { Recall } from "@/lib/refdata";

const secret = () => process.env.SESSION_SECRET || "aushadhilens-dev";
const idOf = (contact: string) => createHash("sha256").update(contact.trim().toLowerCase()).digest("hex").slice(0, 16);
const tokenOf = (id: string) => createHmac("sha256", secret()).update(`unsub:${id}`).digest("base64url").slice(0, 22);
const site = () => process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const validContact = (c: string) => /^\+?\d[\d\s-]{6,14}$/.test(c.trim()) || /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(c.trim());

export async function subscribe(contact: string, terms: string[]) {
  const id = idOf(contact);
  await putDoc("subs", id, { contact: contact.trim(), terms: terms.slice(0, 20), at: Date.now() });
  return id;
}
export async function unsubscribe(id: string, token: string) {
  const a = Buffer.from(tokenOf(id)), b = Buffer.from(token);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  await delDoc("subs", id);
  return true;
}

/** Send one message: through the webhook if set, else leave it in the outbox. Returns true if it went out. */
export async function send(to: string, text: string): Promise<boolean> {
  const url = process.env.ALERT_WEBHOOK_URL;
  if (url) {
    const ok = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to, text }), signal: AbortSignal.timeout(8000) }).then((r) => r.ok).catch(() => false);
    if (ok) return true;
  }
  await addDoc("outbox", { to, text, at: Date.now(), status: "queued" });
  return false;
}

/** Tell each subscriber whose medicines a new recall names. */
export async function notifyRecalls(fresh: Recall[]) {
  if (!fresh.length) return 0;
  const subs = (await listDocs("subs", 5000)) as unknown as { id: string; contact: string; terms: string[] }[];
  let n = 0;
  for (const s of subs) for (const r of fresh) {
    const hay = `${r.product} ${r.generic}`.toLowerCase();
    if (!s.terms.some((t) => t.trim().length >= 3 && hay.includes(t.trim().toLowerCase()))) continue;
    await send(s.contact, `AushadhiLens recall notice: ${r.product}, batch ${r.batch}: ${r.reason}. Check your pack. Stop alerts: ${site()}/alerts?off=${s.id}.${tokenOf(s.id)}`);
    n++;
  }
  return n;
}
export const outboxSize = async () => (await listDocs("outbox", 500)).length;
export { getDoc };
