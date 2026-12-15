// Numbers and chart series for the Overview, from the saved bills. Pure: pass `now`, get the same answer, so
// scripts/check_overview.ts can prove it. A flag is one row of `bill.flags`; `mark` is its review state.
import type { Flag, RuleId } from "@/lib/rules";

const DAY = 864e5;
export type Row = { savedAt: number; atRisk: number; flags: (Flag & { mark?: string })[] };
export type Delta = { value: number; previous: number; pct: number | null };

const within = (rows: Row[], from: number, to: number) => rows.filter((r) => r.savedAt > from && r.savedAt <= to);
const pctChange = (v: number, p: number) => (p === 0 ? (v === 0 ? 0 : null) : ((v - p) / p) * 100);
const delta = (value: number, previous: number): Delta => ({ value, previous, pct: pctChange(value, previous) });
const sum = (xs: number[]) => xs.reduce((t, x) => t + x, 0);

/** Last 30 days against the 30 before. */
export function kpis(rows: Row[], now: number) {
  const cur = within(rows, now - 30 * DAY, now), prev = within(rows, now - 60 * DAY, now - 30 * DAY);
  const f = (r: Row[]) => r.flatMap((x) => x.flags);
  const reviewedShare = (r: Row[]) => { const fl = f(r); return fl.length ? (100 * fl.filter((x) => x.mark).length) / fl.length : 0; };
  return {
    bills: delta(cur.length, prev.length),
    flags: delta(f(cur).length, f(prev).length),
    atRisk: delta(sum(cur.map((r) => r.atRisk)), sum(prev.map((r) => r.atRisk))),
    reviewed: delta(Math.round(reviewedShare(cur)), Math.round(reviewedShare(prev))),
  };
}

/** Money at risk per week for the last `weeks`, with the same span before it for comparison. */
export function riskByWeek(rows: Row[], now: number, weeks: number) {
  return Array.from({ length: weeks }, (_, i) => {
    const end = now - (weeks - 1 - i) * 7 * DAY, start = end - 7 * DAY;
    const at = (a: number, b: number) => Math.round(sum(within(rows, a, b).map((r) => r.atRisk)));
    return { label: new Date(end).toISOString().slice(5, 10), current: at(start, end), previous: at(start - weeks * 7 * DAY, end - weeks * 7 * DAY) };
  });
}

/** Flags per month for the last `months`, by the three most common rules and "Other". */
export function flagsByMonth(rows: Row[], now: number, months: number) {
  const all = rows.flatMap((r) => r.flags);
  const count = new Map<RuleId, number>();
  for (const f of all) count.set(f.rule, (count.get(f.rule) ?? 0) + 1);
  const top = [...count].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r]) => r);
  const d = new Date(now);
  const out = Array.from({ length: months }, (_, i) => {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - (months - 1 - i), 1)), key = m.toISOString().slice(0, 7);
    const mine = rows.filter((r) => new Date(r.savedAt).toISOString().slice(0, 7) === key).flatMap((r) => r.flags);
    const segs: Record<string, number> = { other: 0 };
    for (const t of top) segs[t] = 0;
    for (const f of mine) segs[top.includes(f.rule) ? f.rule : "other"]++;
    return { label: m.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), segs, total: mine.length };
  });
  return { top, rows: out };
}

/** Per day for `days`: bills saved and average money at risk per bill; plus the days before, for the comparison line. */
export function daily(rows: Row[], now: number, days: number) {
  const bucket = (offset: number) => Array.from({ length: days }, (_, i) => {
    const end = now - (days - 1 - i + offset) * DAY, r = within(rows, end - DAY, end);
    return { date: new Date(end).toISOString().slice(5, 10), bills: r.length, avgRisk: r.length ? Math.round(sum(r.map((x) => x.atRisk)) / r.length) : 0 };
  });
  return { current: bucket(0), previous: bucket(days) };
}

/** Flags by review state for bills saved in the last `days`. */
export function states(rows: Row[], now: number, days: number) {
  const fl = within(rows, now - days * DAY, now).flatMap((r) => r.flags);
  const n = (m: string | undefined) => fl.filter((f) => f.mark === m).length;
  return [{ name: "Not reviewed", value: n(undefined) }, { name: "Valid", value: n("valid") }, { name: "Explained", value: n("explained") }, { name: "Wrong", value: n("wrong") }];
}
