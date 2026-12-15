import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getMeta, getRecords, noRecords, TABLES } from "@/lib/records-store";
import { getSession } from "@/lib/session";
import Importer from "./importer";
import PageHead from "../page-head";

export const metadata = { title: "Import · AushadhiLens" };

async function Body() {
  await connection();
  const s = await getSession();
  if (!s) redirect("/check?signin=1");
  if (s.role !== "ministry_monitor") return <p className="card empty">Importing is for the ministry monitor.</p>;
  const [r, meta] = await Promise.all([getRecords(), getMeta()]);
  const empty = noRecords(r);
  return (
    <>
      <section className="card pane" aria-labelledby="now" style={{ display: "grid", gap: 8 }}>
        <h2 id="now">{empty ? "No records imported yet" : `Imported records, as of ${r.asOf}`}</h2>
        <p className="hint">{empty ? "The Desk, stock board and price tables stay empty until you import your purchase records." : `Last import ${meta ? new Date(meta.at).toISOString().slice(0, 16).replace("T", " ") : ""} UTC.`}</p>
        <ul className="hint" style={{ columns: 3 }}>
          {TABLES.map((t) => <li key={t}>{t}: {(r as unknown as Record<string, unknown[]>)[t].length}</li>)}
        </ul>
      </section>
      <Importer empty={empty} />
    </>
  );
}

export default function Page() {
  return <><PageHead href="/dashboard/import" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>;
}
