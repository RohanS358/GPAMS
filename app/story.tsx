"use client";

import { useEffect, useRef, useState } from "react";
import type { ReadBill } from "@/lib/read-bill";
import { checkBills, type Flag } from "@/lib/rules";
import { reason, TITLES } from "@/lib/reasons";
import known from "@/data/story-s01.json";

const KNOWN = known as ReadBill;
const STEP_MS = 350;
const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

/** B-42: read sample bill S01 live, then check it line by line with the money at risk climbing. If the live reader is
 * busy or unreachable, the bill's known values play instead, and the page says so. */
export default function Story() {
  const [bill, setBill] = useState<ReadBill | null>(null);
  const [source, setSource] = useState<"live" | "known" | null>(null);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(0);
  const [counter, setCounter] = useState(0);
  const flags: Flag[] = bill ? checkBills([bill]) : [];
  const target = flags.filter((f) => f.line < shown).reduce((t, f) => t + f.moneyAtRisk, 0);
  const raf = useRef(0);

  async function play() {
    setBusy(true); setBill(null); setShown(0); setCounter(0);
    let read: ReadBill | null = null;
    try {
      const img = await (await fetch("/story/S01.png")).blob();
      const res = await fetch("/api/read-bill", { method: "POST", body: img, headers: { "content-type": "image/png" }, signal: AbortSignal.timeout(100_000) });
      if (res.ok) read = await res.json();
    } catch {}
    setSource(read?.lines?.length ? "live" : "known");
    setBill(read?.lines?.length ? read : KNOWN);
    setBusy(false);
  }

  // Lines appear one by one (all at once for people who prefer less motion).
  useEffect(() => {
    if (!bill) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(bill.lines.length);
    if (shown >= bill.lines.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [bill, shown]);

  // The counter climbs to the money at risk found so far.
  useEffect(() => {
    const from = counter, start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 600);
      setCounter(from + (target - from) * k);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const done = bill && shown >= bill.lines.length;
  return (
    <div className="story-play">
      <div className="story-bill">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/story/S01.png" alt="Sample bill S01: a phone photo of a supplier's bill to Sample District Hospital A, 12 medicine lines" />
      </div>
      <div className="story-check">
        <button type="button" className="pill" onClick={play} disabled={busy}>
          {busy ? "Reading the bill…" : bill ? "Play again" : "Read this bill"}
        </button>
        {busy && <p className="hint">Gemini reads the photo (up to a minute); then the rules, in code, check each line.</p>}
        {bill && (
          <>
            <p className="counter" aria-live="polite"><span>{rs(counter)}</span> worth checking</p>
            <ol className="story-lines">
              {bill.lines.slice(0, shown).map((l, i) => {
                const fl = flags.filter((f) => f.line === i);
                return (
                  <li key={i} className={fl.length ? "hit" : undefined}>
                    <span className="mark" aria-hidden>{fl.length ? "!" : "✓"}</span>
                    <div>
                      <span>{l.printedName.value ?? `Line ${i + 1}`}</span>
                      {fl.map((f) => (
                        <p key={f.rule} className="story-flag"><b>{TITLES[f.rule].en}:</b> {reason(f, "en")} <span className="risk">{rs(f.moneyAtRisk)}</span></p>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ol>
            {done && (
              <p className="meta">
                {source === "live" ? "Read live by Gemini just now. " : "The live reader is busy, so this plays the bill's known values. "}
                Gemini only reads; the flags come from rules in code. A flag is a reason to check, not proof of wrongdoing.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
