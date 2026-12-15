import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Print from "@/app/dashboard/report/print";
import { reason, RULE_INFO, TITLES } from "@/lib/reasons";
import { checkRecords } from "@/lib/monitor-rules";
import { getRecords } from "@/lib/records-store";
import { statusKey } from "@/lib/risk";
import { getSession } from "@/lib/session";
import { getCase, listFlagStatus } from "@/lib/store";

export const metadata = { title: "Case pack · AushadhiLens" };
const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

// One printable pack for a facility: the letter, the evidence behind each flag, the documents to ask for, and the answers so far.
async function Body({ params }: { params: Promise<{ facility: string }> }) {
  await connection();
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "ministry_monitor") notFound();
  const { facility } = await params;
  const r = await getRecords();
  const fac = r.facilities.find((f) => f.id === facility);
  if (!fac) notFound();
  const [c, st] = await Promise.all([getCase(fac.id), listFlagStatus().catch(() => ({} as Record<string, never>))]);
  const flags = checkRecords(r).filter((f) => f.facilityId === fac.id && f.kind === "flag");
  return (
    <article className="card pane" style={{ display: "grid", gap: 16 }}>
      <div className="flag-top"><h2>Case pack · {fac.name} · as of {r.asOf}</h2><span className="acts"><Print /></span></div>
      {!c ? <p className="hint">No case file drafted yet. <Link href={`/desk/${fac.id}`}>Draft one</Link>.</p> : (
        <>
          <p className="meta">Status: {c.status}. {c.source === "gemini" ? "Drafted by Gemini from the evidence, checked in code." : "Built in code from the flags."}</p>
          <h3>Brief</h3><p>{c.brief_en}</p>
          <h3>Letter</h3><p style={{ whiteSpace: "pre-wrap" }}>{c.letter_en}</p><p lang="ne" style={{ whiteSpace: "pre-wrap" }}>{c.letter_ne}</p>
          <h3>Documents to ask for</h3><ul>{c.documents.map((d) => <li key={d.en}>{d.en} <span lang="ne">/ {d.ne}</span></li>)}</ul>
        </>
      )}
      <h3>Evidence ({flags.length} flags)</h3>
      <ol>{flags.map((f) => (
        <li key={statusKey(f)} style={{ marginBottom: 12 }}>
          <b>{TITLES[f.rule].en}</b> · {f.date} · {rs(f.moneyAtRisk)} · purchase {f.ref}<br />{reason(f, "en")}<br /><span lang="ne">{reason(f, "ne")}</span><br />
          <span className="hint">Step: {RULE_INFO[f.rule].step}. Source: {RULE_INFO[f.rule].source}.</span>
          {st[statusKey(f)] ? <><br /><span className="hint">Status: {st[statusKey(f)].status}{st[statusKey(f)].note ? `. Facility answer: ${st[statusKey(f)].note}` : ""}</span></> : null}
        </li>))}</ol>
      <p className="hint">A flag means “worth checking”, never a finding of wrongdoing. Attach supporting documents to this pack before sending; files are not stored here.</p>
    </article>
  );
}

export default function Page({ params }: { params: Promise<{ facility: string }> }) {
  return <main className="shell"><Suspense fallback={<p className="hint">Loading…</p>}><Body params={params} /></Suspense></main>;
}
