import { Suspense } from "react";
import PageHead from "../page-head";
import { listAudit } from "@/lib/audit";
import { monitorOnly, NOT_YOU } from "../guard";

export const metadata = { title: "Audit · AushadhiLens" };

async function Body() {
  if (!(await monitorOnly())) return <p className="card empty">{NOT_YOU}</p>;
  const rows = await listAudit(200).catch(() => []);
  return (
    <section className="card insights"><div className="scroll"><table>
      <caption className="hint">The last 200 actions: who did what, and when (UTC). Not editable.</caption>
      <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}><td>{new Date(r.at).toISOString().slice(0, 16).replace("T", " ")}</td><td>{r.role}{r.facilityId ? ` (${r.facilityId})` : ""}</td><td>{r.action}</td><td>{r.detail}</td></tr>)}
        {!rows.length && <tr><td colSpan={4} className="hint">Nothing recorded yet.</td></tr>}</tbody>
    </table></div></section>
  );
}
export default function Page() { return <><PageHead href="/dashboard/audit" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>; }
