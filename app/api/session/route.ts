import { fail, guard, readCapped } from "@/lib/guard";
import { COOKIE, cookieOptions, encode, getSession, ROLES, type Role } from "@/lib/session";
import { userProfile } from "@/lib/store";
import { audit } from "@/lib/audit";
import { cookies } from "next/headers";

const LIMIT = { count: 30, windowMs: 10 * 60 * 1000 };

/** Who is signed in: { role, facilityId } or 401. */
export async function GET() {
  const s = await getSession();
  return s ? Response.json({ role: s.role, facilityId: s.facilityId }) : fail(401, "Not signed in.");
}

/** Sign in. Body: { email, password } (Firebase Auth, role from users/{uid}) or, unless DEMO_LOGIN=0, the demo { role }. */
export async function POST(req: Request) {
  const blocked = guard(req, "session", LIMIT);
  if (blocked) return blocked;
  const body = await readCapped(req, 512);
  let b: { email?: unknown; password?: unknown; role?: unknown } = {};
  try {
    if (body && body !== "too-big") b = JSON.parse(body.toString("utf8"));
  } catch {}
  let role: unknown = null;
  let facilityId: string | null | undefined;
  if (process.env.DEMO_LOGIN !== "0" && typeof b.role === "string") role = b.role;
  else if (typeof b.email === "string" && typeof b.password === "string") {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${process.env.FIREBASE_WEB_API_KEY}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: b.email, password: b.password, returnSecureToken: false }),
    }).catch(() => null);
    if (!r?.ok) return fail(401, "Wrong email or password.");
    const p = await userProfile((await r.json()).localId).catch(() => null);
    role = p?.role ?? null;
    facilityId = p?.facilityId ?? null;
  }
  if (typeof role !== "string" || !(role in ROLES)) return fail(401, "Sign-in failed.");
  try {
    (await cookies()).set(COOKIE, encode(role as Role, Date.now(), facilityId), cookieOptions);
    await audit({ role: role as Role, facilityId: facilityId ?? null }, "login", process.env.DEMO_LOGIN !== "0" && !b.email ? "demo" : "account");
  } catch (e) {
    console.error("sign-in failed", e);
    return fail(503, "Sign-in is not available right now.");
  }
  return Response.json({ role, facilityId: facilityId === undefined ? ROLES[role as Role].facilityId : facilityId });
}

/** Sign out. */
export async function DELETE(req: Request) {
  const blocked = guard(req, "session", LIMIT);
  if (blocked) return blocked;
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}
