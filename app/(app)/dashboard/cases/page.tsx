import { Suspense } from "react";
import PageHead from "../page-head";
import Link from "next/link";
import { getRecords } from "@/lib/records-store";
import { listCases } from "@/lib/store";
import { monitorOnly, NOT_YOU } from "../guard";
import Art from "@/app/art";
import Steps from "./steps";

export const metadata = { title: "Cases · AushadhiLens" };
const day = (t?: number) => (t ? new Date(t).toISOString().slice(0, 10) : "—");

async function Body() {
  if (!(await monitorOnly())) return <p className="card empty">{NOT_YOU}</p>;
  const [cases, r] = await Promise.all([listCases().catch(() => []), getRecords()]);
  const name = new Map(r.facilities.map((f) => [f.id, f.name]));
  if (!cases.length) return <div className="card empty dx-empty-art"><Art name="team" size={170} /><p>No case files yet. Open a facility on the <Link href="/desk">Desk</Link> and draft one.</p></div>;
  const now = Date.now();
  return (
    <section className="card insights"><div className="scroll"><table>
      <caption className="hint">Each request for explanation, from draft to closed. Sending starts a 15-day clock.</caption>
      <thead><tr><th>Facility</th><th>Stage</th><th>Sent</th><th>Reply due</th><th>Reply</th><th></th></tr></thead>
      <tbody>{cases.map((c) => {
        const overdue = c.status === "sent" && c.dueAt && c.dueAt < now;
        return (
          <tr key={c.id}>
            <td><Link href={`/desk/${c.id}`}>{name.get(c.id) ?? c.id}</Link> · <Link href={`/desk/${c.id}/pack`}>case pack</Link></td>
            <td>{c.status}{overdue ? <b className="risk"> overdue</b> : null}</td><td>{day(c.sentAt)}</td><td>{day(c.dueAt)}</td><td>{c.response ?? ""}</td>
            <td><Steps facilityId={c.id} status={c.status} /></td>
          </tr>);
      })}</tbody>
    </table></div></section>
  );
}
export default function Page() { return <><PageHead href="/dashboard/cases" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>; }
