import "server-only";
// Read-only API keys for researchers and journalists. Only a hash is stored; the key is shown once, when made.
import { createHash, randomBytes } from "node:crypto";
import { delDoc, getDoc, listDocs, putDoc } from "@/lib/store";

const hash = (k: string) => createHash("sha256").update(k).digest("hex");
export async function createKey(name: string) {
  const key = `alk_${randomBytes(24).toString("base64url")}`, id = hash(key).slice(0, 32);
  await putDoc("apikeys", id, { name: name.slice(0, 60), last4: key.slice(-4), hash: hash(key), at: Date.now() });
  return key;
}
export const revokeKey = (id: string) => delDoc("apikeys", id);
export const listKeys = async () => (await listDocs("apikeys", 100)).map(({ id, name, last4, at }) => ({ id, name: String(name), last4: String(last4), at: Number(at) }));
/** The key's id if the request carries a valid key (Authorization: Bearer … or x-api-key). */
export async function checkKey(req: Request): Promise<string | null> {
  const k = (req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || req.headers.get("x-api-key") || "").trim();
  if (!k.startsWith("alk_") || k.length > 80) return null;
  const id = hash(k).slice(0, 32), d = await getDoc("apikeys", id);
  return d && d.hash === hash(k) ? id : null;
}
