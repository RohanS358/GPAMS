"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { BillLine, Field, ReadBill } from "@/lib/read-bill";
import { usable } from "@/lib/fields";
import { checkBills, SETTINGS, type Flag } from "@/lib/rules";
import { reason, TITLES } from "@/lib/reasons";
import Crop from "./crop";
import s01 from "@/data/s01-gemini-read.json";

const MAX_MB = 10;
const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";
type Key = Exclude<keyof BillLine, "box">;
type Line = ReadBill["lines"][number];
const NUMERIC: Key[] = ["quantity", "unitPrice", "amount"];
const SHOWN: [Key, string][] = [
  ["pack", "Pack"], ["quantity", "Qty"], ["unitPrice", "Rate"], ["amount", "Amount"], ["batch", "Batch"], ["mfgDate", "Mfg"], ["expiryDate", "Expiry"],
];

const show = (v: string | number | null, money?: boolean) =>
  v === null ? "—" : money && typeof v === "number" ? v.toLocaleString("en-IN", { minimumFractionDigits: 2 }) : String(v);

/** B-08: a weak value is an input; editing it or pressing the tick confirms it. */
function Cell({ f, name, money, onSet }: { f: Field<string | number>; name: string; money?: boolean; onSet: (v: string | number | null) => void }) {
  if (usable(f)) return <td className={f.confirmed ? "confirmed" : undefined}>{show(f.value, money)}</td>;
  return (
    <td className="low">
      <span className="fix">
        <input aria-label={`${name}, read with low confidence`} defaultValue={f.value ?? ""} size={Math.max(4, String(f.value ?? "").length)}
          onBlur={(e) => e.target.value !== String(f.value ?? "") && onSet(e.target.value)} />
        <button type="button" className="tick" aria-label={`${name} is right`} onClick={() => onSet(f.value)}>✓</button>
      </span>
    </td>
  );
}

function MatchCell({ l, onSet }: { l: Line; onSet: (m: Line["match"]) => void }) {
  if (!l.match || usable(l.match)) return <td className={l.match?.confirmed ? "confirmed" : undefined}>{l.match?.name ?? "Not on the HIB list"}</td>;
  const m = l.match;
  return (
    <td className="low">
      <span className="fix">
        {m.name}?
        <button type="button" className="tick" aria-label={`${m.name} is the right item`} onClick={() => onSet({ ...m, confirmed: true })}>✓</button>
        <button type="button" className="tick" aria-label="Not this item" onClick={() => onSet(null)}>✕</button>
      </span>
    </td>
  );
}

/** One flag: what, where, how much, why (in both languages), and the line cut from the bill. Never "fraud" (rule 2). */
function FlagCard({ f, line, image }: { f: Flag; line: Line; image?: string }) {
  const money = f.moneyAtRisk.toLocaleString("en-IN", { maximumFractionDigits: 0 });
  return (
    <li className="flag" id={`flag-${f.line + 1}-${f.rule}`}>
      <div className="flag-top">
        <b className="en">{TITLES[f.rule].en}</b> <span lang="ne">{TITLES[f.rule].ne}</span>
        <a href={`#line-${f.line + 1}`}>Line {f.line + 1}</a>
        <span className="risk">Rs {money} at risk</span>
      </div>
      <p className="en">{reason(f, "en")}</p>
      <p lang="ne">{reason(f, "ne")}</p>
      {image && line.box?.length === 4 ? (
        <div className="crop-wrap"><Crop src={image} box={line.box} label={`Line ${f.line + 1} as printed on the bill`} /></div>
      ) : (
        <p className="hint">On the bill: {line.printedName.value ?? `line ${f.line + 1}`}</p>
      )}
    </li>
  );
}

