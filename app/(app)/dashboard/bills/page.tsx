import { Suspense } from "react";
import Link from "next/link";
import { href, keyOf, loadBoard, PAGE, reason, RULE_IDS, rs, TITLES } from "@/lib/dash";
import Art from "@/app/art";
import Review from "../review";
import PageHead from "../page-head";

export const metadata = { title: "Bills and flags · AushadhiLens" };
type Q = { page?: string; rule?: string; mark?: string; q?: string };
const MARKS = ["unreviewed", "valid", "explained", "wrong"];

// Bills with their flags, 10 to a page, filtered by rule, review state or supplier. All in the URL, so a view can be shared.
async function Bills({ searchParams }: { searchParams: Promise<Q> }) {
  const q = await searchParams;
  const b = await loadBoard();
  const needle = q.q?.trim().toLowerCase();
  const rows = b.rows
    .map((r) => ({ ...r, flags: r.flags.filter((f) => (!q.rule || f.rule === q.rule) && (!q.mark || (b.markOf(r.id, f) ?? "unreviewed") === q.mark)) }))
    .filter((r) => (q.rule || q.mark ? r.flags.length : true) && (!needle || (r.bill.supplier.value ?? "").toLowerCase().includes(needle)));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const page = Math.min(pages, Math.max(1, Number(q.page) || 1));
  const show = rows.slice((page - 1) * PAGE, page * PAGE);
  const link = (over: Record<string, string | undefined>) => href("/dashboard/bills", q, over);
  return (
    <>
      <form className="card pane" method="get" action="/dashboard/bills" role="search" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
        <label>Supplier<br /><input name="q" defaultValue={q.q ?? ""} placeholder="Search" /></label>
        <label>Flag<br /><select name="rule" defaultValue={q.rule ?? ""}><option value="">All</option>{RULE_IDS.map((r) => <option key={r} value={r}>{TITLES[r].en}</option>)}</select></label>
        <label>Review<br /><select name="mark" defaultValue={q.mark ?? ""}><option value="">All</option>{MARKS.map((m) => <option key={m}>{m}</option>)}</select></label>
        <button className="pill">Apply</button>
        {(q.q || q.rule || q.mark) && <Link className="textlink" href="/dashboard/bills">Clear</Link>}
      </form>
      <p className="hint" role="status">{rows.length} bill{rows.length === 1 ? "" : "s"} · page {page} of {pages}</p>
      {!show.length ? <div className="card empty dx-empty-art"><Art name="scan" size={160} /><p>Nothing matches. <Link href="/check">Check a bill</Link> or clear the filters.</p></div> : (
        <ol className="bills">
          {show.map((r) => (
            <li key={r.id} className="card bill">
              <div className="flag-top">
                <b>{r.bill.supplier.value ?? "Unknown supplier"}</b>
                <span>Bill {r.bill.billNo.value ?? "—"} · {r.bill.billDate.value ?? "no date"} · {r.bill.buyer.value ?? "buyer not read"}</span>
                <span className={r.atRisk ? "risk" : "hint"}>{r.atRisk ? `${rs(r.atRisk)} at risk` : "nothing flagged"}</span>
              </div>
              {r.flags.length > 0 && (
                <ol className="flags">
                  {r.flags.map((f) => (
                    <li key={keyOf(r.id, f)} className="flag">
                      <div className="flag-top">
                        <b>{TITLES[f.rule].en}</b> <span lang="ne">{TITLES[f.rule].ne}</span>
                        <span>Line {f.line + 1}: {r.bill.lines[f.line]?.printedName.value ?? ""}</span>
                        <span className="risk">{rs(f.moneyAtRisk)} at risk</span>
                      </div>
                      <p>{reason(f, "en")}</p>
                      <p lang="ne">{reason(f, "ne")}</p>
                      <Review billId={r.id} line={f.line} rule={f.rule} initial={b.markOf(r.id, f) ?? null} />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}
      {pages > 1 && (
        <nav className="windows" aria-label="Pages">
          {page > 1 ? <Link href={link({ page: String(page - 1) })}>← Previous</Link> : <span className="hint">← Previous</span>}
          {page < pages ? <Link href={link({ page: String(page + 1) })}>Next →</Link> : <span className="hint">Next →</span>}
        </nav>
      )}
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/bills">) {
  return (
    <>
      <PageHead href="/dashboard/bills" actions={<><a className="pill ghost" href="/api/export">Download CSV</a><Link className="pill" href="/check">Check another bill</Link></>} />
      <Suspense fallback={<p className="hint">Loading…</p>}><Bills searchParams={props.searchParams as Promise<Q>} /></Suspense>
    </>
  );
}
