import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getMeta, getRecords, isSample, TABLES } from "@/lib/records-store";
import { getSession } from "@/lib/session";
import Importer from "./importer";
import PageHead from "../page-head";

export const metadata = { title: "Import · AushadhiLens" };

async function Body() {
  await connection();
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "ministry_monitor") return <p className="card empty">Importing is for the ministry monitor.</p>;
  const [r, meta] = await Promise.all([getRecords(), getMeta()]);
  const sample = isSample(r);
  return (
    <>
      <section className="card pane" aria-labelledby="now" style={{ display: "grid", gap: 8 }}>
        <h2 id="now">{sample ? "Showing the built-in sample data" : `Showing imported records, as of ${r.asOf}`}</h2>
        <p className="hint">{sample ? "Everything on the Desk is made up until you import real records." : `Last import ${meta ? new Date(meta.at).toISOString().slice(0, 16).replace("T", " ") : ""} UTC.`}</p>
        <ul className="hint" style={{ columns: 3 }}>
          {TABLES.map((t) => <li key={t}>{t}: {(r as unknown as Record<string, unknown[]>)[t].length}</li>)}
        </ul>
      </section>
      <Importer sample={sample} />
    </>
  );
}

export default function Page() {
  return <><PageHead href="/dashboard/import" /><Suspense fallback={<p className="hint">Loading…</p>}><Body /></Suspense></>;
}
