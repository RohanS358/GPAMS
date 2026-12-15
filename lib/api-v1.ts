import "server-only";
import { checkKey } from "@/lib/apikeys";
import { fail, guard } from "@/lib/guard";

/** Shared front of the /api/v1 routes: key check and a per-key rate limit. Returns the key id, or the response to send. */
export async function gate(req: Request): Promise<string | Response> {
  const id = await checkKey(req);
  if (!id) return fail(401, "Send a valid API key as `Authorization: Bearer alk_…`.");
  return guard(req, `v1:${id}`, { count: 60, windowMs: 10 * 60 * 1000 }) ?? id;
}
export const json = (data: unknown) => Response.json(data, { headers: { "cache-control": "private, max-age=60", vary: "authorization, x-api-key" } });
