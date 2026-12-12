import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Nav from "@/app/nav";
import MonitorFlagCard from "@/app/desk/flag";
import FlagActions from "@/app/desk/flag-actions";
import Purchases from "@/app/desk/purchases";
import { checkRecords } from "@/lib/monitor-rules";
import { RECORDS } from "@/lib/records";
import { isOpen, statusKey } from "@/lib/risk";
import { canSee, getSession } from "@/lib/session";
import { getCase, listBills, listFlagStatus, type FlagStatus } from "@/lib/store";
import Bills from "./bills";
import Case from "./case";

export const metadata = { title: "Facility · AushadhiLens" };

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

// B-40: one facility's flags, highest risk first, with answers and verdicts; supply signals apart; then its purchases.
async function Facility({ params }: { params: Promise<{ facility: string }> }) {
  const s = await getSession();
  if (!s) redirect("/login");
  const { facility } = await params;
  const fac = RECORDS.facilities.find((f) => f.id === facility);
  if (!fac || !canSee(s, fac.id)) notFound();
  const status: Record<string, FlagStatus> = await listFlagStatus().catch(() => ({}));
  const all = checkRecords().filter((f) => f.facilityId === fac.id);
  const flags = all.filter((f) => f.kind === "flag");
  const open = flags.filter((f) => isOpen(status[statusKey(f)]?.status));
  const supply = all.filter((f) => f.kind === "supply");
  const monitor = s.role === "ministry_monitor";
  return (
    <>
      <header>
        {monitor && <p className="meta"><Link href="/desk">Desk</Link></p>}
        <h1>{fac.name}</h1>
        {s.role === "pharmacy_head" && <p><Link href="/desk/stockout">Check a stock-out claim</Link></p>}
        <p className="lede">{open.length} open flag{open.length === 1 ? "" : "s"}, {rs(open.reduce((t, f) => t + f.moneyAtRisk, 0))} at risk · {supply.length} supply signal{supply.length === 1 ? "" : "s"}</p>
      </header>
      <section className="card result" aria-labelledby="flags">
        <h2 id="flags">Worth checking</h2>
        {flags.length === 0 && <p className="hint">No flags.</p>}
        {flags.map((f) => {
          const st = status[statusKey(f)];
          return (
            <div key={statusKey(f)} className={isOpen(st?.status) ? "flag-row" : "flag-row closed"}>
              <MonitorFlagCard f={f} />
              <p className="meta">{f.date} · <Link href={f.ref.startsWith("PO-") ? `/desk/purchase/${f.ref}` : "/desk/stockout"}>{f.ref}</Link></p>
              <FlagActions statusKey={statusKey(f)} monitor={monitor} initial={st?.status ?? null} note={st?.note ?? null} />
            </div>
          );
        })}
        <p className="meta">A flag is a reason to check, not proof of wrongdoing.</p>
      </section>
      {monitor && <Case facilityId={fac.id} initial={await getCase(fac.id).catch(() => null)} open={open.length} />}
      {supply.length > 0 && (
        <section className="card result" aria-labelledby="supply">
          <h2 id="supply">Supply risk</h2>
          <p className="meta">These can cause real shortages. They call for help, not scrutiny.</p>
          {supply.map((f) => <MonitorFlagCard key={statusKey(f)} f={f} />)}
        </section>
      )}
      <Bills bills={(await listBills().catch(() => [])).filter((x) => x.facilityId === fac.id)} />
      <Purchases facilityId={fac.id} />
    </>
  );
}

export default function Page({ params }: { params: Promise<{ facility: string }> }) {
  return (
    <main className="shell">
      <Nav here="/desk" />
      <p className="sample">Sample data: fictional facilities and suppliers, real tender items.</p>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Facility params={params} />
      </Suspense>
    </main>
  );
}
