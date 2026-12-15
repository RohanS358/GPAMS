"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type U = { id: string; email: string; role: string; facilityId: string | null };
const ROLE = { procurement_officer: "Procurement officer", pharmacy_head: "Pharmacy head", ministry_monitor: "Ministry monitor" } as const;

export default function Users({ facilities, users, canCreate }: { facilities: { id: string; name: string }[]; users: U[]; canCreate: boolean }) {
  const router = useRouter();
  const [role, setRole] = useState("procurement_officer");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function call(body: object) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/users", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (r?.ok) { setMsg("Done."); router.refresh(); return true; }
    setMsg(d?.error ?? "Could not reach the server."); return false;
  }
  return (
    <>
      <section className="card pane" style={{ display: "grid", gap: 12 }}>
        <h2>People who can sign in</h2>
        <ul className="bills">{users.map((u) => <li key={u.id} className="card bill flag-top"><b>{u.email || u.id}</b><span>{ROLE[u.role as keyof typeof ROLE] ?? u.role}</span><span className="hint">{facilities.find((f) => f.id === u.facilityId)?.name ?? (u.facilityId ?? "all facilities")}</span>
          <button type="button" className="verdict wrong" disabled={busy} onClick={() => confirm(`Remove access for ${u.email}?`) && call({ action: "remove", id: u.id })}>Remove access</button></li>)}
          {!users.length && <li className="hint">No accounts yet. The demo roles on the sign-in page work without one.</li>}</ul>
      </section>
      <section className="card pane" style={{ display: "grid", gap: 12 }}>
        <h2>Add a person</h2>
        {!canCreate && <p className="hint">Set FIREBASE_WEB_API_KEY to create accounts here.</p>}
        <form style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }} onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; if (await call(Object.fromEntries(new FormData(f)))) f.reset(); }}>
          <label>Email<br /><input name="email" type="email" required autoComplete="off" /></label>
          <label>Password (8+)<br /><input name="password" type="password" minLength={8} required autoComplete="new-password" /></label>
          <label>Role<br /><select name="role" value={role} onChange={(e) => setRole(e.target.value)}>{Object.entries(ROLE).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
          {role !== "ministry_monitor" && <label>Facility<br /><select name="facilityId" required>{facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>}
          <button className="pill" disabled={busy || !canCreate}>Add</button>
        </form>
        {msg && <p role="status" className="hint">{msg}</p>}
      </section>
    </>
  );
}
