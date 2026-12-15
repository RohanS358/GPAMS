"use client";

import { useState } from "react";
import type { Mark } from "@/lib/store";

const LABELS: Record<Mark, string> = { valid: "Valid", explained: "Explained", wrong: "Wrong" };

/** B-18: a reviewer's verdict on one flag. Saved at once; pressing the chosen one again clears it. */
export default function Review({ billId, line, rule, initial }: { billId: string; line: number; rule: string; initial: Mark | null }) {
  const [mark, setMark] = useState(initial);
  const [error, setError] = useState(false);

  async function choose(next: Mark) {
    const value = mark === next ? null : next;
    const before = mark;
    setMark(value);
    setError(false);
    const res = await fetch("/api/reviews", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ billId, line, rule, mark: value }),
    }).catch(() => null);
    if (!res?.ok) setMark(before), setError(true);
  }

  return (
    <div className="review" role="group" aria-label="Your verdict on this flag">
      {(Object.keys(LABELS) as Mark[]).map((m) => (
        <button key={m} type="button" className={`verdict ${m}`} aria-pressed={mark === m} onClick={() => choose(m)}>{LABELS[m]}</button>
      ))}
      {error && <span className="error" role="alert">Not saved. Try again.</span>}
    </div>
  );
}
