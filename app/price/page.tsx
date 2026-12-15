import { Suspense } from "react";
import Shell from "@/app/shell";
import Speak from "@/app/speak";
import { L } from "@/lib/i18n";
import { searchHib } from "@/lib/hib";
import { verdict } from "@/lib/price-verdict";
import { applyRef } from "@/lib/refdata";
import { connection } from "next/server";

export const metadata = { title: "Price check · AushadhiLens" };
const rs = (n: number) => `Rs ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function Page(props: PageProps<"/price">) {
  return (
    <main className="shell">
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Shell here="/price" title={["Is this price fair?", "यो मूल्य उचित छ?"]}
          lede={["Type a medicine and what you were asked to pay for one tablet, capsule or vial. We compare it with the Health Insurance Board 2081 rate.", "औषधिको नाम र एउटा चक्की, क्याप्सुल वा भायलको लागि मागिएको मूल्य लेख्नुहोस्। हामी त्यसलाई स्वास्थ्य बीमा बोर्ड २०८१ को दरसँग तुलना गर्छौं।"]}
          body={async (lang) => {
            await connection();
            await applyRef();
            const sp = await props.searchParams;
            const q = String(sp.q ?? "").slice(0, 80).trim(), paid = Number(sp.price);
            const hits = q ? searchHib(q, 6) : [];
            return (
              <>
                <form className="card pane" method="get" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
                  <label>{L(lang, "Medicine", "औषधि")}<br /><input name="q" defaultValue={q} placeholder="Amoxicillin 500 mg" required style={{ minWidth: 240 }} /></label>
                  <label>{L(lang, "Price per unit (Rs)", "प्रति एकाइ मूल्य (रु)")}<br /><input name="price" type="number" step="0.01" min="0" defaultValue={Number.isFinite(paid) && paid > 0 ? paid : ""} /></label>
                  <button className="pill">{L(lang, "Check", "जाँच्नुहोस्")}</button>
                </form>
                {q && !hits.length && <p className="card empty">{L(lang, "No match in the HIB list. Try the generic name and strength.", "एचआईबी सूचीमा भेटिएन। जेनेरिक नाम र मात्रा लेखेर हेर्नुहोस्।")}</p>}
                {hits.length > 0 && (
                  <>
                    <section className="card bill">
                      <div className="flag-top"><b>{hits[0].name}</b><span>HIB {L(lang, "rate", "दर")}: {rs(hits[0].rate)}</span></div>
                      {paid > 0 && (() => { const v = verdict(paid, hits[0].rate); return <p><b className={v.level === "high" || v.level === "low" ? "risk" : undefined}>{v.pct > 0 ? "+" : ""}{v.pct}%</b> · {L(lang, v.en, v.ne)} <Speak text={v.ne} /></p>; })()}
                    </section>
                    {hits.length > 1 && (
                      <section className="card pane">
                        <b>{L(lang, "Same medicine in other strengths or forms", "यही औषधिका अन्य मात्रा वा रूप")}</b>
                        <ul>{hits.slice(1).map((m) => <li key={m.code}>{m.name}: {rs(m.rate)}</li>)}</ul>
                      </section>
                    )}
                  </>
                )}
                <p className="hint">{L(lang, "The HIB rate is what the government pays. A pharmacy can add a margin, so a small gap is normal. A big gap is a reason to ask, not proof of wrongdoing.", "एचआईबी दर सरकारले तिर्ने दर हो। फार्मेसीले नाफा थप्न सक्छ, त्यसैले सानो फरक सामान्य हो। ठूलो फरक सोध्ने कारण हो, गलत काम भएको प्रमाण होइन।")}</p>
              </>
            );
          }} />
      </Suspense>
    </main>
  );
}
