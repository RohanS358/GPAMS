import "server-only";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

/** For monitor-only dashboard pages: sign in required, and only the ministry monitor passes. Returns the session, or null for others. */
export async function monitorOnly() {
  await connection();
  const s = await getSession();
  if (!s) redirect("/check?signin=1");
  return s.role === "ministry_monitor" ? s : null;
}
export const NOT_YOU = "This section is for the ministry monitor.";
