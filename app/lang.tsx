"use client";
import { useEffect, useState } from "react";

const CHOICES = [["en", "English"], ["ne", "नेपाली"], ["both", "Both"]] as const;

// B-81: which language flags, reasons, case letters and answers show in. Text is written in both; this only hides one.
// Remembered in this browser; the head script in layout.tsx applies it before the page paints.
export default function Lang() {
  const [lang, setLang] = useState("both");
  useEffect(() => setLang(localStorage.getItem("al-lang") ?? "both"), []);
  const pick = (v: string) => {
    localStorage.setItem("al-lang", v);
    document.documentElement.dataset.lang = v;
    setLang(v);
  };
  return (
    <div className="lang" role="group" aria-label="Language">
      {CHOICES.map(([v, label]) => (
        <button key={v} type="button" lang={v === "ne" ? "ne" : undefined} aria-pressed={lang === v} onClick={() => pick(v)}>{label}</button>
      ))}
    </div>
  );
}
