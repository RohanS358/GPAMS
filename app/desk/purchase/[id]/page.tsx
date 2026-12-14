import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Nav from "@/app/nav";
import MonitorFlagCard from "@/app/desk/flag";
import { purchaseFile } from "@/lib/purchase-file";
import { KINDS, type DocKind } from "@/lib/documents";
import { listDocuments, liveRecords } from "@/lib/store";
import Attach, { Remove } from "../attach";

/** Sample documents a judge can attach in one click (fictional, made for the demo). */
const SAMPLES: Record<string, string> = {
  "PO-H1-005_inspection": "/sample-docs/PO-H1-005-inspection.png",
  "PO-P4-033_store_entry": "/sample-docs/PO-P4-033-store-entry.png",
};
import { canSee, getSession } from "@/lib/session";

export const metadata = { title: "Purchase file · AushadhiLens" };

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;
const MARK = { ok: "✓", missing: "✕", problem: "!", pending: "…" } as const;

// B-38: the payment check. One purchase's records in process order, joined, before the officer recommends payment
// (procurement handbook 2079 Ch.1 §2, §16). The records are sample data.
async function File({ params }: { params: Promise<{ id: string }> }) {
  const s = await getSession();
  if (!s) redirect("/login");
  const { id } = await params;
  const p = /^[A-Za-z0-9-]{1,40}$/.test(id) ? purchaseFile(id, await liveRecords()) : null;
  if (!p || !canSee(s, p.facility.id)) notFound();
  const attached = (await listDocuments().catch(() => [])).filter((d) => d.orderId === p.order.id);
  const canAttach = s.role === "procurement_officer" || s.role === "ministry_monitor";
  const kindOf = (name: string) => (Object.keys(KINDS) as DocKind[]).find((k) => KINDS[k].step === name);
  return (
    <>
      <header>
        <p className="meta"><Link href="/desk">Desk</Link> / {p.facility.name}</p>
        <h1>Purchase {p.order.id}</h1>
        <p className="lede">{p.supplier.name} · {p.contract.method.replace("_", " ")} · {rs(p.value)} · ordered {p.order.date}</p>
      </header>

      {p.readiness && (
        <section className={`card result ready ${p.readiness.ready ? "yes" : "no"}`} aria-labelledby="ready">
          <h2 id="ready">{p.readiness.ready ? "Ready to recommend payment" : "Not ready to recommend payment"}</h2>
          <ul className="checks">
            {p.readiness.checks.map((c) => <li key={c.text} className={c.ok ? "ok" : "no"}><span aria-hidden>{c.ok ? "✓" : "✕"}</span> {c.text}</li>)}
          </ul>
          {p.readiness.late > 0 && (
            <p className="need">Delivered {p.readiness.late} days late: deduct about {rs(p.readiness.ld)} in damages (tender SCC GCC 26.1).</p>
          )}
          <p className="meta">A guide for the officer, who decides. Nothing is blocked.</p>
        </section>
      )}

      <section className="card result" aria-labelledby="steps">
        <h2 id="steps">The records, in process order</h2>
        <ol className="steps">
          {p.steps.map((st) => (
            <li key={st.name} className={st.state}>
              <span className="mark" aria-label={st.state}>{MARK[st.state]}</span>
              <div>
                <strong>{st.name}</strong> <span className="meta">{st.system}{st.date ? `, ${st.date}` : ""}</span>
                <p className="meta">{st.detail}</p>
                {(() => {
                  const k = kindOf(st.name), doc = k && attached.find((d) => d.kind === k);
                  if (doc) return (
                    <p className="meta attached">Attached {KINDS[k].en.toLowerCase()} {doc.number}, dated {doc.date}, read by Gemini.{" "}
                      {canAttach && <Remove orderId={p.order.id} kind={k} />}</p>
                  );
                  if (k && canAttach && p.delivery && (st.state === "missing" || st.state === "pending" || st.state === "problem"))
                    return <Attach orderId={p.order.id} kind={k} label={KINDS[k].en} sample={SAMPLES[`${p.order.id}_${k}`]} />;
                  return null;
                })()}
              </div>
            </li>
          ))}
        </ol>
        <p className="meta">Joined on the purchase number. Today these records sit in separate systems (handbook Ch.2 §4–§7). A missing record can be attached here: Gemini reads it, code checks it is this purchase&apos;s, and the checks run again.</p>
      </section>

      {p.flags.length > 0 && (
        <section className="card result" aria-labelledby="flags">
          <h2 id="flags">Worth checking</h2>
          {p.flags.map((f) => <MonitorFlagCard key={f.rule + f.date} f={f} />)}
          <p className="meta">A flag is a reason to check, not proof of wrongdoing.</p>
        </section>
      )}
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="shell">
      <header><Nav here="/desk" /></header>{/* B-70: inside a header, so the sidebar applies */}
      <p className="sample">Sample data: fictional facilities and suppliers, real tender items.</p>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <File params={params} />
      </Suspense>
    </main>
  );
}
