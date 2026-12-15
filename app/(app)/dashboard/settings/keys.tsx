"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type K = { id: string; last4: string; label: string; addedAt: number };

export default function Keys({ keys }: { keys: K[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(body: object): Promise<{ ok?: boolean; error?: string | null }> {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/settings/keys", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res?.ok) setMsg(data?.error ?? "Could not reach the server.");
    else router.refresh();
    return { ok: !!res?.ok && data?.ok !== false, error: data?.error };
  }

  return (
    <>
      <ul className="bills">
        {keys.map((k, i) => (
          <li key={k.id} className="card bill flag-top">
            <b>{k.label || "Gemini key"}</b><span>…{k.last4}</span><span className="hint">{i === 0 ? "tried first" : `fallback ${i}`}</span>
            <span className="acts">
              <button type="button" className="verdict" disabled={busy} onClick={async () => { const r = await call({ action: "test", id: k.id }); setMsg(r.ok ? `…${k.last4} works.` : `…${k.last4}: ${r.error ?? "failed"}`); }}>Test</button>
              {i > 0 && <button type="button" className="verdict" disabled={busy} onClick={() => call({ action: "prime", id: k.id })}>Use first</button>}
              <button type="button" className="verdict wrong" disabled={busy} onClick={() => confirm("Remove this key?") && call({ action: "remove", id: k.id })}>Remove</button>
            </span>
          </li>
        ))}
        {!keys.length && <li className="hint">No key added here yet.</li>}
      </ul>
      <form onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; const d = Object.fromEntries(new FormData(f)); const r = await call({ action: "add", ...d }); if (r.ok) f.reset(); }}
        style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
        <label>Name (optional)<br /><input name="label" maxLength={40} placeholder="e.g. Rohan's key" /></label>
        <label>New key<br /><input name="key" type="password" autoComplete="off" required placeholder="AIza… or AQ…" /></label>
        <button className="pill" disabled={busy}>{busy ? "Checking…" : "Add key"}</button>
      </form>
      {msg && <p role="status" className="hint">{msg}</p>}
    </>
  );
}
