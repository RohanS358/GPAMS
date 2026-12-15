"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Steps({ facilityId, status }: { facilityId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go(action: string, note?: string) {
    setBusy(true); setErr("");
    const r = await fetch("/api/case", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ facilityId, action, note }) }).catch(() => null);
    setBusy(false);
    if (r?.ok) router.refresh(); else setErr((await r?.json().catch(() => null))?.error ?? "Failed.");
  }
  return (
    <span className="acts">
      {status === "approved" && <button type="button" className="verdict" disabled={busy} onClick={() => go("send")}>Mark sent</button>}
      {status === "sent" && <button type="button" className="verdict" disabled={busy} onClick={() => { const n = prompt("Summary of the reply received"); if (n) go("respond", n); }}>Record reply</button>}
      {(status === "sent" || status === "responded") && <button type="button" className="verdict" disabled={busy} onClick={() => confirm("Close this case?") && go("close")}>Close</button>}
      {err && <span className="error" role="alert">{err}</span>}
    </span>
  );
}
