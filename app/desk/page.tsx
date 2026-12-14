import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import Nav from "@/app/nav";
import Pipeline from "@/app/pipeline";
import Roles from "@/app/login/roles";
import { rs, rsShort } from "@/lib/money";
import { checkRecords } from "@/lib/monitor-rules";
import { TITLES } from "@/lib/reasons";
import { RECORDS } from "@/lib/records";
import { inWindow, isOpen, rank, statusKey, WINDOWS, type Status } from "@/lib/risk";
import { getSession } from "@/lib/session";
import { listFlagStatus, liveRecords } from "@/lib/store";

export const metadata = { title: "Desk · AushadhiLens" };

const facilityName = (id: string) => RECORDS.facilities.find((f) => f.id === id)?.name ?? id;

// B-40, B-71: the monitoring desk as a dashboard. Totals first, then the ranking (with a money bar per facility) beside
// what needs the monitor first, the supply signals and the stock-out check. An officer or pharmacy head goes straight to
// their own facility.
async function Desk({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  const s = await getSession();
  if (!s) return <Roles />; // B-62: the picker in place, not a redirect to it
  if (s.facilityId) redirect(`/desk/${s.facilityId}`);
  const asked = Number((await searchParams).days);
  const days = (WINDOWS as readonly number[]).includes(asked) ? asked : 30;
  const saved = await listFlagStatus().catch(() => null);
  const status = Object.fromEntries(Object.entries(saved ?? {}).map(([k, v]) => [k, v.status])) as Record<string, Status>;
  const all = checkRecords(await liveRecords());
  const rows = rank(all, days, status);
  const tiers = (t: string) => rows.filter((r) => r.tier === t).length;
  const sum = (k: "open" | "moneyAtRisk" | "supply" | "answered") => rows.reduce((t, r) => t + r[k], 0);
  const active = rows.filter((r) => r.open);
  const quiet = rows.filter((r) => !r.open);
  const max = Math.max(1, ...active.map((r) => r.moneyAtRisk));
  const first = all.filter((f) => f.kind === "flag" && inWindow(f, days) && isOpen(status[statusKey(f)])).sort((a, b) => b.score - a.score).slice(0, 3);
  const supply = all.filter((f) => f.kind === "supply");

  return (
    <>
      <div className="stats kpis" aria-label={`All facilities, last ${days} days`}>
        <div className="card stat"><b>{rows.length}</b><span>facilities: {tiers("hospital")} hospitals, {tiers("palika")} palikas</span></div>
        <div className="card stat"><b>{sum("open")}</b><span>open flags{sum("answered") ? `, ${sum("answered")} answered` : ""}</span></div>
        <div className="card stat money"><b title={rs(sum("moneyAtRisk"))}>{rsShort(sum("moneyAtRisk"))}</b><span>at risk in open flags</span></div>
        <div className="card stat"><b>{sum("supply")}</b><span>supply signals</span></div>
      </div>
      <div className="desk-bar">
        <p className="meta">Records to {RECORDS.asOf}, last {days} days. <Link href="/about#pipeline">Where these checks sit in the buying process</Link></p>
        <nav className="windows" aria-label="Time window">
          {WINDOWS.map((w) => <Link key={w} href={`/desk?days=${w}`} aria-current={w === days ? "page" : undefined}>{w} days</Link>)}
        </nav>
      </div>
      <Pipeline compact />

      <div className="desk-grid">
        <div className="rail">
        <section className="card result" aria-labelledby="rank">
          <h2 id="rank">Facilities by risk</h2>
          <div className="scroll">
            <table className="rank">
              <thead><tr><th>Facility</th><th className="num">Open</th><th>Money at risk</th></tr></thead>
              <tbody>
                {active.map((r) => (
                  <tr key={r.id} className={r.open ? "flagged" : undefined}>
                    <td><Link href={`/desk/${r.id}`}>{r.name}</Link></td>
                    <td className="num">{r.open || "–"}{r.answered ? <span className="meta"> ({r.answered} answered)</span> : null}</td>
                    <td>
                      <span className="mbar"><i style={{ width: `${(100 * r.moneyAtRisk) / max}%` }} /></span>
                      <span className="mval">{r.moneyAtRisk ? rs(r.moneyAtRisk) : "–"}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {quiet.length > 0 && (
            <details className="quiet">
              <summary>{quiet.length} facilities with nothing open in these {days} days</summary>
              <p>{quiet.map((r, i) => <span key={r.id}>{i > 0 && " · "}<Link href={`/desk/${r.id}`}>{r.name}</Link></span>)}</p>
            </details>
          )}
          <p className="meta">
            Ranked by money at risk weighted by how strong each rule is. Flags marked explained or wrong drop out.
            {saved ? "" : " Statuses are unavailable right now."}
          </p>
        </section>
        <section className="card result" aria-labelledby="supply">
          <h2 id="supply">Supply signals</h2>
          <p className="meta">Real shortages in the making: these need help, not scrutiny.</p>
          <ul className="first">
            {supply.map((f) => (
              <li key={statusKey(f)}>
                <Link href={`/desk/${f.facilityId}`}><b>{TITLES[f.rule].en}</b></Link>
                <span className="meta">{facilityName(f.facilityId)} · {f.ref}</span>
              </li>
            ))}
          </ul>
        </section>
        </div>

        <aside className="rail">
          <section className="card result" aria-labelledby="first">
            <h2 id="first">Needs you first</h2>
            {first.length === 0 && <p className="hint">Nothing open in the last {days} days.</p>}
            <ol className="first">
              {first.map((f) => (
                <li key={statusKey(f)}>
                  <Link href={`/desk/${f.facilityId}`}><b>{TITLES[f.rule].en}</b></Link>
                  <span className="meta">{facilityName(f.facilityId)} · <span className="nowrap">{f.date}</span></span>
                  <span className="risk">{rs(f.moneyAtRisk)}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="card result" aria-labelledby="so">
            <h2 id="so">A patient told &quot;out of stock&quot;?</h2>
            <p className="meta">Check the claim against the stock, tender and payment records before anyone buys outside.</p>
            <Link href="/desk/stockout" className="pill">Check a stock-out claim</Link>
          </section>
        </aside>
      </div>
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  return (
    <main className="shell">
      <header>
        <Nav here="/desk" />
        <h1>Monitoring desk</h1>
        <p className="lede">Where to look first: purchases whose records don&apos;t line up, ranked by money at risk.</p>
      </header>
      <p className="sample">Sample data: fictional facilities and suppliers, real tender items.</p>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Desk searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
