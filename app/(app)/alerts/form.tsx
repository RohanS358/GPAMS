"use client";

import { useState } from "react";

export default function Form({ ne, off }: { ne: boolean; off?: string }) {
  const t = (en: string, np: string) => (ne ? np : en);
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const [err, setErr] = useState("");
  async function post(body: object) {
    setState("busy");
    const r = await fetch("/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (r?.ok) setState("done"); else { setErr(d?.error ?? t("Could not send. Try again.", "पठाउन सकिएन। फेरि प्रयास गर्नुहोस्।")); setState("failed"); }
  }
  if (off) return state === "done" ? <p className="card empty" role="status">{t("You will get no more alerts.", "तपाईंले अब सूचना पाउनुहुने छैन।")}</p> : (
    <p><button className="pill" disabled={state === "busy"} onClick={() => post({ off })}>{t("Stop my alerts", "मेरो सूचना बन्द गर्नुहोस्")}</button>{state === "failed" && <span className="error" role="alert"> {err}</span>}</p>
  );
  if (state === "done") return <p className="card empty" role="status">{t("You are signed up. We will message you if a recall names one of your medicines.", "तपाईं दर्ता हुनुभयो। तपाईंको औषधि फिर्ता सूचनामा परे हामी सन्देश पठाउँछौं।")}</p>;
  return (
    <form className="card pane" style={{ display: "grid", gap: 12, maxWidth: 560 }} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); post({ contact: f.get("contact"), terms: f.get("terms"), consent: f.get("consent") === "on", website: f.get("website") }); }}>
      <label>{t("Phone number or email", "फोन नम्बर वा इमेल")}<br /><input name="contact" required autoComplete="off" /></label>
      <label>{t("Medicines you use (separate with commas)", "तपाईंले प्रयोग गर्ने औषधि (अल्पविरामले छुट्याउनुहोस्)")}<br /><input name="terms" required placeholder="Ondansetron, Calpol" style={{ width: "100%" }} /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden style={{ position: "absolute", left: -9999 }} />
      <label style={{ display: "flex", gap: 8 }}><input type="checkbox" name="consent" style={{ minHeight: 0 }} /> {t("I agree to be messaged about recalls of these medicines. I can stop at any time.", "यी औषधिको फिर्ता सूचनाबारे सन्देश पाउन म सहमत छु। म जुनसुकै बेला रोक्न सक्छु।")}</label>
      <button className="pill" disabled={state === "busy"}>{t("Sign up", "दर्ता गर्नुहोस्")}</button>
      {state === "failed" && <p className="error" role="alert">{err}</p>}
    </form>
  );
}
