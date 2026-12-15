import { Suspense } from "react";
import { connection } from "next/server";
import Art from "@/app/art";
import Shell from "@/app/shell";
import { L } from "@/lib/i18n";
import { getRef } from "@/lib/refdata";

export const metadata = { title: "Free medicines · AushadhiLens" };

export default function Page(props: PageProps<"/free">) {
  return (
    <>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Shell art="free" here="/free" title={["Medicines that should be free", "निःशुल्क हुनुपर्ने औषधि"]}
          lede={["Government hospital pharmacies must give the government's free-medicine list free of charge and display it where everyone can see it (pharmacy directive 2078, clause 7).", "सरकारी अस्पतालका फार्मेसीले सरकारको निःशुल्क औषधिको सूची निःशुल्क दिनुपर्छ र सबैले देख्ने ठाउँमा राख्नुपर्छ (औषधि सेवा निर्देशिका २०७८, बुँदा ७)।"]}
          body={async (lang) => {
            await connection();
            const { free } = await getRef();
            const q = String((await props.searchParams).q ?? "").slice(0, 80).trim().toLowerCase();
            if (!free.length) return <div className="card empty dx-empty-art"><Art name="free" size={170} /><p>{L(lang, "The government's free-medicine list has not been loaded yet. The ministry team can load it in Dashboard → Data → Reference lists.", "सरकारको निःशुल्क औषधिको सूची अझै राखिएको छैन। मन्त्रालयको टोलीले ड्यासबोर्ड → तथ्यांक → सन्दर्भ सूचीमा राख्न सक्छ।")}</p></div>;
            const hits = (q ? free.filter((f) => f.name.toLowerCase().includes(q)) : free).slice(0, 300);
            return (
              <>
                <form className="card pane" method="get" style={{ display: "flex", gap: 12, alignItems: "end" }}>
                  <label>{L(lang, "Medicine", "औषधि")}<br /><input name="q" defaultValue={q} /></label>
                  <button className="pill">{L(lang, "Search", "खोज्नुहोस्")}</button>
                </form>
                <p className="hint" role="status">
                  {q ? (hits.length ? L(lang, `${hits.length} on the free list. If a government hospital asks you to pay for these, ask to see the list and report it.`, `निःशुल्क सूचीमा ${hits.length} वटा छन्। सरकारी अस्पतालले यिनका लागि पैसा मागे सूची देखाउन भन्नुहोस् र जानकारी दिनुहोस्।`)
                    : L(lang, "Not on the list we hold. It may still be free under another name: ask the pharmacy.", "हामीसँग भएको सूचीमा छैन। अर्को नाममा निःशुल्क हुन सक्छ: फार्मेसीमा सोध्नुहोस्।")) : L(lang, `${free.length} medicines on the list.`, `सूचीमा ${free.length} औषधि छन्।`)}
                </p>
                <ul className="card pane" style={{ columns: 2 }}>{hits.map((f) => <li key={f.name}>{f.name}{f.note ? <span className="hint"> · {f.note}</span> : null}</li>)}</ul>
              </>
            );
          }} />
      </Suspense>
    </>
  );
}
