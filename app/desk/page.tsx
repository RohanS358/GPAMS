import { Suspense } from "react";
import { redirect } from "next/navigation";
import Nav from "@/app/nav";
import { getSession, ROLES } from "@/lib/session";

export const metadata = { title: "Desk · AushadhiLens" };

// B-41 shell: signed-in only. The monitoring desk itself (B-40) fills this page.
async function Desk() {
  const s = await getSession();
  if (!s) redirect("/login");
  const r = ROLES[s.role];
  return (
    <section className="card result">
      <p className="meta">Signed in as {r.name}, {r.where}</p>
      <p>{r.does}</p>
    </section>
  );
}

export default function Page() {
  return (
    <main className="shell">
      <header>
        <Nav here="/desk" />
        <h1>Desk</h1>
      </header>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Desk />
      </Suspense>
    </main>
  );
}
