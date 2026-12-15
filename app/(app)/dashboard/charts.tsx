"use client";

// Charts for the Overview, drawn as plain SVG/HTML: no chart library. Colours come from --c1..--c4 in dx.css.
import { useState, type ReactNode } from "react";
import Icon from "../dx/icons";

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;
/** 12,34,567 → "12.3L" style, the way amounts are said in Nepal. */
const short = (n: number) => (n >= 1e7 ? `${+(n / 1e7).toFixed(1)}Cr` : n >= 1e5 ? `${+(n / 1e5).toFixed(1)}L` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(Math.round(n)));
const W = 640, H = 250, PL = 44, PR = 10, PT = 10, PB = 26;

function Card({ icon, title, right, children, foot }: { icon: string; title: string; right?: ReactNode; children: ReactNode; foot?: ReactNode }) {
  return (
    <section className="dx-card">
      <div className="dx-card-h"><span className="dx-ico"><Icon name={icon} /></span><h2>{title}</h2><div className="dx-card-r">{right}</div></div>
      <div className="dx-card-b">{children}</div>
      {foot && <div className="dx-card-f">{foot}</div>}
    </section>
  );
}
function Pick<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return <select className="dx-select" value={value} aria-label={label} onChange={(e) => onChange(e.target.value as T)}>{options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>;
}
const Dot = ({ c, children }: { c: string; children: ReactNode }) => <span className="dx-leg"><i style={{ background: c }} />{children}</span>;
const Empty = ({ children }: { children: ReactNode }) => <p className="dx-empty">{children}</p>;

/** Where the pointer is, as an index along an even row of `n` points inside the plot area. */
function useIndex(n: number) {
  const [i, setI] = useState<number | null>(null);
  return { i, props: {
    onMouseMove: (e: React.MouseEvent<SVGSVGElement>) => {
      const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
      setI(Math.max(0, Math.min(n - 1, Math.round(((x - PL) / (W - PL - PR)) * (n - 1)))));
    },
    onMouseLeave: () => setI(null),
  } };
}
const Tip = ({ x, children }: { x: number; children: ReactNode }) => <div className="dx-tip" style={{ left: `${Math.min(86, Math.max(14, (x / W) * 100))}%` }}>{children}</div>;
const grid = (max: number) => [0, 0.25, 0.5, 0.75, 1].map((t) => ({ y: PT + (1 - t) * (H - PT - PB), v: max * t }));
const nice = (m: number) => { if (m <= 0) return 1; const p = 10 ** Math.floor(Math.log10(m)); return Math.ceil(m / p) * p; };

// ---- Money at risk over time: this period as a line, the one before as a soft area -------------------------------------
type Pt = { label: string; current: number; previous: number };
export function RiskChart({ weeks12, weeks26 }: { weeks12: Pt[]; weeks26: Pt[] }) {
  const [range, setRange] = useState<"12" | "26">("12");
  const data = range === "12" ? weeks12 : weeks26, n = data.length;
  const { i, props } = useIndex(n);
  const max = nice(Math.max(...data.flatMap((d) => [d.current, d.previous]), 0));
  const x = (k: number) => PL + (k * (W - PL - PR)) / Math.max(1, n - 1), y = (v: number) => PT + (1 - v / max) * (H - PT - PB);
  const line = data.map((d, k) => `${k ? "L" : "M"}${x(k)},${y(d.current)}`).join("");
  const area = `M${x(0)},${y(0)}${data.map((d, k) => `L${x(k)},${y(d.previous)}`).join("")}L${x(n - 1)},${y(0)}Z`;
  const total = data.reduce((t, d) => t + d.current, 0), prev = data.reduce((t, d) => t + d.previous, 0);
  return (
    <Card icon="money" title="Money at risk"
      right={<><span className="dx-legs"><Dot c="var(--c1)">This period</Dot><Dot c="var(--c2)">Before</Dot></span><Pick label="Period" value={range} onChange={setRange} options={[["12", "Last 12 weeks"], ["26", "Last 26 weeks"]]} /></>}>
      <p className="dx-big">{rs(total)}</p>
      <p className="dx-cap">Flagged on bills saved in the period · before: {rs(prev)}</p>
      {total + prev === 0 ? <Empty>No flagged bills in this period yet. Check a bill and save it to see it here.</Empty> : (
        <div className="dx-chart">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Money at risk per week" {...props}>
            {grid(max).map((g) => <g key={g.y}><line x1={PL} x2={W - PR} y1={g.y} y2={g.y} className="dx-grid" /><text x={PL - 6} y={g.y + 3} textAnchor="end" className="dx-tick">{short(g.v)}</text></g>)}
            {data.map((d, k) => (k % Math.ceil(n / 8) === 0 ? <text key={k} x={x(k)} y={H - 8} textAnchor="middle" className="dx-tick">{d.label}</text> : null))}
            <path d={area} fill="var(--c2)" fillOpacity=".1" stroke="var(--c2)" strokeOpacity=".6" strokeWidth="1.5" />
            <path d={line} fill="none" stroke="var(--c1)" strokeWidth="1.8" strokeLinejoin="round" />
            {data.map((d, k) => <circle key={k} cx={x(k)} cy={y(d.current)} r={i === k ? 4 : 2} fill="var(--c1)" />)}
            {i !== null && <line x1={x(i)} x2={x(i)} y1={PT} y2={H - PB} className="dx-cursor" />}
          </svg>
          {i !== null && <Tip x={x(i)}><b>Week to {data[i].label}</b><span>This period: {rs(data[i].current)}</span><span>Before: {rs(data[i].previous)}</span></Tip>}
        </div>
      )}
    </Card>
  );
}

