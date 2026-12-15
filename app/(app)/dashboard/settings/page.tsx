import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { keyInfo } from "@/lib/keys";
import { getSession } from "@/lib/session";
import { usingFirestore } from "@/lib/store";
import Keys from "./keys";
import PageHead from "../page-head";

export const metadata = { title: "Settings · AushadhiLens" };

async function Settings() {
  await connection();
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "ministry_monitor") return <p className="card empty">Settings are for the ministry monitor. Sign in as that role to manage keys.</p>;
  const info = await keyInfo();
  return (
    <>
    <section className="card pane" aria-labelledby="gk" style={{ display: "grid", gap: 12 }}>
      <h2 id="gk">Gemini API keys</h2>
      <p className="hint">Keys are tried top to bottom. If one is busy or rejected, the next is used. They are stored encrypted and never shown again; only the last 4 characters are.
        {info.env && " A key from the server environment is also in use after these."}</p>
      {!usingFirestore && <p className="hint" role="note">Storage is a local file (no Firebase set). Fine for a demo; set FIREBASE_SERVICE_ACCOUNT on Vercel to keep keys and data.</p>}
      <Keys keys={info.keys} />
    </section>
    </>
  );
}

export default function Page() {
  return <><PageHead href="/dashboard/settings" /><Suspense fallback={<p className="hint">Loading…</p>}><Settings /></Suspense></>;
}
