import { fail, guard, readCapped } from "@/lib/guard";
import { COOKIE, cookieOptions, encode, getSession, ROLES, type Role } from "@/lib/session";
import { cookies } from "next/headers";

const LIMIT = { count: 30, windowMs: 10 * 60 * 1000 };

/** Who is signed in: { role, facilityId } or 401. */
export async function GET() {
  const s = await getSession();
  return s ? Response.json({ role: s.role, facilityId: s.facilityId }) : fail(401, "Not signed in.");
}

/** B-41 demo sign-in. Body: { role }. Sets a signed, http-only cookie. */
export async function POST(req: Request) {
  const blocked = guard(req, "session", LIMIT);
  if (blocked) return blocked;
  const body = await readCapped(req, 256);
  let role: unknown;
  try {
    role = body && body !== "too-big" ? JSON.parse(body.toString("utf8")).role : null;
  } catch {
    role = null;
  }
  if (typeof role !== "string" || !(role in ROLES)) return fail(400, "Pick one of the demo roles.");
  try {
    (await cookies()).set(COOKIE, encode(role as Role), cookieOptions);
  } catch (e) {
    console.error("sign-in failed", e);
    return fail(503, "Sign-in is not available right now.");
  }
  return Response.json({ role, facilityId: ROLES[role as Role].facilityId });
}

/** Sign out. */
export async function DELETE(req: Request) {
  const blocked = guard(req, "session", LIMIT);
  if (blocked) return blocked;
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}
