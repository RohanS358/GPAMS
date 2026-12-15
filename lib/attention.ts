import "server-only";
// The Overview's "needs attention" list: each line says what, how many, and which page deals with it. Only things the
// signed-in role can act on. Ordered by urgency.
import { outboxSize } from "@/lib/alerts";
import { keyInfo } from "@/lib/keys";
import { checkRecords } from "@/lib/monitor-rules";
import { getRecords, noRecords } from "@/lib/records-store";
import { listReports } from "@/lib/reports";
import { isOpen, statusKey } from "@/lib/risk";
import type { Session } from "@/lib/session";
import { listCases, listFlagStatus, memo, usingFirestore } from "@/lib/store";

export type Item = { tone: "bad" | "warn" | "info" | "ok"; title: string; detail: string; href: string; cta: string };
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Cached for 30 s per audience: the header bell asks on every dashboard page. */
export const attention = (s: Session, unreviewedBillFlags: number): Promise<Item[]> =>
  memo("flagStatus", `attn:${s.role}:${s.facilityId}:${unreviewedBillFlags}`, 30_000, () => compute(s, unreviewedBillFlags));

async function compute(s: Session, unreviewedBillFlags: number): Promise<Item[]> {
  const out: Item[] = [];
  const monitor = s.role === "ministry_monitor";
  const [r, st] = await Promise.all([getRecords(), listFlagStatus().catch(() => ({} as Record<string, never>))]);
  const flags = checkRecords(r).filter((f) => f.kind === "flag" && (monitor || f.facilityId === s.facilityId) && isOpen(st[statusKey(f)]?.status));
  if (flags.length) out.push({ tone: "bad", title: `${plural(flags.length, "open flag")} on purchase records`, detail: `Rs ${Math.round(flags.reduce((t, f) => t + f.moneyAtRisk, 0)).toLocaleString("en-IN")} at risk. Open the Desk to answer or review them.`, href: monitor ? "/desk" : `/desk/${s.facilityId}`, cta: "Open the Desk" });
  if (unreviewedBillFlags) out.push({ tone: "warn", title: `${plural(unreviewedBillFlags, "bill flag")} not reviewed yet`, detail: "Mark each valid, explained or wrong so the totals mean something.", href: "/dashboard/bills?mark=unreviewed", cta: "Review flags" });
  if (monitor) {
    const [reps, cases, keys, queued] = await Promise.all([listReports().catch(() => []), listCases().catch(() => []), keyInfo().catch(() => ({ keys: [], env: false })), outboxSize().catch(() => 0)]);
    const fresh = reps.filter((x) => x.status === "new").length, now = Date.now();
    const overdue = cases.filter((c) => c.status === "sent" && c.dueAt && c.dueAt < now).length, unsent = cases.filter((c) => c.status === "approved").length;
    if (overdue) out.push({ tone: "bad", title: `${plural(overdue, "case")} past the reply deadline`, detail: "The facility has not answered within 15 days.", href: "/dashboard/cases", cta: "Open cases" });
    if (fresh) out.push({ tone: "warn", title: `${plural(fresh, "new citizen report")}`, detail: "Nobody has looked at these yet.", href: "/dashboard/reports?status=new", cta: "Open the inbox" });
    if (unsent) out.push({ tone: "info", title: `${plural(unsent, "approved case")} not sent yet`, detail: "Mark each as sent to start its reply clock.", href: "/dashboard/cases", cta: "Open cases" });
    if (noRecords(r)) out.push({ tone: "warn", title: "No purchase records imported yet", detail: "The Desk, stock board and supplier views stay empty until you import records.", href: "/dashboard/import", cta: "Import records" });
    if (!keys.keys.length && !keys.env) out.push({ tone: "bad", title: "No Gemini key set", detail: "Bills cannot be read until you add one.", href: "/dashboard/settings", cta: "Add a key" });
    if (queued && !process.env.ALERT_WEBHOOK_URL) out.push({ tone: "info", title: `${plural(queued, "alert")} waiting to be sent`, detail: "Recall alerts and the digest need ALERT_WEBHOOK_URL to reach phones.", href: "/dashboard/sharing", cta: "See sharing" });
    if (!usingFirestore) out.push({ tone: "info", title: "Data is kept in a local file", detail: "Fine for a demo. Set FIREBASE_SERVICE_ACCOUNT before real use.", href: "/dashboard/settings", cta: "See how" });
  }
  return out;
}
