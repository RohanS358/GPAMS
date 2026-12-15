import { audit } from "@/lib/audit";
import { fail, guard, readCapped } from "@/lib/guard";
import { getRecords } from "@/lib/records-store";
import { requireRole, ROLES } from "@/lib/session";
import { delDoc, getDoc, putDoc } from "@/lib/store";

// Ministry monitor: make a login for a person at a facility (Firebase Auth account + users/<uid> profile), or take access away.
export async function POST(req: Request) {
  const blocked = guard(req, "users", { count: 30, windowMs: 10 * 60 * 1000 });
  if (blocked) return blocked;
  const s = await requireRole(["ministry_monitor"]);
  if (s instanceof Response) return s;
  const raw = await readCapped(req, 1024);
  let b: { action?: string; email?: string; password?: string; role?: string; facilityId?: string; id?: string } = {};
  try { if (raw && raw !== "too-big") b = JSON.parse(raw.toString("utf8")); } catch {}
  if (b.action === "remove" && typeof b.id === "string") {
    if (!(await getDoc("users", b.id))) return fail(404, "No such user.");
    await delDoc("users", b.id); // no profile, no access; the Firebase account can be deleted in the Firebase console
    await audit(s, "user.remove", b.id);
    return Response.json({ ok: true });
  }
  if (!process.env.FIREBASE_WEB_API_KEY) return fail(400, "Set FIREBASE_WEB_API_KEY first. Accounts are made in Firebase Authentication.");
  if (!b.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) || !b.password || b.password.length < 8) return fail(400, "Enter an email and a password of at least 8 characters.");
  if (!b.role || !(b.role in ROLES)) return fail(400, "Choose a role.");
  let facilityId: string | null = null;
  if (b.role !== "ministry_monitor") {
    facilityId = b.facilityId ?? null;
    if (!facilityId || !(await getRecords()).facilities.some((f) => f.id === facilityId)) return fail(400, "Choose the person's facility.");
  }
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${process.env.FIREBASE_WEB_API_KEY}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: b.email, password: b.password, returnSecureToken: false }),
  }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) return fail(400, /EMAIL_EXISTS/.test(JSON.stringify(d)) ? "That email already has an account." : "Firebase could not make the account. Check that Email/Password sign-in is on.");
  await putDoc("users", d.localId, { email: b.email, role: b.role, facilityId, at: Date.now() });
  await audit(s, "user.create", `${b.email} ${b.role} ${facilityId ?? ""}`);
  return Response.json({ ok: true });
}
