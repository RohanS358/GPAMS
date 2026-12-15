import { Suspense } from "react";
import Link from "next/link";
import { href, PAGE } from "@/lib/dash";
import { listReports } from "@/lib/reports";
import { monitorOnly, NOT_YOU } from "../guard";
import Art from "@/app/art";
import Triage from "./triage";
import PageHead from "../page-head";

export const metadata = { title: "Citizen reports · AushadhiLens" };
const TYPE: Record<string, string> = { overcharge: "Overcharged", expired: "Expired", buy_outside: "Told to buy outside", no_stock: "No stock", other: "Other" };

async function Body({ searchParams }: { searchParams: Promise<{ page?: string; status?: string }> }) {
  if (!(await monitorOnly())) return <p className="card empty">{NOT_YOU}</p>;
  const q = await searchParams;
  const all = (await listReports().catch(() => [])).filter((r) => !q.status || r.status === q.status);
  const pages = Math.max(1, Math.ceil(all.length / (PAGE * 2))), page = Math.min(pages, Math.max(1, Number(q.page) || 1));
  const rows = all.slice((page - 1) * PAGE * 2, page * PAGE * 2);
  return (
    <>
      <nav className="windows" aria-label="Status">
        {[["", "All"], ["new", "New"], ["looking", "Looking"], ["resolved", "Resolved"], ["dismissed", "Dismissed"]].map(([v, n]) => <Link key={v} href={href("/dashboard/reports", {}, { status: v })} aria-current={(q.status ?? "") === v ? "page" : undefined}>{n}</Link>)}
      </nav>
      {!rows.length ? <div className="card empty dx-empty-art"><Art name="report" size={160} /><p>No reports here.</p></div> : (
        <ol className="bills">{rows.map((r) => (
          <li key={r.id} className="card bill">
            <div className="flag-top"><b>{TYPE[r.type] ?? r.type}</b><span>{r.place || "place not given"}{r.district ? `, ${r.district}` : ""}</span><span className="hint">{new Date(r.at).toISOString().slice(0, 10)}</span>
              {r.amount ? <span className="risk">Rs {r.amount}</span> : null}</div>
            {r.medicine && <p className="hint">Medicine: {r.medicine}</p>}
            <p style={{ whiteSpace: "pre-wrap" }}>{r.text}</p>
            {r.hasPhoto && <p><a className="textlink" href={`/api/reports/photo?id=${r.id}`} target="_blank" rel="noreferrer">View photo</a></p>}
            <Triage id={r.id} status={r.status} />
          </li>))}
        </ol>)}
      {pages > 1 && <nav className="windows" aria-label="Pages">{page > 1 ? <Link href={href("/dashboard/reports", q, { page: String(page - 1) })}>← Previous</Link> : null}<span className="hint">Page {page} of {pages}</span>{page < pages ? <Link href={href("/dashboard/reports", q, { page: String(page + 1) })}>Next →</Link> : null}</nav>}
    </>
  );
}
export default function Page(props: PageProps<"/dashboard/reports">) {
  return <><PageHead href="/dashboard/reports" actions={<Link className="pill ghost" href="/report">Open the public form</Link>} /><Suspense fallback={<p className="hint">Loading…</p>}><Body searchParams={props.searchParams as Promise<{ page?: string; status?: string }>} /></Suspense></>;
}
