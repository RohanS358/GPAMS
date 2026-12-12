"use client";

import { useState } from "react";

type Facility = { id: string; name: string; items: string[] };
type Result = { answer: "stock" | "supply" | "order"; facts: string[]; item: string; logged: boolean };

const ANSWER = {
  stock: { title: "Stock should be there: worth checking", ne: "मौज्दात हुनुपर्ने: जाँच गर्नुहोस्", next: "Check the store and the bin card before anyone buys outside." },
  supply: { title: "Real shortage: supply problem", ne: "साँच्चै अभाव: आपूर्तिको समस्या", next: "Fix the supply cause. This is not a sign of misconduct." },
  order: { title: "Real shortage: order now", ne: "साँच्चै अभाव: अहिले नै माग गर्नुहोस्", next: "Stock is below the emergency order point and nothing is on the way." },
};

export default function Check({ facilities }: { facilities: Facility[] }) {
  const [fid, setFid] = useState(facilities[0]?.id ?? "");
  const items = facilities.find((f) => f.id === fid)?.items ?? [];
  const [item, setItem] = useState(items[0] ?? "");
  const [res, setRes] = useState<Result | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    const r = await fetch("/api/stockout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ facilityId: fid, item }) }).catch(() => null);
    if (!r?.ok) return setState("failed");
    setRes(await r.json());
    setState("idle");
  }

  const a = res && ANSWER[res.answer];
  return (
    <>
      <form className="card result" onSubmit={go}>
        {facilities.length > 1 && (
          <label>Facility
            <select value={fid} onChange={(e) => { setFid(e.target.value); setItem(facilities.find((f) => f.id === e.target.value)?.items[0] ?? ""); setRes(null); }}>
              {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
        )}
        <label>Item reported out of stock
          <select value={item} onChange={(e) => { setItem(e.target.value); setRes(null); }}>
            {items.map((i) => <option key={i}>{i}</option>)}
          </select>
        </label>
        <button className="pill" disabled={state === "busy" || !item}>{state === "busy" ? "Checking…" : "Check the claim"}</button>
        {state === "failed" && <p className="error" role="alert">The check failed. Try again.</p>}
      </form>
      {res && a && (
        <section className={`card result answer ${res.answer}`} aria-live="polite">
          <h2>{a.title}</h2>
          <p lang="ne" className="meta">{a.ne}</p>
          <ul>{res.facts.map((f) => <li key={f}>{f}</li>)}</ul>
          <p><strong>Next:</strong> {a.next}</p>
          <p className="meta">Checked against the stock records (eLMIS levels, handbook 2079 Ch.2 §3). This check is ours, not a legal rule.{res.logged ? "" : " (Not logged: storage is unavailable.)"}</p>
        </section>
      )}
    </>
  );
}