// ---- Flags by month, split by the most common flag types ------------------------------------------------------------------
export function FlagMix({ names, rows }: { names: Record<string, string>; rows: { label: string; segs: Record<string, number>; total: number }[] }) {
  const keys = [...Object.keys(names), "other"], cols = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)"];
  const max = Math.max(1, ...rows.map((r) => r.total));
  const all = rows.reduce((t, r) => t + r.total, 0);
  return (
    <Card icon="flag" title="Flags by type"
      right={<span className="dx-legs">{keys.map((k, n) => <Dot key={k} c={cols[n]}>{names[k] ?? "Other"}</Dot>)}</span>}>
      {all === 0 ? <Empty>No flags yet.</Empty> : (
        <ul className="dx-hbars">
          {rows.map((r) => (
            <li key={r.label} tabIndex={0}>
              <span className="dx-hl">{r.label}</span>
              <span className="dx-hbar" style={{ width: `${(100 * r.total) / max}%` }}>
                {keys.map((k, n) => r.segs[k] ? <i key={k} style={{ flexGrow: r.segs[k], background: cols[n] }} /> : null)}
              </span>
              <span className="dx-hv">{r.total}</span>
              <span className="dx-tip dx-tip-h">{keys.filter((k) => r.segs[k]).map((k) => <span key={k}>{names[k] ?? "Other"}: {r.segs[k]}</span>)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ---- Average money at risk per bill, per day (bars with an average line) ---------------------------------------------------
type Day = { date: string; bills: number; avgRisk: number };
export function AvgBars({ days, avg, delta }: { days: Day[]; avg: number; delta: number | null }) {
  const [range, setRange] = useState<"14" | "28">("28");
  const d = days.slice(-Number(range)), n = d.length, { i, props } = useIndex(n);
  const max = nice(Math.max(...d.map((x) => x.avgRisk), 1)), a = d.reduce((t, x) => t + x.avgRisk, 0) / Math.max(1, d.filter((x) => x.bills).length);
  const bw = ((W - PL - PR) / n) * 0.62, x = (k: number) => PL + ((k + 0.5) * (W - PL - PR)) / n, y = (v: number) => PT + (1 - v / max) * (H - PT - PB - 40);
  void avg;
  return (
    <Card icon="eye" title="Average at risk per bill"
      right={<Pick label="Period" value={range} onChange={setRange} options={[["14", "Last 14 days"], ["28", "Last 28 days"]]} />}
      foot={d.length ? `${d[0].date} – ${d[n - 1].date}` : ""}>
      <p className="dx-big">{rs(a || 0)}<Delta pct={delta} goodWhenUp={false} /></p>
      {d.every((x) => !x.bills) ? <Empty>No bills saved in this period.</Empty> : (
        <div className="dx-chart dx-mini">
          <svg viewBox={`0 0 ${W} ${H - 40}`} preserveAspectRatio="none" role="img" aria-label="Average at risk per bill, per day" {...props}>
            <line x1={PL} x2={W - PR} y1={y(a)} y2={y(a)} className="dx-ref" />
            {d.map((p, k) => <rect key={k} x={x(k) - bw / 2} y={y(p.avgRisk)} width={bw} height={Math.max(0, y(0) - y(p.avgRisk))} rx="3" fill="var(--c1)" opacity={i === null || i === k ? 1 : 0.55} />)}
          </svg>
          {i !== null && <Tip x={x(i)}><b>{d[i].date}</b><span>{d[i].bills} bill{d[i].bills === 1 ? "" : "s"}</span><span>{rs(d[i].avgRisk)} per bill</span></Tip>}
        </div>
      )}
    </Card>
  );
}

// ---- Bills saved per day, this period against the one before ---------------------------------------------------------------
export function BillsLines({ current, previous, delta }: { current: Day[]; previous: Day[]; delta: number | null }) {
  const [range, setRange] = useState<"14" | "28">("28");
  const c = current.slice(-Number(range)), p = previous.slice(-Number(range)), n = c.length, { i, props } = useIndex(n);
  const max = nice(Math.max(...c.map((x) => x.bills), ...p.map((x) => x.bills), 1));
  const x = (k: number) => PL + (k * (W - PL - PR)) / Math.max(1, n - 1), y = (v: number) => PT + (1 - v / max) * (H - PT - PB - 40);
  const path = (xs: Day[]) => xs.map((q, k) => `${k ? "L" : "M"}${x(k)},${y(q.bills)}`).join("");
  const total = c.reduce((t, q) => t + q.bills, 0);
  return (
    <Card icon="bills" title="Bills saved per day"
      right={<Pick label="Period" value={range} onChange={setRange} options={[["14", "Last 14 days"], ["28", "Last 28 days"]]} />}
      foot={<span className="dx-legs"><Dot c="var(--c1)">This period</Dot><Dot c="var(--c2)">Before</Dot></span>}>
      <p className="dx-big">{total}<Delta pct={delta} goodWhenUp /></p>
      {total + p.reduce((t, q) => t + q.bills, 0) === 0 ? <Empty>No bills saved in this period.</Empty> : (
        <div className="dx-chart dx-mini">
          <svg viewBox={`0 0 ${W} ${H - 40}`} preserveAspectRatio="none" role="img" aria-label="Bills saved per day" {...props}>
            <path d={path(p)} fill="none" stroke="var(--c2)" strokeOpacity=".7" strokeWidth="1.8" />
            <path d={path(c)} fill="none" stroke="var(--c1)" strokeWidth="2" />
            {i !== null && <line x1={x(i)} x2={x(i)} y1={PT} y2={H - PB - 40} className="dx-cursor" />}
          </svg>
          {i !== null && <Tip x={x(i)}><b>{c[i].date}</b><span>This period: {c[i].bills}</span><span>Before: {p[i]?.bills ?? 0}</span></Tip>}
        </div>
      )}
    </Card>
  );
}

// ---- Flags by review state (donut) -------------------------------------------------------------------------------------------
type Slice = { name: string; value: number };
export function StateDonut({ windows }: { windows: Record<"7" | "28" | "90", Slice[]> }) {
  const [win, setWin] = useState<"7" | "28" | "90">("28");
  const [hot, setHot] = useState<number | null>(null);
  const data = windows[win], total = data.reduce((t, s) => t + s.value, 0), cols = ["var(--c4)", "var(--c1)", "var(--c2)", "var(--c3)"];
  const R = 70, C = 2 * Math.PI * R;
  let acc = 0;
  const reviewed = total ? Math.round((100 * (total - data[0].value)) / total) : 0;
  return (
    <Card icon="layers" title="Flags by review state"
      right={<Pick label="Period" value={win} onChange={setWin} options={[["7", "Last 7 days"], ["28", "Last 28 days"], ["90", "Last 90 days"]]} />}
      foot={`Bills saved in the last ${win} days`}>
      {total === 0 ? <Empty>No flags in this period.</Empty> : (
        <div className="dx-donut">
          <div className="dx-ring">
            <svg viewBox="0 0 200 200" role="img" aria-label="Flags by review state">
              <g transform="rotate(-90 100 100)">
                {data.map((s, k) => { const len = (s.value / total) * C, el = <circle key={s.name} cx="100" cy="100" r={R} fill="none" stroke={cols[k]} strokeWidth={hot === k ? 30 : 24} strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-acc} />; acc += len; return el; })}
              </g>
            </svg>
            <div className="dx-ring-c"><b>{reviewed}%</b><small>reviewed</small></div>
          </div>
          <ul className="dx-donut-l">
            {data.map((s, k) => (
              <li key={s.name} onMouseEnter={() => setHot(k)} onMouseLeave={() => setHot(null)} style={{ opacity: hot === null || hot === k ? 1 : 0.5 }}>
                <i style={{ background: cols[k] }} /><span>{s.name}</span><b>{s.value}</b>
              </li>))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export function Delta({ pct, goodWhenUp }: { pct: number | null; goodWhenUp: boolean }) {
  if (pct === null) return <span className="dx-delta" data-tone="flat">new</span>;
  const up = pct >= 0, good = pct === 0 ? null : up === goodWhenUp;
  return <span className="dx-delta" data-tone={good === null ? "flat" : good ? "good" : "bad"}><Icon name={up ? "up" : "down"} size={13} />{Math.abs(Math.round(pct))}%</span>;
}
