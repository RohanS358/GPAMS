"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type K = { id: string; name: string; last4: string; at: number };

export default function More({ apiKeys, contacts }: { apiKeys: K[]; contacts: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [fresh, setFresh] = useState("");
  const [busy, setBusy] = useState(false);
  async function post(url: string, body: object) {
    setBusy(true); setMsg("");
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) setMsg(d?.error ?? "Could not reach the server."); else router.refresh();
    return r?.ok ? d : null;
  }
  return (
    <>
      <section className="card pane" style={{ display: "grid", gap: 12 }} aria-labelledby="ak">
        <h2 id="ak">Public API keys</h2>
        <p className="hint">Read-only keys for researchers and journalists: <code>/api/v1/summary</code> and <code>/api/v1/prices</code>, totals only, no facility or supplier named. Send as <code>Authorization: Bearer alk_…</code>. 60 calls per 10 minutes per key.</p>
        <ul className="bills">{apiKeys.map((k) => <li key={k.id} className="card bill flag-top"><b>{k.name}</b><span>…{k.last4}</span><span className="hint">{new Date(k.at).toISOString().slice(0, 10)}</span>
          <button type="button" className="verdict wrong" disabled={busy} onClick={() => confirm("Revoke this key? Anything using it stops working.") && post("/api/settings/apikeys", { action: "revoke", id: k.id })}>Revoke</button></li>)}
          {!apiKeys.length && <li className="hint">No keys yet.</li>}</ul>
        <form style={{ display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap" }} onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; const d = await post("/api/settings/apikeys", { action: "create", name: new FormData(f).get("name") }); if (d) { setFresh(d.key); f.reset(); } }}>
          <label>Name<br /><input name="name" placeholder="Who is it for" maxLength={60} required /></label>
          <button className="pill" disabled={busy}>Make a key</button>
        </form>
        {fresh && <p role="status"><b>Copy this key now, it is shown once:</b><br /><code style={{ wordBreak: "break-all" }}>{fresh}</code></p>}
      </section>
      <section className="card pane" style={{ display: "grid", gap: 12 }} aria-labelledby="dg">
        <h2 id="dg">Weekly digest</h2>
        <p className="hint">Every Monday the top 10 open flags and the week's citizen reports go to these phones or emails (through ALERT_WEBHOOK_URL; with none set they wait in the outbox). One per line.</p>
        <form style={{ display: "grid", gap: 8, maxWidth: 480 }} onSubmit={async (e) => { e.preventDefault(); await post("/api/settings/digest", { contacts: new FormData(e.currentTarget).get("contacts") }); }}>
          <textarea name="contacts" rows={4} defaultValue={contacts} style={{ font: "inherit" }} />
          <span className="acts"><button className="pill" disabled={busy}>Save recipients</button> <button type="button" className="verdict" disabled={busy} onClick={async () => { const d = await post("/api/settings/digest", { action: "now" }); if (d) setMsg(`Sent to ${d.sent} of ${d.recipients} recipients.`); }}>Send one now</button></span>
        </form>
      </section>
      {msg && <p role="status" className="hint">{msg}</p>}
    </>
  );
}
