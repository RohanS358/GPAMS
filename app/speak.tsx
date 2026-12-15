"use client";

import { useState } from "react";

/** Read a text aloud with the browser's own voices (no server, no key). Nepali if the device has a voice for it, else Hindi. */
export default function Speak({ text, lang = "ne" }: { text: string; lang?: "ne" | "en" }) {
  const [note, setNote] = useState<string | null>(null);
  if (typeof window !== "undefined" && !("speechSynthesis" in window)) return null;
  const go = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const want = lang === "ne" ? ["ne", "hi"] : ["en"];
    const voice = want.map((p) => synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(p))).find(Boolean);
    if (!voice) return setNote(lang === "ne" ? "This device has no Nepali voice. Install one in the system settings." : "No voice available.");
    setNote(null);
    u.voice = voice; u.lang = voice.lang;
    synth.speak(u);
  };
  return <><button type="button" className="verdict" onClick={go} aria-label={lang === "ne" ? "Listen in Nepali" : "Listen"}>🔊 {lang === "ne" ? "सुन्नुहोस्" : "Listen"}</button>{note && <span className="hint" role="status"> {note}</span>}</>;
}
