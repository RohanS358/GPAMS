import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import Nav from "@/app/nav";
import { getSession, ROLES } from "@/lib/session";
import { RECORDS } from "@/lib/records";
import Purchases from "./purchases";

export const metadata = { title: "Desk · AushadhiLens" };

// B-41 shell: signed-in only. The monitoring desk itself (B-40) fills this page.
async function Desk() {
  const s = await getSession();
  if (!s) redirect("/login");
  const r = ROLES[s.role];
  const ids = s.facilityId ? [s.facilityId] : RECORDS.facilities.map((f) => f.id);
  return (
    <>
      <section className="card result">
        <p className="meta">Signed in as {r.name}, {r.where}</p>
        <p>{r.does}</p>
        {s.role !== "procurement_officer" && <p><Link href="/desk/stockout">Check a stock-out claim</Link></p>}
      </section>
      {ids.map((id) => <Purchases key={id} facilityId={id} />)}
    </>
  );
}

export default function Page() {
  return (
    <main className="shell">
      <header>
        <Nav here="/desk" />
        <h1>Desk</h1>
      </header>
      <p className="sample">Sample data: fictional facilities and suppliers, real tender items.</p>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Desk />
      </Suspense>
    </main>
  );
}
