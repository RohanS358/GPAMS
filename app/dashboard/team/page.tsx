import { Suspense } from "react";
import PageHead from "../page-head";
import { getRecords } from "@/lib/records-store";
import { listDocs } from "@/lib/store";
import { monitorOnly, NOT_YOU } from "../guard";
import Users from "./users";

export const metadata = { title: "Team · AushadhiLens" };

async function Body() {
  if (!(await monitorOnly())) return <p className="card empty">{NOT_YOU}</p>;
  const [r, users] = await Promise.all([getRecords(), listDocs("users", 500)]);
  return <Users facilities={r.facilities.map((f) => ({ id: f.id, name: f.name }))} users={users.map((u) => ({ id: u.id, email: String(u.email ?? ""), role: String(u.role), facilityId: (u.facilityId as string) ?? null }))} canCreate={!!process.env.FIREBASE_WEB_API_KEY} />;
}
export default function Page() { return <><PageHead href="/dashboard/team" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>; }
