import { Suspense } from "react";
import { redirect } from "next/navigation";
import Nav from "@/app/nav";
import { RECORDS } from "@/lib/records";
import { getSession } from "@/lib/session";
import { itemsOf } from "@/lib/stockout";
import { listStockouts } from "@/lib/store";
import Check from "./check";

export const metadata = { title: "Stock-out check · AushadhiLens" };

const ANSWER: Record<string, string> = { stock: "Stock exists", supply: "Supply problem", order: "Order now" };

async function Recent({ facilityId }: { facilityId: string | null }) {
  const rows = await listStockouts(facilityId, 10).catch(() => null);
  if (!rows?.length) return null;
  const name = (id: string) => RECORDS.facilities.find((f) => f.id === id)?.name ?? id;
  return (
    <section className="card result" aria-labelledby="recent">
      <h2 id="recent">Recent checks</h2>
      <div className="scroll">
      <table>
        <thead><tr><th>When</th><th>Facility</th><th>Item</th><th>Answer</th></tr></thead>
        <tbody>
          {rows.map((r, k) => (
            <tr key={k}><td>{new Date(r.at).toISOString().slice(0, 16).replace("T", " ")}</td><td>{name(r.facilityId)}</td><td>{r.item}</td><td>{ANSWER[r.answer] ?? r.answer}</td></tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}

// B-74: the three answers, in the order lib/stockout.ts tries them, with the record each one reads.
const HOW: [string, string, string][] = [
  ["Stock exists", "Stock is above the emergency order point, or the item was entered in the store in the last 14 days.", "Stock record (eLMIS), store entry (PAMS)"],
  ["Supply problem", "Stock is low because the tender is waiting to be re-run, the supplier is unpaid past the contract terms, or an order is late.", "Contract, payment and order records"],
  ["Order now", "Stock is low and nothing is on order or holding it up: a real shortage to fix today.", "Orders and contracts"],
];
function How() {
  return (
    <aside className="card result" aria-labelledby="how">
      <h2 id="how">How the answer is decided</h2>
      <ol className="first">
        {HOW.map(([a, why, rec], i) => (
          <li key={a}><b>{i + 1}. {a}</b><span>{why}</span><span className="meta">Reads: {rec}</span></li>
        ))}
      </ol>
      <p className="meta">
        Only &quot;Stock exists&quot; is a reason to ask why a patient was sent outside. The other two are real shortages
        (Bir Hospital report, 7 Dec 2026): they need a fix, not a flag. Checks are rules in code; no AI decides.
      </p>
    </aside>
  );
}

// B-39: before anyone says "buy outside", check the claim against the stock records (Bir Hospital report).
async function Body() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role === "procurement_officer") redirect("/desk");
  const facilities = RECORDS.facilities.filter((f) => !s.facilityId || f.id === s.facilityId)
    .map((f) => ({ id: f.id, name: f.name, items: itemsOf(f.id) }));
  return (
    <div className="desk-grid">
      <div className="rail">
        <Check facilities={facilities} />
        <Recent facilityId={s.facilityId} />
      </div>
      <How />
    </div>
  );
}

export default function Page() {
  return (
    <main className="shell">
      <header>
        <Nav here="/desk" />
        <h1>Stock-out check</h1>
        <p className="lede">
          Before a patient is told to buy outside, check the claim against the stock records. The answer says whether stock
          should be there, whether a tender or payment is holding supply up, or whether to order now.
        </p>
      </header>
      <p className="sample">Sample data: fictional facilities and suppliers, real tender items.</p>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Body />
      </Suspense>
    </main>
  );
}
