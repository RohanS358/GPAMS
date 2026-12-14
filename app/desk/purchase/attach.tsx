"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Read = { kind: string; number: string | null; date: string | null; invoiceNo: string | null; orderNo: string | null };

// B-80: attach a step's record. Gemini reads it; code files it only if it belongs to this purchase.
export default function Attach({ orderId, kind, label, sample }: { orderId: string; kind: string; label: string; sample?: string }) {
  const router = useRouter();
  const [state, setState] = useState<{ busy?: boolean; error?: string; read?: Read; filed?: boolean; why?: string }>({});

  async function send(body: Blob) {
    setState({ busy: true });
    const res = await fetch(`/api/documents?order=${encodeURIComponent(orderId)}&kind=${kind}`, { method: "POST", body }).catch(() => null);
    const out = await res?.json().catch(() => null);
    if (!res?.ok || !out) return setState({ error: out?.error ?? "The upload didn't go through. Try again." });
    setState(out);
    if (out.filed) router.refresh(); // the same rules run again on the page
  }
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) send(f);
  };
  const trySample = async () => {
    const img = await fetch(sample!).then((r) => r.blob()).catch(() => null);
    if (img) send(img);
  };
  const r = state.read;

  return (
    <div className="attach">
      {state.busy ? (
        <p className="reading" role="status"><span className="spinner" aria-hidden /> Gemini is reading the {label.toLowerCase()}…</p>
      ) : (
        <div className="picks">
          <label className="pill ghost">
            Attach the {label.toLowerCase()}
            <input type="file" accept="image/*,application/pdf" onChange={pick} />
          </label>
          {sample && <button type="button" className="pill" onClick={trySample}>Try the sample {label.toLowerCase()}</button>}
        </div>
      )}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {r && (
        <p className={state.filed ? "hint" : "need"} role="status">
          Gemini read: {r.kind.replace("_", " ")} {r.number ?? "(no number)"}, dated {r.date ?? "(not read)"}, invoice {r.invoiceNo ?? "(not read)"}.{" "}
          {state.filed ? "Filed against this purchase; the checks below have run again." : `Not filed: ${state.why}`}
        </p>
      )}
    </div>
  );
}

/** Take the attached document off, so the step goes back to what the records hold. */
export function Remove({ orderId, kind }: { orderId: string; kind: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" className="pill ghost" disabled={busy} onClick={async () => {
      setBusy(true);
      await fetch(`/api/documents?order=${encodeURIComponent(orderId)}&kind=${kind}`, { method: "DELETE" }).catch(() => null);
      router.refresh();
    }}>{busy ? "Removing…" : "Remove"}</button>
  );
}
