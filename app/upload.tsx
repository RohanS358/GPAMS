"use client";

import { useState } from "react";
import type { BillLine, Field, ReadBill } from "@/lib/read-bill";
import { usable } from "@/lib/fields";

const MAX_MB = 10;
const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";
type Key = keyof BillLine;
type Line = ReadBill["lines"][number];
const NUMERIC: Key[] = ["quantity", "unitPrice", "amount"];
const SHOWN: [Key, string][] = [
  ["pack", "Pack"], ["quantity", "Qty"], ["unitPrice", "Rate"], ["amount", "Amount"], ["batch", "Batch"], ["mfgDate", "Mfg"], ["expiryDate", "Expiry"],
];

const show = (v: string | number | null, money?: boolean) =>
  v === null ? "—" : money && typeof v === "number" ? v.toLocaleString("en-IN", { minimumFractionDigits: 2 }) : String(v);

/** B-08: a weak value is an input; editing it or pressing the tick confirms it. */
function Cell({ f, name, money, onSet }: { f: Field<string | number>; name: string; money?: boolean; onSet: (v: string | number | null) => void }) {
  if (usable(f)) return <td className={f.confirmed ? "confirmed" : undefined}>{show(f.value, money)}</td>;
  return (
    <td className="low">
      <span className="fix">
        <input aria-label={`${name}, read with low confidence`} defaultValue={f.value ?? ""} size={Math.max(4, String(f.value ?? "").length)}
          onBlur={(e) => e.target.value !== String(f.value ?? "") && onSet(e.target.value)} />
        <button type="button" className="tick" aria-label={`${name} is right`} onClick={() => onSet(f.value)}>✓</button>
      </span>
    </td>
  );
}

function MatchCell({ l, onSet }: { l: Line; onSet: (m: Line["match"]) => void }) {
  if (!l.match || usable(l.match)) return <td className={l.match?.confirmed ? "confirmed" : undefined}>{l.match?.name ?? "Not on the HIB list"}</td>;
  const m = l.match;
  return (
    <td className="low">
      <span className="fix">
        {m.name}?
        <button type="button" className="tick" aria-label={`${m.name} is the right item`} onClick={() => onSet({ ...m, confirmed: true })}>✓</button>
        <button type="button" className="tick" aria-label="Not this item" onClick={() => onSet(null)}>✕</button>
      </span>
    </td>
  );
}

export default function Upload() {
  const [state, setState] = useState<{ busy?: boolean; error?: string; bill?: ReadBill }>({});
  const { busy, error, bill } = state;

  async function send(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setState({ error: `The file is over ${MAX_MB} MB.` });
    setState({ busy: true });
    try {
      const res = await fetch("/api/read-bill", { method: "POST", body: file, headers: { "content-type": file.type || "application/octet-stream" } });
      const body = await res.json();
      setState(res.ok ? { bill: body } : { error: body.error });
    } catch {
      setState({ error: "The upload didn't go through. Check your connection and try again." });
    }
  }

  const setLine = (i: number, change: (l: Line) => Line) =>
    setState((s) => (s.bill ? { bill: { ...s.bill, lines: s.bill.lines.map((l, j) => (j === i ? change(l) : l)) } } : s));

  const setField = (i: number, key: Key, raw: string | number | null) =>
    setLine(i, (l) => {
      const text = raw === null ? "" : String(raw).trim();
      const value = text === "" ? null : NUMERIC.includes(key) ? Number(text.replace(/,/g, "")) : text;
      if (typeof value === "number" && Number.isNaN(value)) return l; // not a number: stays unconfirmed
      return { ...l, [key]: { value, confidence: l[key].confidence, confirmed: true } };
    });

  const waiting = bill?.lines.reduce((n, l) => n + SHOWN.filter(([k]) => !usable(l[k])).length + (l.match && !usable(l.match) ? 1 : 0), 0) ?? 0;

  return (
    <>
      <label className="card drop">
        <span className="pill">{busy ? "Reading the bill…" : "Choose a bill photo or PDF"}</span>
        <span className="hint">JPEG, PNG, WebP, HEIC or PDF, up to {MAX_MB} MB</span>
        <input type="file" accept={ACCEPT} disabled={busy} onChange={(e) => send(e.target.files?.[0])} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      {bill && (
        <section className="card result">
          <p className="meta">
            {bill.supplier.value ?? "Unknown supplier"} · Bill {bill.billNo.value ?? "—"} · {bill.billDate.value ?? "no date"} ·{" "}
            {bill.lines.length} lines
          </p>
          <p className={waiting ? "need" : "hint"} role="status">
            {waiting
              ? `${waiting} ${waiting === 1 ? "value was" : "values were"} hard to read. Check against the bill: correct it, or press ✓. Rules skip a value until then.`
              : "Every value is read clearly or confirmed."}
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr><th>#</th><th>On the bill</th><th>Matched HIB item</th><th>HIB rate</th>{SHOWN.map(([k, h]) => <th key={k}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {bill.lines.map((l, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{l.printedName.value ?? "—"}</td>
                    <MatchCell l={l} onSet={(m) => setLine(i, (x) => ({ ...x, match: m }))} />
                    <td>{l.match && usable(l.match) ? l.match.rate.toFixed(2) : "—"}</td>
                    {SHOWN.map(([k, h]) => (
                      <Cell key={k} f={l[k] as Field<string | number>} name={`Line ${i + 1} ${h}`} money={k === "unitPrice" || k === "amount"} onSet={(v) => setField(i, k, v)} />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
