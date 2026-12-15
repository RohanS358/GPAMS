"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const KINDS: [string, string][] = [
  ["json", "Everything (JSON, any tables)"], ["facilities", "Facilities (CSV)"], ["suppliers", "Suppliers (CSV)"],
  ["contract_items", "Contracts and e-GP awards, one row per item (CSV)"], ["plan_items", "Annual plan items (CSV)"],
  ["order_lines", "Orders, one row per line (CSV)"], ["delivery_lines", "Deliveries and invoices, one row per line (CSV)"],
  ["inspections", "Inspection reports (CSV)"], ["storeEntries", "Store entry reports (CSV)"], ["payments", "Payments (CSV)"],
  ["stock", "Stock levels, eLMIS export (CSV)"], ["stockouts", "Stock-out reports (CSV)"],
];
type Res = { ok?: boolean; saved?: boolean; error?: string; counts?: Record<string, { added: number; updated: number; total: number }>; warnings?: string[] };

export default function Importer({ empty }: { empty: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState("json");
  const [mode, setMode] = useState("merge");
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [asOf, setAsOf] = useState("");
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);

  async function post(body: object) {
    setBusy(true);
    const r = await fetch("/api/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const data: Res = (await r?.json().catch(() => null)) ?? { error: "Could not reach the server." };
    setBusy(false);
    return data;
  }
  const run = async (dryRun: boolean) => {
    const data = await post({ kind, mode, text, dryRun, asOf: asOf || undefined });
    setRes(data);
    if (data.saved) { setText(""); setName(""); router.refresh(); }
  };

  return (
    <section className="card pane" aria-labelledby="up" style={{ display: "grid", gap: 12 }}>
      <h2 id="up">Import records</h2>
      <p className="hint">Upload CSV or JSON from your procurement unit, e-GP, PAMS or eLMIS. The file is checked first; nothing is saved until you confirm. Rows with the same id are updated, others are added.</p>
      <label>What is in the file<br />
        <select value={kind} onChange={(e) => { setKind(e.target.value); setRes(null); }}>{KINDS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
      </label>
      <p><a className="textlink" href={`/api/import/template?kind=${kind}`}>Download the {kind === "json" ? "JSON" : "CSV"} template</a> with one example row.</p>
      <label>File<br />
        <input type="file" accept=".csv,.json,text/csv,application/json" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setName(f.name); setText(await f.text()); setRes(null); } }} />
      </label>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
        <label>Existing rows<br /><select value={mode} onChange={(e) => setMode(e.target.value)}><option value="merge">Keep, update matching ids</option><option value="replace">Replace this table</option></select></label>
        <label>Records as of<br /><input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} /></label>
      </div>
      <div className="acts">
        <button type="button" className="pill" disabled={!text || busy} onClick={() => run(true)}>{busy ? "Working…" : `Check ${name || "file"}`}</button>
      </div>
      {res?.error && <p className="error" role="alert">{res.error}</p>}
      {res?.counts && (
        <div role="status">
          <ul>{Object.entries(res.counts).map(([t, c]) => <li key={t}>{t}: {c.added} new, {c.updated} updated, {c.total} total</li>)}</ul>
          {res.warnings?.map((w) => <p key={w} className="hint">⚠ {w}</p>)}
          {res.saved ? <p><b>Imported.</b> The Desk now uses these records.</p>
            : <button type="button" className="pill" disabled={busy} onClick={() => run(false)}>Import now</button>}
        </div>
      )}
      {!empty && <p><button type="button" className="textlink" disabled={busy} onClick={async () => { if (confirm("Remove all imported records? The Desk will be empty until you import again.")) { await post({ action: "reset" }); setRes(null); router.refresh(); } }}>Remove all imported records</button></p>}
    </section>
  );
}
