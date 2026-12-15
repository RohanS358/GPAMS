"use client";

import { useState } from "react";

type Status = "answered" | "valid" | "explained" | "wrong";
const MARKS = { valid: "Valid", explained: "Explained", wrong: "Wrong" } as const;

/** B-40: under a flag. The facility writes its answer; the monitor marks the flag. Saved at once. */
export default function FlagActions({ statusKey, monitor, initial, note: initialNote }:
  { statusKey: string; monitor: boolean; initial: Status | null; note: string | null }) {
  const [status, setStatus] = useState(initial);
  const [note, setNote] = useState(initialNote ?? "");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function save(next: Status | null, text?: string) {
    setError(null);
    const res = await fetch("/api/flag-status", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: statusKey, status: next, note: text }),
    }).catch(() => null);
    if (!res?.ok) return setError((await res?.json().catch(() => null))?.error ?? "Not saved. Try again."), false;
    return true;
  }

  async function mark(m: keyof typeof MARKS) {
    const next = status === m ? (note ? "answered" : null) : m;
    const before = status;
    setStatus(next);
    if (!(await save(next === "answered" ? null : next))) setStatus(before);
  }

  async function answer(e: React.FormEvent) {
    e.preventDefault();
    if (await save("answered", draft)) setStatus("answered"), setNote(draft.trim()), setDraft("");
  }

  return (
    <div className="actions">
      {note && <p className="answer-note"><strong>Facility's answer:</strong> {note}</p>}
      {monitor ? (
        <div className="review" role="group" aria-label="Your verdict on this flag">
          {(Object.keys(MARKS) as (keyof typeof MARKS)[]).map((m) => (
            <button key={m} type="button" className={`verdict ${m}`} aria-pressed={status === m} onClick={() => mark(m)}>{MARKS[m]}</button>
          ))}
          {status === "answered" && <span className="meta">Answered, waiting for your verdict</span>}
        </div>
      ) : status === null || status === "answered" ? (
        <form className="answer-form" onSubmit={answer}>
          <label>
            {status === "answered" ? "Update your answer" : "Answer this flag"}
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} rows={2}
              placeholder="What happened, and which document shows it" />
          </label>
          <button className="pill" disabled={!draft.trim()}>Send answer</button>
        </form>
      ) : (
        <p className="meta">Marked {MARKS[status]} by the monitor.</p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
