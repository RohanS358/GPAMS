import { Suspense } from "react";
import { connection } from "next/server";
import Shell from "@/app/shell";
import { L } from "@/lib/i18n";
import { searchHib } from "@/lib/hib";
import { applyRef, getRef } from "@/lib/refdata";
import Scan from "./scan";

export const metadata = { title: "Medicine lookup · AushadhiLens" };
const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export default function Page(props: PageProps<"/lookup">) {
  return (
    <main className="shell">
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Shell here="/lookup" title={["Medicine lookup", "औषधि खोज"]}
          lede={["Type a brand, generic name or batch number, or scan the barcode. We check it against the recall notices and the registered-brand list we hold.", "ब्रान्ड, जेनेरिक नाम वा ब्याच नम्बर लेख्नुहोस्, वा बारकोड स्क्यान गर्नुहोस्। हामी यसलाई हामीसँग भएको फिर्ता सूचना र दर्ता भएका ब्रान्डको सूचीसँग जाँच्छौं।"]}
          body={async (lang) => {
            await connection();
            await applyRef();
            const q = String((await props.searchParams).q ?? "").slice(0, 120).trim(), n = norm(q);
            const ref = await getRef();
            const recalls = n.length >= 3 ? ref.recalls.filter((r) => n.includes(norm(r.batch)) || norm(r.product).includes(n) || norm(r.generic).includes(n) || norm(r.batch) === n) : [];
            const brand = n.length >= 3 ? ref.brands.find((b) => n.includes(norm(b)) || norm(b).includes(n)) : undefined;
            const hib = q ? searchHib(q, 4) : [];
            return (
              <>
                <form className="card pane" method="get" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
                  <label>{L(lang, "Brand, generic or batch", "ब्रान्ड, जेनेरिक वा ब्याच")}<br /><input id="q" name="q" defaultValue={q} required style={{ minWidth: 260 }} /></label>
                  <button className="pill">{L(lang, "Look up", "खोज्नुहोस्")}</button>
                  <Scan target="q" />
                </form>
                {q && (
                  <section className="card pane" style={{ display: "grid", gap: 12 }} aria-live="polite">
                    <div>
                      <b>{L(lang, "Recall notices", "फिर्ता सूचना")}</b>
                      {recalls.length ? recalls.map((r) => (
                        <p key={r.batch} className="error" role="alert">⚠ {r.product}, {L(lang, "batch", "ब्याच")} {r.batch}: {r.reason}. {L(lang, "Notice", "सूचना")} {r.noticeDate}. <a href={r.source} rel="noreferrer noopener">{L(lang, "Source", "स्रोत")}</a></p>
                      )) : <p>{L(lang, `No recall notice matches among the ${ref.recalls.length} we hold. This is not a guarantee: check the DDA website too.`, `हामीसँग भएका ${ref.recalls.length} सूचनामा मेल खाने भेटिएन। यो ग्यारेन्टी होइन: डीडीए वेबसाइट पनि हेर्नुहोस्।`)}</p>}
                    </div>
                    <div>
                      <b>{L(lang, "Registered brands", "दर्ता भएका ब्रान्ड")}</b>
                      <p>{!ref.brands.length ? L(lang, "We do not hold a registered-brand list yet, so we cannot say. Check the DDA registration search.", "हामीसँग दर्ता भएका ब्रान्डको सूची छैन, त्यसैले भन्न सक्दैनौं। डीडीए दर्ता खोज हेर्नुहोस्।")
                        : brand ? L(lang, `“${brand}” is on the registered list we hold.`, `“${brand}” हामीसँग भएको दर्ता सूचीमा छ।`)
                        : L(lang, `Not on the ${ref.brands.length} brands we hold. Our list can be incomplete, so check the DDA registration search before drawing a conclusion.`, `हामीसँग भएका ${ref.brands.length} ब्रान्डमा छैन। हाम्रो सूची अपूर्ण हुन सक्छ, निष्कर्ष निकाल्नु अघि डीडीए दर्ता खोज हेर्नुहोस्।`)}</p>
                    </div>
                    {hib.length > 0 && (
                      <div>
                        <b>{L(lang, "Same medicine, other strengths and forms (HIB rate)", "यही औषधि, अन्य मात्रा र रूप (एचआईबी दर)")}</b>
                        <ul>{hib.map((m) => <li key={m.code}>{m.name}: Rs {m.rate}</li>)}</ul>
                      </div>
                    )}
                  </section>
                )}
              </>
            );
          }} />
      </Suspense>
    </main>
  );
}
