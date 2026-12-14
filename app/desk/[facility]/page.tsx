import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Nav from "@/app/nav";
import MonitorFlagCard from "@/app/desk/flag";
import FlagActions from "@/app/desk/flag-actions";
import Purchases from "@/app/desk/purchases";
import { checkRecords } from "@/lib/monitor-rules";
import { rs, rsShort } from "@/lib/money";
import { RECORDS } from "@/lib/records";
import { isOpen, statusKey } from "@/lib/risk";
import { canSee, getSession } from "@/lib/session";
import { getCase, listBills, listFlagStatus, liveRecords, type FlagStatus } from "@/lib/store";
import Bills from "./bills";
import Case from "./case";

export const metadata = { title: "Facility · AushadhiLens" };

// B-40: one facility's flags, highest risk first, with answers and verdicts; supply signals apart; then its purchases.
async function Facility({ params }: { params: Promise<{ facility: string }> }) {
  const s = await getSession();
  if (!s) redirect("/login");
  const { facility } = await params;
  const fac = RECORDS.facilities.find((f) => f.id === facility);
  if (!fac || !canSee(s, fac.id)) notFound();
  const status: Record<string, FlagStatus> = await listFlagStatus().catch(() => ({}));
  const all = checkRecords(await liveRecords()).filter((f) => f.facilityId === fac.id);
  const flags = all.filter((f) => f.kind === "flag");
  const open = flags.filter((f) => isOpen(status[statusKey(f)]?.status));
  const supply = all.filter((f) => f.kind === "supply");
  const monitor = s.role === "ministry_monitor";
  const atRisk = open.reduce((t, f) => t + f.moneyAtRisk, 0);
  const answered = flags.filter((f) => status[statusKey(f)]?.status === "answered").length;
  return (
    <>
      <header>
        <h1>{fac.name}</h1>
        <p className="lede">Every flag here, highest risk first, with the facility&apos;s answers and the monitor&apos;s verdicts.</p>
      </header>
      <p className="sample">Sample data: fictional facilities and suppliers, real tender items.</p>
      {/* B-72: totals first, then flags beside the case file and the facility's records */}
      <div className="stats kpis">
        <div className="card stat"><b>{open.length}</b><span>open flag{open.length === 1 ? "" : "s"} of {flags.length}</span></div>
        <div className="card stat money"><b title={rs(atRisk)}>{rsShort(atRisk)}</b><span>at risk in open flags</span></div>
        <div className="card stat"><b>{answered}</b><span>answered, waiting for a verdict</span></div>
        <div className="card stat"><b>{supply.length}</b><span>supply signal{supply.length === 1 ? "" : "s"}</span></div>
      </div>
      <div className="desk-grid wide-left">
        <section className="card result" aria-labelledby="flags">
          <h2 id="flags">Worth checking</h2>
          {flags.length === 0 && <p className="hint">No flags.</p>}
          {flags.map((f) => {
            const st = status[statusKey(f)];
            return (
              <div key={statusKey(f)} className={isOpen(st?.status) ? "flag-row" : "flag-row closed"}>
                <MonitorFlagCard f={f} />
                <div className="flag-foot">
                  <p className="meta">{f.date} · <Link href={f.ref.startsWith("PO-") ? `/desk/purchase/${f.ref}` : "/desk/stockout"}>{f.ref}</Link></p>
                  <FlagActions statusKey={statusKey(f)} monitor={monitor} initial={st?.status ?? null} note={st?.note ?? null} />
                </div>
              </div>
            );
          })}
          <p className="meta">A flag is a reason to check, not proof of wrongdoing.</p>
        </section>
        <div className="rail">
          {monitor && <Case facilityId={fac.id} initial={await getCase(fac.id).catch(() => null)} open={open.length} confirmed={flags.filter((f) => status[statusKey(f)]?.status === "valid").length} />}
          {s.role === "pharmacy_head" && (
            <section className="card result" aria-labelledby="so">
              <h2 id="so">A patient told &quot;out of stock&quot;?</h2>
              <p className="meta">Check the claim against the stock, tender and payment records first.</p>
              <Link href="/desk/stockout" className="pill">Check a stock-out claim</Link>
            </section>
          )}
          {supply.length > 0 && (
            <section className="card result" aria-labelledby="supply">
              <h2 id="supply">Supply risk</h2>
              <p className="meta">These can cause real shortages. They call for help, not scrutiny.</p>
              {supply.map((f) => <MonitorFlagCard key={statusKey(f)} f={f} />)}
            </section>
          )}
          <Bills bills={(await listBills().catch(() => [])).filter((x) => x.facilityId === fac.id)} />
          <Purchases facilityId={fac.id} />
        </div>
      </div>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ facility: string }> }) {
  return (
    <main className="shell">
      <header><Nav here="/desk" /></header>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Facility params={params} />
      </Suspense>
    </main>
  );
}
