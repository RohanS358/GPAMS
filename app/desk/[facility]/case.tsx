"use client";

import { useState } from "react";
import type { SavedCase } from "@/lib/store";

/** B-43: the monitor's case file for one facility: draft, read, approve. Nothing is sent automatically. */
export default function Case({ facilityId, initial, open }: { facilityId: string; initial: SavedCase | null; open: number }) {
  const [c, setC] = useState(initial);
  const [busy, setBusy] = useState<"draft" | "approve" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "draft" | "approve") {
    setBusy(action); setError(null);
    const res = await fetch("/api/case", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ facilityId, action }) }).catch(() => null);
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
        Gemini writes the letter from the evidence only. Code then checks it: every number must appear in the evidence and
        accusing words are refused, or the letter built in code is used instead.
      </p>
      {busy === "draft" && <p className="hint" role="status">Gemini is drafting from the {open} flag{open === 1 ? "" : "s"}, in English and Nepali. This takes about 30 seconds.</p>}
      {c && (
        <>
          <p className="meta">
            {c.status === "approved" ? "Approved" : "Draft, not approved"} ·{" "}
            {c.source === "gemini" ? "drafted by Gemini from the evidence, checked in code" : "built in code from the flags (the AI draft was unavailable or failed the check)"}
          </p>
          <p><b>Brief:</b> {c.brief_en}</p>
          <details open><summary>Letter (English)</summary><pre className="letter">{c.letter_en}</pre></details>
          <details><summary lang="ne">पत्र (नेपाली)</summary><pre className="letter" lang="ne">{c.letter_ne}</pre></details>
          <div>
            <b>Documents requested</b>
            <ul>{c.documents.map((d) => <li key={d.en}>{d.en} <span lang="ne" className="meta">({d.ne})</span></li>)}</ul>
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
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
