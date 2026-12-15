"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Art from "@/app/art";
import Speak from "@/app/speak";
import { reason, TITLES } from "@/lib/reasons";
import { checkBills } from "@/lib/rules";
import { readVault, removeFromVault, type VaultBill } from "@/lib/vault";

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

export default function Vault({ ne }: { ne: boolean }) {
  const [rows, setRows] = useState<VaultBill[] | null>(null);
  const t = (en: string, np: string) => (ne ? np : en);
  useEffect(() => setRows(readVault()), []);
  if (!rows) return <p className="hint">…</p>;
  if (!rows.length) return <div className="card empty dx-empty-art"><Art name="upload" size={170} /><p>{t("No bills saved on this phone yet.", "यो फोनमा अझै कुनै बिल राखिएको छैन।")} <Link href="/check">{t("Check a bill", "बिल जाँच्नुहोस्")}</Link></p></div>;
  const flags = checkBills(rows.map((r) => r.bill));
  const total = flags.reduce((s, f) => s + f.moneyAtRisk, 0);
  return (
    <>
      <p className="card pane"><b>{rows.length}</b> {t("bills", "बिल")} · <b>{flags.length}</b> {t("flags", "सङ्केत")} · <b>{rs(total)}</b> {t("worth checking", "जाँच्न लायक")} · <button type="button" className="textlink" onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" })); a.download = "my-bills.json"; a.click(); }}>{t("Download all", "सबै डाउनलोड")}</button></p>
      <ol className="bills">
        {rows.map((r, i) => {
          const fl = flags.filter((f) => f.bill === i);
          return (
            <li key={r.id} className="card bill">
              <div className="flag-top"><b>{r.bill.supplier.value ?? t("Unknown seller", "अज्ञात विक्रेता")}</b><span>{r.bill.billDate.value ?? new Date(r.at).toISOString().slice(0, 10)} · {t("Bill", "बिल")} {r.bill.billNo.value ?? "—"}</span><span className={fl.length ? "risk" : "hint"}>{fl.length ? `${fl.length} ${t("flags", "सङ्केत")}` : t("nothing flagged", "केही सङ्केत छैन")}</span>
                <button type="button" className="verdict wrong" onClick={() => { if (confirm(t("Delete this bill from your phone?", "यो बिल फोनबाट मेट्ने?"))) { removeFromVault(r.id); setRows(readVault()); } }}>{t("Delete", "मेट्नुहोस्")}</button></div>
              {fl.map((f, k) => <p key={k}><b>{TITLES[f.rule][ne ? "ne" : "en"]}</b>: {reason(f, ne ? "ne" : "en")} <Speak text={reason(f, "ne")} /></p>)}
            </li>
          );
        })}
      </ol>
    </>
  );
}
