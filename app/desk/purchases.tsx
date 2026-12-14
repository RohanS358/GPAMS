import Link from "next/link";
import { purchasesOf } from "@/lib/purchase-file";
import { RECORDS } from "@/lib/records";
import { liveRecords } from "@/lib/store";

/** A facility's purchases, unpaid first: the officer's list of files to check before payment (B-38). */
export default async function Purchases({ facilityId }: { facilityId: string }) {
  const rows = purchasesOf(facilityId, await liveRecords());
  const name = RECORDS.facilities.find((f) => f.id === facilityId)?.name ?? facilityId;
  return (
    <section className="card result" aria-labelledby={`p-${facilityId}`}>
      <h2 id={`p-${facilityId}`}>Purchases, {name}</h2>
      <div className="scroll">
      <table>
        <thead><tr><th>Purchase</th><th>Ordered</th><th>Stage</th><th>Flags</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={r.flags ? "flagged" : undefined}>
              <td><Link href={`/desk/purchase/${r.id}`}>{r.id}</Link></td>
              <td>{r.date}</td>
              <td>{r.paid ? "Paid" : r.delivered ? "Awaiting payment" : "Awaiting delivery"}</td>
              <td>{r.flags || ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}
