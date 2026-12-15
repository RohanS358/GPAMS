import "server-only";
// The dashboard's one data load: the signed-in caller's bills, their flags and marks. A facility role sees only its own
// facility's bills; the monitor sees all. Every dashboard page calls this, so none can skip the check.
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { reason, TITLES } from "@/lib/reasons";
import { checkBills, type Flag, type RuleId } from "@/lib/rules";
import { applyRef } from "@/lib/refdata";
import { getSession } from "@/lib/session";
import { flagKey, listBills, listMarks, memo, type Mark } from "@/lib/store";

export const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;
export const keyOf = (id: string, f: Flag) => flagKey(id, f.line, f.rule);
export const PAGE = 10;
export { reason, TITLES };

export async function loadBoard() {
  await connection();
  const s = await getSession();
  if (!s) redirect("/check?signin=1");
  // The flag run is the costly part and every dashboard page (and the bell in the header) needs it: do it once per 30 s
  // per audience, and again as soon as a bill is saved.
  const [{ saved, flags }, marks] = await Promise.all([
    memo("bills", `flags:${s.facilityId ?? "all"}`, 30_000, async () => {
      const [all] = await Promise.all([listBills(), applyRef()]);
      const saved = s.facilityId ? all.filter((b) => b.facilityId === s.facilityId) : all;
      return { saved, flags: checkBills(saved.map((b) => b.bill)) }; // together, so split purchases across bills are found (B-13)
    }),
    listMarks(),
  ]);
  const rows = saved
    .map((b, i) => {
      const fl = flags.filter((f) => f.bill === i);
      return { ...b, flags: fl, atRisk: fl.reduce((t, f) => t + f.moneyAtRisk, 0) };
    })
    .sort((a, b) => b.atRisk - a.atRisk || b.savedAt - a.savedAt);
  const markOf = (id: string, f: Flag): Mark | undefined => marks[keyOf(id, f)];
  return { s, rows, flags, marks, markOf };
}
export type Board = Awaited<ReturnType<typeof loadBoard>>;
export const RULE_IDS = Object.keys(TITLES) as RuleId[];

/** Pagination links keep the other filters. */
export const href = (base: string, q: Record<string, string | undefined>, over: Record<string, string | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...q, ...over })) if (v) p.set(k, v);
  return p.size ? `${base}?${p}` : base;
};
