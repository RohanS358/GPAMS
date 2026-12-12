// B-40: the monitor's ranking across facilities (MoHP guideline 2081 (ञ): the ministry monitors). Risk is the sum of
// money at risk × rule strength over open flags in the window. Supply signals (unpaid suppliers, stalled tenders) are
// counted apart: they call for help, not scrutiny (Bir Hospital report).
import type { MonitorFlag } from "@/lib/monitor-rules";
import { RECORDS, type Records } from "@/lib/records";

export type Status = "answered" | "valid" | "explained" | "wrong";
export const STATUSES: Status[] = ["answered", "valid", "explained", "wrong"];
export const WINDOWS = [7, 30, 90] as const;

/** One flag's key: the same flag keeps its status across reloads. */
export const statusKey = (f: Pick<MonitorFlag, "facilityId" | "rule" | "ref">) => `${f.facilityId}_${f.rule}_${f.ref}`;
/** Open until the monitor marks it explained or wrong. */
export const isOpen = (s: Status | undefined) => s !== "explained" && s !== "wrong";
export const inWindow = (f: MonitorFlag, days: number, asOf = RECORDS.asOf) => {
  const age = (Date.parse(asOf) - Date.parse(f.date)) / 864e5;
  return age >= 0 && age < days;
};

export function rank(flags: MonitorFlag[], days: number, status: Record<string, Status> = {}, r: Records = RECORDS) {
  return r.facilities.map((fac) => {
    const mine = flags.filter((f) => f.facilityId === fac.id && inWindow(f, days, r.asOf));
    const open = mine.filter((f) => f.kind === "flag" && isOpen(status[statusKey(f)]));
    return {
      id: fac.id, name: fac.name, tier: fac.tier,
      open: open.length,
      answered: open.filter((f) => status[statusKey(f)] === "answered").length,
      moneyAtRisk: open.reduce((t, f) => t + f.moneyAtRisk, 0),
      score: open.reduce((t, f) => t + f.score, 0),
      // Supply signals describe the state today (still unpaid, still stalled), so they are not windowed.
      supply: flags.filter((f) => f.facilityId === fac.id && f.kind === "supply").length,
    };
  }).sort((a, b) => b.score - a.score || b.supply - a.supply || a.id.localeCompare(b.id));
}
