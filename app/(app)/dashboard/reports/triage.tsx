"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const S = ["new", "looking", "resolved", "dismissed"];
export default function Triage({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [cur, setCur] = useState(status);
  return (
    <div className="review" role="group" aria-label="Status">
      {S.map((s) => <button key={s} type="button" className="verdict" aria-pressed={cur === s} onClick={async () => {
        const before = cur; setCur(s);
        const r = await fetch("/api/reports", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, status: s }) }).catch(() => null);
        if (r?.ok) router.refresh(); else setCur(before);
      }}>{s}</button>)}
    </div>
  );
}
