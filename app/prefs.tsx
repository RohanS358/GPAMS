"use client";

import { useEffect, useState } from "react";

const apply = (mode: string, font: string) => {
  const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.mode = dark ? "dark" : "light";
  document.documentElement.dataset.font = font;
};

// Footer control: theme and font, remembered in this browser. The head script in layout.tsx applies them on every page.
export default function Prefs() {
  const [mode, setMode] = useState("system");
  const [font, setFont] = useState("figtree");
  useEffect(() => {
    setMode(localStorage.getItem("al-mode") ?? "system");
    setFont(localStorage.getItem("al-font") ?? "figtree");
  }, []);
  const pick = (key: "mode" | "font", value: string) => {
    const next = { mode, font, [key]: value };
    localStorage.setItem(`al-${key}`, value);
    setMode(next.mode); setFont(next.font);
    // one crossfade of the whole page where the browser supports it
    document.startViewTransition?.(() => apply(next.mode, next.font)) ?? apply(next.mode, next.font);
  };
  return (
    <div className="prefs">
      <label>Theme
        <select value={mode} onChange={(e) => pick("mode", e.target.value)}>
          <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
        </select>
      </label>
      <label>Font
        <select value={font} onChange={(e) => pick("font", e.target.value)}>
          <option value="figtree">Figtree</option><option value="jakarta">Plus Jakarta Sans</option><option value="mono">JetBrains Mono</option>
        </select>
      </label>
    </div>
  );
}
