import { Suspense } from "react";
import Link from "next/link";
import { attention } from "@/lib/attention";
import { loadBoard, reason, rs, TITLES } from "@/lib/dash";
import { daily, flagsByMonth, kpis, riskByWeek, states, type Row } from "@/lib/overview";
import { listReports } from "@/lib/reports";
import type { RuleId } from "@/lib/rules";
import { AvgBars, BillsLines, Delta, FlagMix, RiskChart, StateDonut } from "./charts";
import Art from "@/app/art";
import Icon from "../dx/icons";
import PageHead from "./page-head";

// Overview, laid out as: one line and two buttons, a strip of four figures, two charts side by side, three small charts,
// then what to do next.
async function Overview() {
  const b = await loadBoard();
  const now = Date.now(), monitor = b.s.role === "ministry_monitor";
  const rows: Row[] = b.rows.map((r) => ({ savedAt: r.savedAt, atRisk: r.atRisk, flags: r.flags.map((f) => ({ ...f, mark: b.markOf(r.id, f) })) }));
  const unreviewed = rows.reduce((n, r) => n + r.flags.filter((f) => !f.mark).length, 0);
  const [todo, reps] = await Promise.all([attention(b.s, unreviewed), monitor ? listReports().catch(() => []) : Promise.resolve([])]);
  const fresh = reps.filter((x) => x.status === "new").length;

  const k = kpis(rows, now), mix = flagsByMonth(rows, now, 6), dly = daily(rows, now, 28);
  const names = Object.fromEntries(mix.top.map((r) => [r, TITLES[r as RuleId].en]));
  const strip = [
    { icon: "bills", title: "Bills saved", d: k.bills, fmt: (n: number) => String(n), up: true },
    { icon: "flag", title: "Flags worth checking", d: k.flags, fmt: (n: number) => String(n), up: false },
    { icon: "money", title: "Money at risk", d: k.atRisk, fmt: rs, up: false },
    { icon: "eye", title: "Flags reviewed", d: k.reviewed, fmt: (n: number) => `${n}%`, up: true },
  ];
  const top = b.rows.filter((r) => r.atRisk > 0).slice(0, 5);
  const avgDelta = (() => { const c = dly.current.filter((x) => x.bills), p = dly.previous.filter((x) => x.bills); const m = (x: typeof c) => (x.length ? x.reduce((t, y) => t + y.avgRisk, 0) / x.length : 0); return m(p) ? ((m(c) - m(p)) / m(p)) * 100 : m(c) ? null : 0; })();

  return (
    <>
      <div className="dx-intro">
        <p className="dx-lede">
          <b>{b.flags.length}</b> flags worth checking · <b>{unreviewed}</b> not reviewed yet{monitor && <> · <b>{fresh}</b> new citizen reports</>}
        </p>
        <div className="dx-acts">
          <a className="dx-btn" href="/api/export"><Icon name="download" /><span>Export</span></a>
          <Link className="dx-btn dx-primary" href="/check"><Icon name="scan" /><span>Check a bill</span></Link>
        </div>
      </div>

      <div className="dx-kpis">
        {strip.map((s) => (
          <div key={s.title} className="dx-kpi">
            <p className="dx-kpi-t"><Icon name={s.icon} />{s.title}</p>
            <p className="dx-kpi-p">{s.fmt(s.d.previous)} in the 30 days before</p>
            <p className="dx-kpi-v">{s.fmt(s.d.value)}</p>
            <p className="dx-kpi-d"><Delta pct={s.d.pct} goodWhenUp={s.up} /> <span>vs the 30 days before</span></p>
          </div>
        ))}
      </div>

      <div className="dx-two">
        <RiskChart weeks12={riskByWeek(rows, now, 12)} weeks26={riskByWeek(rows, now, 26)} />
        <FlagMix names={names} rows={mix.rows} />
      </div>

      <div className="dx-three">
        <AvgBars days={dly.current} avg={0} delta={avgDelta} />
        <BillsLines current={dly.current} previous={dly.previous} delta={k.bills.pct} />
        <StateDonut windows={{ "7": states(rows, now, 7), "28": states(rows, now, 28), "90": states(rows, now, 90) }} />
      </div>

      <div className="dx-two dx-next">
        <section className="dx-card" aria-labelledby="todo">
          <div className="dx-card-h"><span className="dx-ico"><Icon name="bell" /></span><h2 id="todo">Needs your attention</h2></div>
          <div className="dx-card-b">
            {todo.length ? (
              <ul className="dx-todo">{todo.map((t) => (
                <li key={t.title} data-tone={t.tone}><div><b>{t.title}</b><span>{t.detail}</span></div><Link className="dx-btn" href={t.href}>{t.cta}</Link></li>))}</ul>
            ) : <div className="dx-empty-art"><Art name="verified" size={150} /><p className="dx-empty">Nothing is waiting. New flags and reports will show up here.</p></div>}
          </div>
        </section>
        <section className="dx-card" aria-labelledby="first">
          <div className="dx-card-h"><span className="dx-ico"><Icon name="bills" /></span><h2 id="first">Open these first</h2><div className="dx-card-r"><Link className="dx-btn" href="/dashboard/bills">All bills</Link></div></div>
          <div className="dx-card-b">
            {top.length ? (
              <ul className="dx-todo">{top.map((r) => (
                <li key={r.id}><div><b>{r.bill.supplier.value ?? "Unknown supplier"} · bill {r.bill.billNo.value ?? "—"}</b><span>{reason(r.flags[0], "en")}</span></div><span className="risk">{rs(r.atRisk)}</span></li>))}</ul>
            ) : <div className="dx-empty-art"><Art name="overpriced" size={150} /><p className="dx-empty">No flagged bills yet. <Link href="/check">Check a bill</Link> and save it to see it here.</p></div>}
          </div>
        </section>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <>
      
      <Suspense fallback={<p className="dx-empty">Loading…</p>}><Overview /></Suspense>
    </>
  );
}
