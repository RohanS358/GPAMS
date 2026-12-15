"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Step = { sel?: string; title: string; text: string };
const STEPS: Step[] = [
  { title: "Welcome to AushadhiLens", text: "This two-minute tour shows where everything is. Use Next, or the arrow keys. Esc skips it, and you can replay it any time with the ? button." },
  { sel: ".dx-acts .dx-primary", title: "Check a bill", text: "Start here. Photograph or upload a supplier bill. Every line is read, priced and checked, with the evidence beside each flag." },
  { sel: ".dx-kpis", title: "This month at a glance", text: "Bills checked, flags raised and money at risk, each against the 30 days before. Green is good, red needs a look." },
  { sel: "#todo", title: "Needs your attention", text: "Flags waiting for an answer, reports and stock problems. Press the button on a row to deal with it." },
  { sel: "#first", title: "Open these first", text: "The flagged bills with the most money at risk, highest first. A flag means worth checking, never proof of wrongdoing." },
  { sel: ".dx-nav", title: "Everything else is in the menu", text: "Bills, cases, suppliers, regions, reports, audit trail, settings and team. The menu follows your role, so you only see what you can use." },
  { sel: ".dx-search", title: "Search", text: "Type a supplier, a medicine or a bill number to jump to the matching bills." },
  { sel: ".dx-header .dx-menu", title: "Notifications", text: "The number is how many things need you. Open it to see them and jump straight there." },
  { sel: ".dx-user", title: "You and your language", text: "Switch between English and Nepali, or sign out, from here." },
  { title: "You are ready", text: "Open a flagged bill, mark each flag valid, explained or wrong, and the dashboard updates. Press ? if you want the tour again." },
];
const KEY = "dx-tour-done";
const visible = (el: Element | null) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth; };

/** First-visit walkthrough of the dashboard. Steps whose target is not on screen (phone menu, signed out) are skipped. */
export default function Tour() {
  const path = usePathname();
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const pop = useRef<HTMLDivElement>(null);

  const start = useCallback(() => { setSteps(STEPS.filter((s) => !s.sel || visible(document.querySelector(s.sel)))); setI(0); }, []);
  const stop = useCallback(() => { localStorage.setItem(KEY, "1"); setSteps(null); }, []);
  useEffect(() => { if (path === "/dashboard" && !localStorage.getItem(KEY)) { const t = setTimeout(start, 600); return () => clearTimeout(t); } }, [path, start]);

  const step = steps?.[i];
  const place = useCallback(() => {
    const el = step?.sel ? document.querySelector(step.sel) : null;
    const r = el?.getBoundingClientRect() ?? null;
    setBox(r);
    const h = pop.current?.offsetHeight ?? 180, w = Math.min(340, innerWidth - 24);
    if (!r) return setPos({ top: Math.max(12, (innerHeight - h) / 2), left: (innerWidth - w) / 2 });
    const below = r.bottom + 12 + h <= innerHeight, above = r.top - 12 - h >= 0;
    const top = below ? r.bottom + 12 : above ? r.top - 12 - h : Math.max(12, innerHeight - h - 12);
    setPos({ top, left: Math.min(Math.max(12, r.left), innerWidth - w - 12) });
  }, [step]);
  useLayoutEffect(() => {
    if (!step) return;
    const el = step.sel ? document.querySelector(step.sel) : null;
    el?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    place();
    const t = setTimeout(place, 350); // after the smooth scroll settles
    addEventListener("resize", place); addEventListener("scroll", place, true);
    return () => { clearTimeout(t); removeEventListener("resize", place); removeEventListener("scroll", place, true); };
  }, [step, place]);
  useEffect(() => {
    if (!steps) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
      else if (e.key === "ArrowRight") setI((n) => Math.min(n + 1, steps.length - 1));
      else if (e.key === "ArrowLeft") setI((n) => Math.max(n - 1, 0));
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [steps, stop]);

  const last = steps ? i === steps.length - 1 : false;
  return (
    <>
      {path === "/dashboard" && !steps && <button type="button" className="dx-tour-btn" onClick={start} aria-label="Replay the dashboard tour" title="Replay the tour">?</button>}
      {steps && step && (
        <div className="dx-tour">
          <div className="dx-tour-block" data-dim={box ? undefined : ""} onClick={stop} />
          {box && <div className="dx-tour-spot" style={{ top: box.top - 6, left: box.left - 6, width: box.width + 12, height: box.height + 12 }} />}
          <div ref={pop} className="dx-tour-pop" role="dialog" aria-modal="true" aria-label="Dashboard tour" style={{ top: pos?.top, left: pos?.left, visibility: pos ? "visible" : "hidden" }}>
            <p className="dx-tour-n">Step {i + 1} of {steps.length}</p>
            <h2>{step.title}</h2>
            <p aria-live="polite">{step.text}</p>
            <div className="dx-tour-acts">
              <button type="button" className="dx-btn" onClick={stop}>{last ? "Close" : "Skip"}</button>
              {i > 0 && <button type="button" className="dx-btn" onClick={() => setI(i - 1)}>Back</button>}
              <button type="button" className="dx-btn dx-primary" autoFocus onClick={() => (last ? stop() : setI(i + 1))}>{last ? "Finish" : "Next"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
