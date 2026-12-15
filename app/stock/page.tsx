import { Suspense } from "react";
import { connection } from "next/server";
import Shell from "@/app/shell";
import { L } from "@/lib/i18n";
import { getRecords, isSample } from "@/lib/records-store";
import { listReports } from "@/lib/reports";

export const metadata = { title: "Stock board · AushadhiLens" };
type St = "ok" | "low" | "out";
const status = (s: { onHand: number; eop: number }): St => (s.onHand <= 0 ? "out" : s.onHand <= s.eop ? "low" : "ok");

export default function Page(props: PageProps<"/stock">) {
  return (
    <main className="shell">
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <Shell here="/stock" title={["Where is the medicine?", "औषधि कहाँ छ?"]}
          lede={["Which facilities have a medicine, are running low, or are out, from their stock records. Plus what people report about shortages, by district.", "कुन संस्थामा औषधि छ, घट्दै छ वा सकिएको छ — उनीहरूको मौज्दात अभिलेखबाट। साथै जिल्ला अनुसार मानिसहरूले जनाएका अभाव।"]}
          body={async (lang) => {
            await connection();
            const [r, reps] = await Promise.all([getRecords(), listReports().catch(() => [])]);
            const q = String((await props.searchParams).q ?? "").slice(0, 80).trim().toLowerCase();
            const fac = new Map(r.facilities.map((f) => [f.id, f]));
            const items = [...new Set(r.stock.map((s) => s.item))].filter((i) => !q || i.toLowerCase().includes(q)).sort().slice(0, 25);
            const word = { ok: L(lang, "Available", "उपलब्ध"), low: L(lang, "Low", "घटेको"), out: L(lang, "Out", "सकिएको") };
            const since = Date.now() - 30 * 864e5;
            const byDistrict = new Map<string, number>();
            for (const x of reps) if (x.type === "no_stock" && x.at > since) byDistrict.set(x.district || L(lang, "Not given", "उल्लेख छैन"), (byDistrict.get(x.district || L(lang, "Not given", "उल्लेख छैन")) ?? 0) + 1);
            const outBy = new Map<string, number>();
            for (const s of r.stock) if (status(s) === "out") { const d = fac.get(s.facilityId)?.district || L(lang, "Not given", "उल्लेख छैन"); outBy.set(d, (outBy.get(d) ?? 0) + 1); }
            return (
              <>
                {isSample(r) && <p className="sample">{L(lang, "Sample data: fictional facilities.", "नमुना तथ्यांक: काल्पनिक संस्था।")}</p>}
                <form className="card pane" method="get" style={{ display: "flex", gap: 12, alignItems: "end" }}>
                  <label>{L(lang, "Medicine", "औषधि")}<br /><input name="q" defaultValue={q} /></label>
                  <button className="pill">{L(lang, "Find", "खोज्नुहोस्")}</button>
                </form>
                <ol className="bills">
                  {items.map((item) => (
                    <li key={item} className="card bill">
                      <b>{item}</b>
                      <ul className="flags">
                        {r.stock.filter((s) => s.item === item).map((s) => (
                          <li key={s.facilityId} className="flag-top"><span>{fac.get(s.facilityId)?.name ?? s.facilityId}{fac.get(s.facilityId)?.district ? `, ${fac.get(s.facilityId)!.district}` : ""}</span><span className={status(s) === "ok" ? "hint" : "risk"}>{word[status(s)]}</span><span className="hint">{s.asOf}</span></li>
                        ))}
                      </ul>
                    </li>
                  ))}
                  {!items.length && <li className="card empty">{L(lang, "No stock records for that.", "त्यसको मौज्दात अभिलेख छैन।")}</li>}
                </ol>
                <section className="card pane" aria-labelledby="dist">
                  <h2 id="dist">{L(lang, "Shortages by district", "जिल्ला अनुसार अभाव")}</h2>
                  <p className="hint">{L(lang, "Items out of stock in facility records, and “not available” reports from the public in the last 30 days.", "संस्थाका अभिलेखमा सकिएका सामग्री, र पछिल्ला ३० दिनमा जनताले जनाएका “उपलब्ध छैन” जानकारी।")}</p>
                  <table><thead><tr><th>{L(lang, "District", "जिल्ला")}</th><th className="num">{L(lang, "Out in records", "अभिलेखमा सकिएको")}</th><th className="num">{L(lang, "Public reports", "जनताका जानकारी")}</th></tr></thead>
                    <tbody>{[...new Set([...outBy.keys(), ...byDistrict.keys()])].sort().map((d) => <tr key={d}><td>{d}</td><td className="num">{outBy.get(d) ?? 0}</td><td className="num">{byDistrict.get(d) ?? 0}</td></tr>)}</tbody></table>
                </section>
              </>
            );
          }} />
      </Suspense>
    </main>
  );
}
