import Art from "@/app/art";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import NoRecords from "../no-records";
import { getRecords } from "@/lib/records-store";
import { getSession } from "@/lib/session";
import { itemsOf } from "@/lib/stockout";
import { listStockouts } from "@/lib/store";
import Check from "./check";

export const metadata = { title: "Stock-out check · AushadhiLens" };

const ANSWER: Record<string, string> = { stock: "Stock exists", supply: "Supply problem", order: "Order now" };

async function Recent({ facilityId }: { facilityId: string | null }) {
  const R = await getRecords();
  const rows = await listStockouts(facilityId, 10).catch(() => null);
  if (!rows?.length) return null;
  const name = (id: string) => R.facilities.find((f) => f.id === id)?.name ?? id;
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

// B-39: before anyone says "buy outside", check the claim against the stock records (Bir Hospital report).
async function Body() {
  const s = await getSession();
  if (!s) redirect("/check?signin=1");
  if (s.role === "procurement_officer") redirect("/desk");
  const R = await getRecords();
  if (!R.facilities.length) return <NoRecords monitor={s.role === "ministry_monitor"} />;
  const facilities = R.facilities.filter((f) => !s.facilityId || f.id === s.facilityId)
    .map((f) => ({ id: f.id, name: f.name, items: itemsOf(f.id, R) }));
  return (
    <>
      <Check facilities={facilities} />
      <Recent facilityId={s.facilityId} />
    </>
  );
}

export default function Page() {
  return (
    <>
      <div className="dx-introart">
        <p className="dx-lede">
          Before a patient is told to buy outside, check the claim against the stock records. The answer says whether stock
          should be there, whether a tender or payment is holding supply up, or whether to order now.
        </p>
        <Art name="expired" size={150} className="dx-art" />
      </div>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Body />
      </Suspense>
    </>
  );
}
