"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "../dx/icons";
import { TITLES } from "@/lib/reasons";
import { SAMPLES } from "@/lib/samples";

/** Bottom-right button: 18 made-up test bills (photo and PDF) to try the bill check with your own Gemini key. */
export default function SampleBills() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  async function use(id: string, ext: "png" | "jpg" | "pdf") {
    setBusy(id + ext); setErr("");
    try {
      const r = await fetch(`/samples/${id}.${ext}`);
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      window.dispatchEvent(new CustomEvent("al-sample", { detail: new File([blob], `${id}.${ext}`, { type: ext === "pdf" ? "application/pdf" : ext === "jpg" ? "image/jpeg" : "image/png" }) }));
      setOpen(false);
      scrollTo({ top: 0, behavior: "smooth" });
    } catch { setErr("Could not load that file. Try again."); }
    setBusy(null);
  }

  return (
    <>
      <button type="button" className="sb-fab" aria-expanded={open} aria-controls="sb-panel" onClick={() => setOpen((o) => !o)}>
        <Icon name="bills" size={18} /><span>Sample bills</span><b>{SAMPLES.length}</b>
      </button>
      {open && (
        <section id="sb-panel" className="sb-panel" aria-label="Sample bills">
          <header>
            <div><h2>Test bills</h2><p>Made-up bills (invented supplier and hospital) for trying the check. Reading uses your own Gemini key.</p>
              <Link href="/dashboard/settings" className="pill sb-key"><Icon name="key" size={16} />Add Gemini API key</Link>
            </div>
            <button type="button" className="sb-x" aria-label="Close" onClick={() => setOpen(false)}>×</button>
          </header>
          {err && <p className="error" role="alert">{err}</p>}
          <ul>
            {SAMPLES.map((s) => (
              <li key={s.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/samples/thumb/${s.id}.webp`} alt={`Sample bill ${s.id}`} width={60} height={84} loading="lazy" />
                <div>
                  <b>{s.id}</b> <span className="hint">{s.lines} line{s.lines === 1 ? "" : "s"}</span>
                  <p className="hint sb-kind">{s.label}</p>
                  <p className="hint">Should flag: {s.flags.length ? s.flags.map((f) => TITLES[f as keyof typeof TITLES]?.en ?? f).join(", ") : "nothing"}</p>
                  <span className="acts">
                    <button type="button" className="verdict" disabled={busy !== null} onClick={() => use(s.id, s.ext)}>{busy === s.id + s.ext ? "…" : "Check image"}</button>
                    <button type="button" className="verdict" disabled={busy !== null} onClick={() => use(s.id, "pdf")}>{busy === s.id + "pdf" ? "…" : "Check PDF"}</button>
                    <a className="textlink" href={`/samples/${s.id}.${s.ext}`} download>Download</a>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
