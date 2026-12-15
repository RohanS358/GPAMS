"use client";

import { useState } from "react";

const TYPES: [string, string, string][] = [
  ["overcharge", "Charged more than it should cost", "बढी मूल्य लिइयो"], ["expired", "Expired or near-expiry medicine", "म्याद सकिएको वा सकिन लागेको औषधि"],
  ["buy_outside", "Told to buy medicine outside", "बाहिरबाट औषधि किन्न भनियो"], ["no_stock", "Medicine not available", "औषधि उपलब्ध छैन"], ["other", "Something else", "अरू केही"],
];

/** Shrinks a photo in the browser to a small JPEG (under about 400 KB) before it is sent. */
async function shrink(f: File): Promise<string> {
  const bmp = await createImageBitmap(f);
  const scale = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  for (const q of [0.75, 0.6, 0.45, 0.3]) { const d = c.toDataURL("image/jpeg", q); if (d.length < 450_000) return d; }
  return c.toDataURL("image/jpeg", 0.2);
}

export default function Form({ ne }: { ne: boolean }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const [msg, setMsg] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const t = (en: string, np: string) => (ne ? np : en);
  if (state === "done") return <p className="card empty" role="status">{t("Thank you. Your report was received. We kept no name or contact.", "धन्यवाद। तपाईंको जानकारी प्राप्त भयो। हामीले नाम वा सम्पर्क राखेका छैनौं।")} <code>{msg}</code></p>;
  return (
    <form className="card pane" style={{ display: "grid", gap: 12, maxWidth: 640 }} onSubmit={async (e) => {
      e.preventDefault();
      setState("busy");
      const body = { ...Object.fromEntries(new FormData(e.currentTarget)), photo };
      const r = await fetch("/api/reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
      const d = await r?.json().catch(() => null);
      if (r?.ok) { setMsg(d.id); setState("done"); } else { setMsg(d?.error ?? t("Could not send. Try again.", "पठाउन सकिएन। फेरि प्रयास गर्नुहोस्।")); setState("failed"); }
    }}>
      <label>{t("What happened", "के भयो")}<br /><select name="type" required>{TYPES.map(([v, en, np]) => <option key={v} value={v}>{t(en, np)}</option>)}</select></label>
      <label>{t("Hospital or pharmacy", "अस्पताल वा फार्मेसी")}<br /><input name="place" maxLength={120} /></label>
      <label>{t("District", "जिल्ला")}<br /><input name="district" maxLength={60} /></label>
      <label>{t("Medicine", "औषधि")}<br /><input name="medicine" maxLength={120} /></label>
      <label>{t("Amount you were asked to pay (Rs)", "तपाईंसँग मागिएको रकम (रु)")}<br /><input name="amount" type="number" min="0" step="0.01" /></label>
      <label>{t("Tell us what happened", "के भयो लेख्नुहोस्")}<br /><textarea name="text" rows={4} required minLength={10} maxLength={1000} style={{ width: "100%", font: "inherit" }} /></label>
      <label>{t("Photo of the bill or medicine (optional)", "बिल वा औषधिको फोटो (ऐच्छिक)")}<br /><input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; setPhoto(f ? await shrink(f).catch(() => undefined) : undefined); }} /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden style={{ position: "absolute", left: -9999 }} />
      <p className="hint">{t("Do not write your name or phone number. We do not collect them.", "आफ्नो नाम वा फोन नम्बर नलेख्नुहोस्। हामी ती संकलन गर्दैनौं।")}</p>
      <button className="pill" disabled={state === "busy"}>{state === "busy" ? "…" : t("Send report", "जानकारी पठाउनुहोस्")}</button>
      {state === "failed" && <p className="error" role="alert">{msg}</p>}
    </form>
  );
}
