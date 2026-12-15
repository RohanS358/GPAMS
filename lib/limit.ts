import "server-only";
// Keeps Gemini calls from piling up: identical uploads share one call (and its answer for 15 minutes), and at most
// `MAX` run at once on an instance. A request past the waiting line is told to try again, instead of queueing forever.
import { createHash } from "node:crypto";

const MAX = 4, QUEUE = 12, TTL = 15 * 60_000, KEEP = 30;
let running = 0;
const waiting: (() => void)[] = [];
const done = new Map<string, { at: number; p: Promise<unknown> }>();

async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= MAX) {
    if (waiting.length >= QUEUE) throw Object.assign(new Error("busy"), { busy: true });
    await new Promise<void>((go) => waiting.push(go));
  }
  running++;
  try { return await fn(); } finally { running--; waiting.shift()?.(); }
}

/** Run `fn` once per distinct input: the same bytes within 15 minutes get the first call's answer. Failures are not kept. */
export function once<T>(data: Buffer, fn: () => Promise<T>): Promise<T> {
  const key = createHash("sha256").update(data).digest("hex"), now = Date.now(), hit = done.get(key);
  if (hit && now - hit.at < TTL) return hit.p as Promise<T>;
  const p = slot(fn);
  done.set(key, { at: now, p });
  p.catch(() => done.delete(key));
  for (const [k, v] of done) if (done.size > KEEP || now - v.at > TTL) done.delete(k); // oldest first (Map keeps insertion order)
  return p;
}
