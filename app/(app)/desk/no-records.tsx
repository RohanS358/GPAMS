import Link from "next/link";
import Art from "@/app/art";

/** What the Desk says while no purchase records have been imported. */
export default function NoRecords({ monitor }: { monitor: boolean }) {
  return (
    <section className="card empty pane" style={{ display: "grid", gap: 12, justifyItems: "center" }}>
      <Art name="audit" size={190} />
      <h2>No purchase records yet</h2>
      <p>The Desk joins a purchase's order, delivery, inspection, store entry and payment. It has nothing to show until those records are imported.</p>
      <p className="acts">
        {monitor ? <Link className="pill" href="/dashboard/import">Import records</Link> : <span className="hint">Ask the ministry monitor to import them.</span>}
        <Link className="pill ghost" href="/check">Check a bill meanwhile</Link>
      </p>
    </section>
  );
}
