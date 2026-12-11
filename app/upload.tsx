"use client";

import { useState } from "react";
import type { Field, ReadBill } from "@/lib/read-bill";

const MAX_MB = 10;
const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";

function Cell({ f, money }: { f: Field<string | number>; money?: boolean }) {
  const v = f.value === null ? "—" : money && typeof f.value === "number" ? f.value.toLocaleString("en-IN", { minimumFractionDigits: 2 }) : String(f.value);
  return <td className={f.confidence === "low" ? "low" : undefined} title={f.confidence === "low" ? "Read with low confidence" : undefined}>{v}</td>;
}

export default function Upload() {
  const [state, setState] = useState<{ busy?: boolean; error?: string; bill?: ReadBill }>({});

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

  const { busy, error, bill } = state;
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
          <div className="scroll">
            <table>
              <thead>
                <tr><th>#</th><th>On the bill</th><th>Matched HIB item</th><th>HIB rate</th><th>Qty</th><th>Rate</th><th>Amount</th><th>Batch</th><th>Mfg</th><th>Expiry</th></tr>
              </thead>
              <tbody>
                {bill.lines.map((l, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <Cell f={l.printedName} />
                    <td className={!l.match || l.match.confidence === "low" ? "low" : undefined}>{l.match ? l.match.name : "No match: needs a person"}</td>
                    <td>{l.match?.rate.toFixed(2) ?? "—"}</td>
                    <Cell f={l.quantity} /><Cell f={l.unitPrice} money /><Cell f={l.amount} money />
                    <Cell f={l.batch} /><Cell f={l.mfgDate} /><Cell f={l.expiryDate} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">Shaded cells were read or matched with low confidence. Nothing here is checked by the rules yet.</p>
        </section>
      )}
    </>
  );
}
