import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import Nav from "@/app/nav";
import Roles from "@/app/login/roles";
import { checkRecords } from "@/lib/monitor-rules";
import { RECORDS } from "@/lib/records";
import { rank, WINDOWS, type Status } from "@/lib/risk";
import { getSession } from "@/lib/session";
import { listFlagStatus } from "@/lib/store";

export const metadata = { title: "Desk · AushadhiLens" };

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

// B-40: the monitoring desk. The ministry monitor sees facilities ranked by open flags weighted by money at risk; an
// officer or pharmacy head goes straight to their own facility.
async function Desk({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  const s = await getSession();
  if (!s) return <Roles />; // B-62: the picker in place, not a redirect to it
  if (s.facilityId) redirect(`/desk/${s.facilityId}`);
  const asked = Number((await searchParams).days);
  const days = (WINDOWS as readonly number[]).includes(asked) ? asked : 30;
  const saved = await listFlagStatus().catch(() => null);
  const status = Object.fromEntries(Object.entries(saved ?? {}).map(([k, v]) => [k, v.status])) as Record<string, Status>;
  const rows = rank(checkRecords(), days, status);
  const tiers = (t: string) => rows.filter((r) => r.tier === t).length;
  const sum = (k: "open" | "moneyAtRisk" | "supply") => rows.reduce((t, r) => t + r[k], 0);
  return (
    <>
      {/* B-65: the national picture first, from the same rows as the table below */}
      <div className="stats" aria-label={`All facilities, last ${days} days`}>
        <div className="card stat"><b>{rows.length}</b><span>facilities monitored: {tiers("hospital")} hospitals, {tiers("palika")} palikas</span></div>
        <div className="card stat"><b>{sum("open")}</b><span>open flags, last {days} days</span></div>
        <div className="card stat"><b>{rs(sum("moneyAtRisk"))}</b><span>money at risk in those flags</span></div>
        <div className="card stat"><b>{sum("supply")}</b><span>supply signals: unpaid suppliers, stalled tenders</span></div>
      </div>
      <nav className="windows" aria-label="Time window">
        {WINDOWS.map((w) => <Link key={w} href={`/desk?days=${w}`} aria-current={w === days ? "page" : undefined}>Last {w} days</Link>)}
      </nav>
      <section className="card result" aria-labelledby="rank">
        <h2 id="rank">Facilities by risk, last {days} days to {RECORDS.asOf}</h2>
        <div className="scroll">
          <table>
            <thead><tr><th>Facility</th><th>Open flags</th><th>Money at risk</th><th>Answered</th><th>Supply signals</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={r.open ? "flagged" : undefined}>
                  <td><Link href={`/desk/${r.id}`}>{r.name}</Link></td>
                  <td>{r.open || ""}</td>
                  <td>{r.moneyAtRisk ? rs(r.moneyAtRisk) : ""}</td>
                  <td>{r.answered || ""}</td>
                  <td>{r.supply || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="meta">
          Ranked by money at risk weighted by how strong each rule is. Flags marked explained or wrong drop out. Supply signals
          (unpaid suppliers, stalled tenders) are counted apart: they need help, not scrutiny.{saved ? "" : " Statuses are unavailable right now."}
        </p>
      </section>
      <p><Link href="/desk/stockout">Check a stock-out claim</Link></p>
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
