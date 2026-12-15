import "server-only";
// The weekly note to the monitor team: the ten largest open flags and what the public reported. Sent through
// lib/alerts send() (ALERT_WEBHOOK_URL, else the outbox). Recipients are set in Dashboard → Admin → Sharing and alerts.
import { send } from "@/lib/alerts";
import { reason, TITLES } from "@/lib/reasons";
import { checkRecords } from "@/lib/monitor-rules";
import { getRecords } from "@/lib/records-store";
import { isOpen, statusKey } from "@/lib/risk";
import { listReports } from "@/lib/reports";
import { getSetting, listFlagStatus, setSetting } from "@/lib/store";

export const getDigestContacts = async () => ((await getSetting("digest"))?.contacts as string[]) ?? [];
export const setDigestContacts = (contacts: string[]) => setSetting("digest", { contacts });

export async function buildDigest() {
  const [r, st, reps] = await Promise.all([getRecords(), listFlagStatus().catch(() => ({} as Record<string, never>)), listReports().catch(() => [])]);
  const name = new Map(r.facilities.map((f) => [f.id, f.name]));
  const top = checkRecords(r).filter((f) => f.kind === "flag" && isOpen(st[statusKey(f)]?.status)).sort((a, b) => b.score - a.score).slice(0, 10);
  const week = reps.filter((x) => x.at > Date.now() - 7 * 864e5);
  return [
    `AushadhiLens weekly: ${top.length} largest open flags, ${week.length} public reports this week (${week.filter((x) => x.status === "new").length} new).`,
    ...top.map((f, i) => `${i + 1}. ${name.get(f.facilityId) ?? f.facilityId}: ${TITLES[f.rule].en}, Rs ${Math.round(f.moneyAtRisk).toLocaleString("en-IN")}. ${reason(f, "en")}`),
  ].join("\n");
}
export async function sendDigest() {
  const to = await getDigestContacts(), text = await buildDigest();
  let sent = 0;
  for (const c of to) if (await send(c, text)) sent++;
  return { recipients: to.length, sent };
}
