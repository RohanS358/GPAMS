import "server-only";
// B-41: demo role sign-in. There is no real login in the hackathon scope (real sign-in is roadmap), but every desk
// screen and route still checks who is calling: a signed cookie names the role, and the server verifies the signature
// and expiry on each request. The roles are the officials who act at real steps (docs/reference, plan Part 1.4).
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

export type Role = "procurement_officer" | "pharmacy_head" | "ministry_monitor";
export type Session = { role: Role; facilityId: string | null; exp: number };

export const ROLES: Record<Role, { name: string; facilityId: string | null; where: string; does: string }> = {
  procurement_officer: {
    name: "Procurement officer", facilityId: "H1", where: "Sample Regional Hospital",
    does: "Checks each purchase file before recommending payment (DoHS handbook 2079 Ch.1 §2).",
  },
  pharmacy_head: {
    name: "Pharmacy head", facilityId: "H1", where: "Sample Regional Hospital",
    does: "Checks a stock-out against the stock records and answers flags (pharmacy directive 2078 cl. 6).",
  },
  ministry_monitor: {
    name: "Ministry monitor", facilityId: null, where: "MoHP monitoring, all facilities",
    does: "Works the ranked queue across facilities and asks for explanations (MoHP guideline 2081 (ञ)).",
  },
};

const COOKIE = "al_session";
const HOURS = 8;
// In production the secret must be set; without it nobody can sign in. In development a fixed local value is used, so
// pages and routes (which may load this module separately) agree on it.
const DEV_SECRET = createHash("sha256").update(`aushadhilens-dev:${process.cwd()}`).digest();
function secret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
  return DEV_SECRET;
}
const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

export function encode(role: Role, now = Date.now(), facilityId?: string | null): string {
  const body = Buffer.from(JSON.stringify({ role, facilityId: facilityId === undefined ? ROLES[role].facilityId : facilityId, exp: now + HOURS * 36e5 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

/** The session in a cookie value, or null if it is missing, tampered with, expired or names no known role. */
export function decode(value: string | undefined, now = Date.now()): Session | null {
  const [body, mac] = (value ?? "").split(".");
  if (!body || !mac) return null;
  const want = Buffer.from(sign(body)), got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Session;
    return s.exp > now && s.role in ROLES ? s : null;
  } catch {
    return null;
  }
}

export const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: HOURS * 3600 };
export { COOKIE };

export async function getSession(): Promise<Session | null> {
  await connection(); // the expiry check reads the clock: per request, never in a prefetch
  return decode((await cookies()).get(COOKIE)?.value);
}

/** For route handlers: the session if its role may call, otherwise the 401 or 403 response to send. */
export async function requireRole(allowed: Role[]): Promise<Session | Response> {
  const s = await getSession();
  if (!s) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!allowed.includes(s.role)) return Response.json({ error: "Your role can't do this." }, { status: 403 });
  return s;
}

/** May this session see this facility's records? Monitors see all; officers see their own. */
export const canSee = (s: Session, facilityId: string) => s.facilityId === null || s.facilityId === facilityId;