export default function Upload() {
  const [state, setState] = useState<{ busy?: boolean; error?: string; bill?: ReadBill; image?: string; sample?: boolean }>({});
  const [saved, setSaved] = useState<"saving" | "saved" | "failed" | null>(null);
  const [joined, setJoined] = useState<string | null>(null);
  const [minShelfMonths, setMinShelf] = useState(SETTINGS.minShelfMonths);
  const { busy, error, bill, image, sample } = state;
  // B-16: the rules run on every change, so confirming a value can raise or clear a flag at once.
  const flags = useMemo(() => (bill ? checkBills([bill], { ...SETTINGS, minShelfMonths }) : []), [bill, minShelfMonths]);
  const byLine = (i: number) => flags.filter((f) => f.line === i);
  const atRisk = flags.reduce((t, f) => t + f.moneyAtRisk, 0);

  async function send(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setState({ error: `The file is over ${MAX_MB} MB.` });
    if (image) URL.revokeObjectURL(image);
    setSaved(null);
    setState({ busy: true });
    try {
      const res = await fetch("/api/read-bill", { method: "POST", body: file, headers: { "content-type": file.type || "application/octet-stream" } });
      // A timeout or proxy error answers with HTML, not our JSON: say what happened in plain words.
      const body = await res.json().catch(() => ({ error: res.status === 504 || res.status === 408
        ? "Reading took too long. Try again, or try a smaller or sharper photo."
        : "Something went wrong on our side. Try again in a minute." }));
      setState(res.ok ? { bill: body, image: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined } : { error: body.error });
    } catch {
      setState({ error: "The upload didn't go through. Check your connection and try again." });
    }
  }

  // B-73: Gemini's real reading of sample bill S01 (saved 15 Dec 2026 from the live reader), so anyone can see a full
  // result in one click without spending a Gemini call. The same rules run on it as on an upload.
  function trySample() {
    if (image?.startsWith("blob:")) URL.revokeObjectURL(image);
    setSaved(null);
    setState({ bill: s01 as ReadBill, image: "/story/S01.png", sample: true });
  }

  async function save() {
    setSaved("saving");
    const res = await fetch("/api/bills", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(bill) }).catch(() => null);
    setJoined(res?.ok ? (await res.json().catch(() => null))?.facilityId ?? null : null);
    setSaved(res?.ok ? "saved" : "failed");
  }

  // Picking the same file again must still upload, so the input is cleared after each pick.
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    send(file);
  };

  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!busy) return;
    setSeconds(0);
    const t = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  const setLine = (i: number, change: (l: Line) => Line) => {
    setSaved(null); // a changed bill must be saved again
    setState((s) => (s.bill ? { ...s, bill: { ...s.bill, lines: s.bill.lines.map((l, j) => (j === i ? change(l) : l)) } } : s));
  };

  const setField = (i: number, key: Key, raw: string | number | null) =>
    setLine(i, (l) => {
      const text = raw === null ? "" : String(raw).trim();
      const value = text === "" ? null : NUMERIC.includes(key) ? Number(text.replace(/,/g, "")) : text;
      if (typeof value === "number" && Number.isNaN(value)) return l; // not a number: stays unconfirmed
      return { ...l, [key]: { value, confidence: l[key].confidence, confirmed: true } };
    });

  const waiting = bill?.lines.reduce((n, l) => n + SHOWN.filter(([k]) => !usable(l[k])).length + (l.match && !usable(l.match) ? 1 : 0), 0) ?? 0;

  return (
    <>
      <div className="check-top">
      <div
        className={`card drop${busy ? " busy" : ""}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); if (!busy) send(e.dataTransfer.files[0]); }}
      >
        {busy ? (
          <p className="reading" role="status">
            <span className="spinner" aria-hidden /> Reading the bill… {seconds} s
            <span className="hint">Usually 10 to 40 seconds. Each line is read and matched to the HIB price list.</span>
          </p>
        ) : (
          <>
            <div className="picks">
              <label className="pill">
                Take a photo
                <input type="file" accept="image/*" capture="environment" onChange={pick} />
              </label>
              <label className="pill ghost">
                Choose a file
                <input type="file" accept={ACCEPT} onChange={pick} />
              </label>
            </div>
            <span className="hint">
              A photo or PDF of one bill, up to {MAX_MB} MB, or drop it here. Hold the phone flat over the bill so every line is sharp.
            </span>
          </>
        )}
      </div>
      {!busy && (
        <aside className="card result try">
          <h2>No bill to hand?</h2>
          <p className="meta">See a full result in one click: sample bill S01 as Gemini read it, then checked by the same rules.</p>
          <button type="button" className={sample ? "pill ghost" : "pill"} onClick={trySample}>{sample ? "Showing sample bill S01" : "Try sample bill S01"}</button>
        </aside>
      )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!bill && !busy && (
        <ol className="pipe how" aria-label="What happens to your bill">
          <li><span className="pipe-n">1</span><b>Gemini reads it</b><span className="meta">Every line: medicine, pack, quantity, price, batch, dates, each with a confidence. Unsure values wait for you.</span></li>
          <li><span className="pipe-n">2</span><b>Matched to HIB 2081</b><span className="meta">Each medicine is matched in code to the 1,289-item HIB rate list, per unit.</span></li>
          <li><span className="pipe-n">3</span><b>Rules in code check it</b><span className="meta">Price, shelf life, batch and expiry, split purchases, registration and recalls. No AI decides.</span></li>
          <li><span className="pipe-n">4</span><b>Flags with evidence</b><span className="meta">The rule, its source, the line cut from your bill, and the money at risk, in English and Nepali.</span></li>
        </ol>
      )}
      {bill && (
        <section className="card result">
          {sample && <p className="sample">Sample bill S01: Gemini&apos;s saved reading of a fictional bill. Nothing is sent or saved.</p>}
          <p className="meta">
            {bill.supplier.value ?? "Unknown supplier"} · Bill {bill.billNo.value ?? "—"} · {bill.billDate.value ?? "no date"} ·{" "}
            {bill.lines.length} lines
          </p>
          <p className={waiting ? "need" : "hint"} role="status">
            {waiting
              ? `${waiting} ${waiting === 1 ? "value was" : "values were"} hard to read. Check against the bill: correct it, or press ✓. Rules skip a value until then.`
              : "Every value is read clearly or confirmed."}
          </p>
          <div className="flag-head">
            <h2>
              {flags.length ? `${flags.length} ${flags.length === 1 ? "line" : "lines"} worth checking` : "Nothing worth checking on this bill"}
              {flags.length > 0 && <span className="risk"> · Rs {atRisk.toLocaleString("en-IN", { maximumFractionDigits: 0 })} at risk</span>}
            </h2>
            <label className="setting">
              Minimum shelf life
              <input type="number" min={0} max={60} value={minShelfMonths} onChange={(e) => setMinShelf(Number(e.target.value) || 0)} /> months
            </label>
          </div>
          {flags.length > 0 && (
            <ol className="flags">
              {flags.map((f, k) => <FlagCard key={k} f={f} line={bill.lines[f.line]} image={image} />)}
            </ol>
          )}
          <div className="scroll">
            <table>
              <thead>
                <tr><th>#</th><th>Flags</th><th>On the bill</th><th>Matched HIB item</th><th>HIB rate</th>{SHOWN.map(([k, h]) => <th key={k}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {bill.lines.map((l, i) => (
                  <tr key={i} id={`line-${i + 1}`} className={byLine(i).length ? "flagged" : undefined}>
                    <td>{i + 1}</td>
                    <td>
                      {byLine(i).map((f) => (
                        <a key={f.rule} className="chip" href={`#flag-${f.line + 1}-${f.rule}`}>{TITLES[f.rule].en}</a>
                      ))}
                    </td>
                    <td>{l.printedName.value ?? "—"}</td>
                    <MatchCell l={l} onSet={(m) => setLine(i, (x) => ({ ...x, match: m }))} />
                    <td>{l.match && usable(l.match) ? l.match.rate.toFixed(2) : "—"}</td>
                    {SHOWN.map(([k, h]) => (
                      <Cell key={k} f={l[k] as Field<string | number>} name={`Line ${i + 1} ${h}`} money={k === "unitPrice" || k === "amount"} onSet={(v) => setField(i, k, v)} />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!sample && <div className="save">
            <button type="button" className="pill" disabled={saved === "saving" || saved === "saved"} onClick={save}>
              {saved === "saved" ? "Saved" : saved === "saving" ? "Saving…" : "Save to dashboard"}
            </button>
            {saved === "saved" && <Link href="/dashboard">Open the dashboard</Link>}
            {saved === "saved" && joined && <Link href={`/desk/${joined}`}>See it on your desk</Link>}
            {saved === "failed" && <span className="error" role="alert">Saving failed. Try again.</span>}
            {waiting > 0 && saved !== "saved" && <span className="hint">You can save now and confirm the rest later; unconfirmed values stay skipped.</span>}
          </div>}
        </section>
      )}
    </>
  );
}
