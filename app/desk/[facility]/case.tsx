"use client";

import { useState } from "react";
import type { SavedCase } from "@/lib/store";
import { ESCALATE, type EscalateTo } from "@/lib/escalate";

/** B-43: the monitor's case file for one facility: draft, read, approve. Nothing is sent automatically. */
export default function Case({ facilityId, initial, open, confirmed }: { facilityId: string; initial: SavedCase | null; open: number; confirmed: number }) {
  const [c, setC] = useState(initial);
  const [busy, setBusy] = useState<"draft" | "approve" | "escalate" | null>(null);
  const [to, setTo] = useState<EscalateTo>("dohs");
  const [error, setError] = useState<string | null>(null);

  async function act(action: "draft" | "approve" | "escalate") {
    setBusy(action); setError(null);
    const res = await fetch("/api/case", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ facilityId, action, to }) }).catch(() => null);
    const body = await res?.json().catch(() => null);
    if (res?.ok) setC(body); else setError(body?.error ?? "That didn't work. Try again.");
    setBusy(null);
  }

  return (
    <section className="card result case" aria-labelledby="case">
      <h2 id="case">Case file</h2>
      {!c && <p>Draft a request for explanation from the {open} open flag{open === 1 ? "" : "s"}. You read and approve it; nothing is sent automatically.</p>}
      {/* B-66: what the agent may and may not do */}
      <p className="meta decided">
        A Gemini agent gathers the facts itself, calling tools for the open flags, the purchase files and the documents on
        file, then drafts the letter. Code then checks it: every number must come from what the tools returned and accusing
        words are refused, or the letter built in code is used instead.
      </p>
      {busy === "draft" && <p className="hint" role="status">Gemini is drafting from the {open} flag{open === 1 ? "" : "s"}, in English and Nepali. The agent looks up the flags, opens the purchase files, then drafts. This takes up to a minute.</p>}
      {c && (
        <>
          <p className="meta">
            {c.status === "approved" ? "Approved" : "Draft, not approved"} ·{" "}
            {c.source === "gemini" ? "drafted by Gemini from the evidence, checked in code" : "built in code from the flags (the AI draft was unavailable or failed the check)"}
          </p>
          {!!c.steps?.length && (
            <details className="agent-steps">
              <summary>How the agent built this ({c.steps.length} steps)</summary>
              <ol>{c.steps.map((st, i) => <li key={i}>{st}</li>)}</ol>
            </details>
          )}
          <p><b>Brief:</b> {c.brief_en}</p>
          <details open className="en"><summary>Letter (English)</summary><pre className="letter">{c.letter_en}</pre></details>
          <details lang="ne" className="ne-letter"><summary>पत्र (नेपाली)</summary><pre className="letter" lang="ne">{c.letter_ne}</pre></details>
          <div>
            <b>Documents requested</b>
            <ul>{c.documents.map((d) => <li key={d.en}><span className="en">{d.en} </span><span lang="ne" className="meta">({d.ne})</span></li>)}</ul>
          </div>
        </>
      )}
      <div className="row">
        {open > 0 && (
          <button type="button" className={c ? "pill ghost" : "pill"} disabled={!!busy} onClick={() => act("draft")}>
            {busy === "draft" ? "Drafting…" : c ? "Draft again" : "Draft case file"}
          </button>
        )}
        {c && c.status !== "approved" && (
          <button type="button" className="pill" disabled={!!busy} onClick={() => act("approve")}>{busy === "approve" ? "Approving…" : "Approve"}</button>
        )}
      </div>
      {/* B-82: escalation, after approval and a confirmed flag */}
      {c?.status === "approved" && (c.escalated ? (
        <p className="need">Sent on to {ESCALATE[c.escalated.to as EscalateTo]?.en ?? c.escalated.to}, recorded {new Date(c.escalated.at).toISOString().slice(0, 10)}. Send the letter through the official channel; nothing is sent from here.</p>
      ) : confirmed > 0 ? (
        <div className="escalate">
          <label>Send the case on to
            <select value={to} onChange={(e) => setTo(e.target.value as EscalateTo)}>
              {(Object.keys(ESCALATE) as EscalateTo[]).map((k) => <option key={k} value={k}>{ESCALATE[k].en}</option>)}
            </select>
          </label>
          <span className="meta">{ESCALATE[to].why}</span>
          <button type="button" className="pill ghost" disabled={!!busy} onClick={() => act("escalate")}>{busy === "escalate" ? "Recording…" : "Record escalation"}</button>
        </div>
      ) : (
        <p className="meta">To send this case on, first mark at least one of its flags valid.</p>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
