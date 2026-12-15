"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Kind = "hib" | "registered" | "recalls" | "free";
const LISTS: { kind: Kind; name: string; help: string }[] = [
  { kind: "hib", name: "HIB 2081 reference rates", help: "CSV or JSON with code, name, rate. Used for the price checks and the Price check page." },
  { kind: "registered", name: "DDA registered brands", help: "CSV with one brand per line, or JSON { brands: [] }. A branded line not on this list is flagged, so keep it complete." },
  { kind: "recalls", name: "DDA recall notices", help: "CSV or JSON with product, generic, batch, mfg, expiry, reason, noticeDate, source. Subscribers are alerted on new batches." },
  { kind: "free", name: "Government free-medicine list", help: "CSV with name (and an optional note) per line, or a JSON list. Shown on the public Free medicines page, which hospital pharmacies must display (directive 2078 cl. 7). Load the current list from the Department of Health Services." },
];

export default function RefData({ counts, custom, sources }: { counts: Record<Kind, number | null>; custom: Record<Kind, number | null>; sources: Partial<Record<Kind, string>> }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function call(body: object) {
    setBusy(true); setMsg(null);
    const r = await fetch("/api/refdata", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    setMsg(r?.ok ? (d?.count ? `Saved ${d.count} rows.` : "Saved.") : d?.error ?? "Could not reach the server.");
    if (r?.ok) router.refresh();
  }
  return (
    <section className="card pane" aria-labelledby="ref" style={{ display: "grid", gap: 16 }}>
      <h2 id="ref">Reference data</h2>
      <p className="hint">The checks compare bills with these lists. Replace them when the DDA or HIB publishes a new one, or give an address and they refresh daily.</p>
      {LISTS.map((l) => (
        <div key={l.kind} style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 12 }}>
          <b>{l.name}</b>
          <span className="hint">{counts[l.kind] ?? "built-in"} rows · {custom[l.kind] ? `updated ${new Date(custom[l.kind]!).toISOString().slice(0, 10)}` : "built-in list"}. {l.help}</span>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
            <label>Upload<br /><input type="file" accept=".csv,.json,.txt" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; if (f) await call({ action: "upload", kind: l.kind, text: await f.text() }); e.target.value = ""; }} /></label>
            <form style={{ display: "flex", gap: 8, alignItems: "end" }} onSubmit={async (e) => { e.preventDefault(); await call({ action: "source", kind: l.kind, url: String(new FormData(e.currentTarget).get("url") ?? "") }); }}>
              <label>Refresh daily from (https)<br /><input name="url" defaultValue={sources[l.kind] ?? ""} placeholder="https://…" style={{ minWidth: 260 }} /></label>
              <button className="verdict" disabled={busy}>Save address</button>
            </form>
            {sources[l.kind] && <button type="button" className="verdict" disabled={busy} onClick={() => call({ action: "fetch", kind: l.kind })}>Fetch now</button>}
            {custom[l.kind] && <button type="button" className="verdict wrong" disabled={busy} onClick={() => confirm("Go back to the built-in list?") && call({ action: "reset", kind: l.kind })}>Use built-in</button>}
          </div>
        </div>
      ))}
      {msg && <p role="status" className="hint">{msg}</p>}
    </section>
  );
}
