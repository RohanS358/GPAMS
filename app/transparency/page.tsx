import { Suspense } from "react";
import { connection } from "next/server";
import Shell from "@/app/shell";
import { L } from "@/lib/i18n";
import { TITLES } from "@/lib/reasons";
import { checkBills, type RuleId } from "@/lib/rules";
import { applyRef } from "@/lib/refdata";
import { checkRecords } from "@/lib/monitor-rules";
import { getRecords, isSample } from "@/lib/records-store";
import { listFlagStatus, listBills } from "@/lib/store";
import { listReports } from "@/lib/reports";

export const metadata = { title: "Transparency · AushadhiLens" };

// Totals only: no facility, supplier or person is named here. Anyone can read it.
export default function Page() {
  return (
    <main className="shell">
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Shell here="/transparency" title={["What the checks found, in numbers", "जाँचले के भेट्यो, अंकमा"]}
          lede={["Totals from the bills and purchase records checked here. No facility, supplier or person is named. A flag means “worth checking”, never “guilty”.", "यहाँ जाँचिएका बिल र खरिद अभिलेखको जोड। कुनै संस्था, आपूर्तिकर्ता वा व्यक्तिको नाम छैन। सङ्केतको अर्थ “जाँच्न लायक” हो, “दोषी” होइन।"]}
          body={async (lang) => {
            await connection();
            await applyRef();
            const [bills, r, st, reps] = await Promise.all([listBills(), getRecords(), listFlagStatus().catch(() => ({})), listReports().catch(() => [])]);
            const bf = checkBills(bills.map((b) => b.bill));
            const rf = checkRecords(r).filter((f) => f.kind === "flag");
            const by: Record<string, number> = {};
            for (const f of bf) by[f.rule] = (by[f.rule] ?? 0) + 1;
            const resolved = Object.values(st).filter((s) => s.status === "explained" || s.status === "wrong" || s.status === "valid").length;
            const stat = (n: number | string, en: string, ne: string) => <div className="card stat"><b>{n}</b><span>{L(lang, en, ne)}</span></div>;
            return (
              <>
                {isSample(r) && <p className="sample">{L(lang, "The purchase records are sample data right now.", "खरिद अभिलेख अहिले नमुना तथ्यांक हुन्।")}</p>}
                <div className="stats">
                  {stat(bills.length, "bills checked", "जाँचिएका बिल")}{stat(bf.length, "bill lines flagged", "सङ्केत गरिएका बिल लाइन")}
                  {stat(rf.length, "purchase-record flags", "खरिद अभिलेखका सङ्केत")}{stat(resolved, "flags reviewed", "समीक्षा गरिएका सङ्केत")}
                  {stat(reps.length, "public reports received", "प्राप्त जनताका जानकारी")}{stat(reps.filter((x) => x.status === "resolved").length, "reports resolved", "समाधान भएका जानकारी")}
                </div>
                <section className="card pane">
                  <h2>{L(lang, "Bill flags by type", "प्रकार अनुसार बिल सङ्केत")}</h2>
                  <ul>{(Object.keys(by) as RuleId[]).sort((a, b) => by[b] - by[a]).map((k) => <li key={k}>{TITLES[k][lang]}: {by[k]}</li>)}{!bf.length && <li className="hint">{L(lang, "Nothing yet.", "अहिलेसम्म केही छैन।")}</li>}</ul>
                </section>
              </>
            );
          }} />
      </Suspense>
    </main>
  );
}
