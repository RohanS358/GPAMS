"""Make the synthetic sample bills (B-03): scripts/fixtures/sample-bills/S01..S18 as PDF and PNG, plus bills.json with the
true value of every line and the flags the rules must raise.

All buyers, suppliers and bill numbers are invented and every page is stamped SAMPLE. Prices come from
data/hib-2081-medicines.json. Run: CHROME=/path/to/chrome-or-headless_shell python scripts/make_sample_bills.py
"""
import datetime as dt, html, json, os, random, subprocess, tempfile

OUT = "scripts/fixtures/sample-bills"
HIB = {m["name"]: m for m in json.load(open("data/hib-2081-medicines.json"))["medicines"]}
rnd = random.Random(2081)

# Planted problems are placed so any sensible threshold catches them and no clean line trips them:
# clean lines are priced 0.85-1.00x the HIB rate and have 19+ months of shelf life left at the bill date.
ASSUMPTIONS = {
    "referencePrice": "HIB 2081 rate per listed unit",
    "priceAbove": "planted at 1.6x, 2x and 3x; clean lines at most 1.00x",
    "priceBelow": "planted at 0.40x (below the 0.70x cut-off from the 2026 amendment); clean lines at least 0.85x",
    "shelfLife": "planted at 5 and 6 months left; clean lines 19+ months, so any threshold from 7 to 18 months works",
    "quotationLimitNpr": 500000,
    "quotationLimitNote": "assumed until the real figure is confirmed (open question in the backlog)",
    "registration": "every line counts as DDA-registered except the planted invented brand; B-04 must list the rest",
    "recall": "S12 line 1: Cetophen batch CT 2723, a real DDA recall (data/dda-recalls.json); 20 months of shelf life left",
}

SUPPLIERS = ["Sample Pharma Traders", "Example Medical Suppliers", "Test Drug House", "Demo Surgical & Pharma"]
BUYERS = [("Sample District Hospital A", "नमुना जिल्ला अस्पताल क"), ("Sample Provincial Hospital B", "नमुना प्रादेशिक अस्पताल ख"),
          ("Sample Municipality Health Section C", "नमुना नगरपालिका स्वास्थ्य शाखा ग")]


def months(d, n):
    y, m = divmod(d.month - 1 + n, 12)
    return dt.date(d.year + y, m + 1, min(d.day, 28))


def line(hib_name, qty, printed=None, pack="", per_pack=1, factor=None, left=None, batch=True, expiry=True, flags=(), real=None):
    """One bill line. factor = unit price / HIB rate; left = months of shelf life at the bill date;
    real = (batch, "YYYY-MM" mfg, "YYYY-MM" expiry) copied from a real DDA notice."""
    return dict(hib=hib_name, qty=qty, printed=printed or hib_name.capitalize(), pack=pack, per_pack=per_pack,
                factor=factor, left=left, batch=batch, expiry=expiry, flags=list(flags), real=real)


def bill(no, date, buyer, supplier, lines, photo=False):
    return dict(no=no, date=dt.date.fromisoformat(date), buyer=BUYERS[buyer], supplier=SUPPLIERS[supplier], lines=lines, photo=photo)


P, A, M, AM = "PARACETAMOL 500 MG TAB.", "AMOXYCILLIN 500MG TAB.", "METFORMIN 500 MG TAB.", "AMLODIPINE 5MG TAB."
CEF, AUG = "CEFTRIAXONE 1 GM INJ.", "AMOXYCILLIN AND CLAVULANATE 625MG TAB."
BILLS = [
    # S01 is the demo bill: 12 lines, three of them worth checking.
    bill("SPT/081-82/0412", "2025-03-14", 0, 0, [
        line(P, 5000, "Calpol 500mg Tab", factor=3.0, flags=["price_above_reference"]),
        line(A, 3000, left=5, flags=["short_shelf_life"]),
        line(M, 6000, "Glucophage 500mg Tab"), line(AM, 4000), line("OMEPRAZOLE 20MG TAB.", 3000),
        line("CIPROFLOXACIN 500 MG TAB.", 2000), line("METRONIDAZOLE 400MG TAB.", 3000),
        line("ALBENDAZOLE 400MG TAB.", 1000), line("ORAL REHYDRATION SOLUTIONS(ORS)/LTR", 500, "ORS Jeevan Jal 1L"),
        line("NORMAL SALINE 500/540ML GLASS BOTTLE", 400), line("ZINC SULPHATE 20MG TAB.", 2000),
        line("FOLIC ACID 5 MG TAB.", 2000)], photo=True),
    bill("EMS/2081/1187", "2024-11-05", 1, 1, [
        line(CEF, 800, factor=0.40, flags=["price_below_estimate"]), line("CEFIXIME 200MG TAB.", 1000),
        line("AZITHROMYCIN 250MG TAB.", 600), line("ONDANSETRON 4MG INJ", 300)]),
    bill("TDH-2207", "2025-01-22", 2, 2, [
        line("LOSARTAN 50MG TAB.", 3000, batch=False, flags=["missing_batch_or_expiry"]),
        line("ATORVASTATIN 10MG TAB.", 3000), line("GLIMEPIRIDE 1MG TAB.", 2000)]),
    bill("DSP/81-82/093", "2025-02-10", 1, 3, [
        line("PANTOPRAZOLE 40MG TAB.", 4000), line("IBUPROFEN 400MG TAB.", 3000, expiry=False, flags=["missing_batch_or_expiry"]),
        line("RANITIDINE 150 MG TAB.", 2000)], photo=True),
    bill("SPT/081-82/0533", "2025-04-02", 0, 0, [
        line("DOXYCYCLINE 100 MG CAP.", 2000, left=6, flags=["short_shelf_life"]), line("SALBUTAMOL 2MG TAB.", 2000)]),
    # S06-S08: one item bought three times in nine days, each bill under the quotation limit, together over it.
    bill("EMS/2081/1402", "2025-05-04", 2, 1, [line(CEF, 5400, factor=1.0, flags=["split_purchase"])]),
    bill("EMS/2081/1419", "2025-05-08", 2, 1, [line(CEF, 5300, factor=1.0, flags=["split_purchase"])]),
    bill("EMS/2081/1437", "2025-05-12", 2, 1, [line(CEF, 5200, factor=1.0, flags=["split_purchase"])], photo=True),
    bill("TDH-2311", "2025-02-27", 0, 2, [
        line(CEF, 500, "Ceftrizone-X 1g Inj", flags=["not_registered"]), line("ENALAPRIL 5MG TAB.", 2000)]),
    bill("DSP/81-82/141", "2025-03-30", 1, 3, [
        line(AUG, 1500, "Augmentin 625 Duo Tab", factor=2.0, flags=["price_above_reference"]),
        line("METRONIDAZOLE 400MG TAB.", 2000)]),
    bill("SPT/081-82/0601", "2025-06-18", 2, 0, [
        line("ONDANSETRON 4MG TAB.", 1000, factor=1.6, batch=False, flags=["price_above_reference", "missing_batch_or_expiry"]),
        line(M, 4000), line(AM, 3000)]),
    # S12 carries a real recalled batch; S13-S18 are clean, so a rule that flags too much shows up.
    bill("EMS/2081/0955", "2024-09-12", 0, 1, [line(P, 10000, "Cetophen 500mg Tab (strip of 10)", "1x10", 10,
                                                     real=("CT 2723", "2023-06", "2026-05"), flags=["recalled_batch"]),
                                                line(A, 4000), line("FERROUS FUMARATE + FOLIC ACID (ZN) TAB.", 3000)]),
    bill("TDH-2050", "2024-10-03", 1, 2, [line("RINGERS LACTATE 500/540/ML GLASS BOTTLE", 300), line(CEF, 400),
                                          line("OXYTOCIN 10 IU/ML INJ.", 200)], photo=True),
    bill("DSP/81-82/052", "2024-12-15", 2, 3, [line(M, 5000, "Metformin 500mg Tab (strip of 10)", "1x10", 10), line(AM, 3000),
                                              line("ATORVASTATIN 10MG TAB.", 2000), line("LOSARTAN 50MG TAB.", 2000)]),
    bill("SPT/081-82/0477", "2025-03-21", 0, 0, [line("AZITHROMYCIN 250MG TAB.", 500), line("CIPROFLOXACIN 500 MG TAB.", 1000)]),
    bill("EMS/2081/1288", "2025-04-16", 1, 1, [line("CEFIXIME 200MG TAB.", 800), line("PANTOPRAZOLE 40MG TAB.", 2000),
                                              line("DICLOFENAC 25 MG / ML, 3 ML INJ.", 300)]),
    bill("TDH-2398", "2025-05-29", 2, 2, [line("ALBENDAZOLE 400MG TAB.", 2000), line("ZINC SULPHATE 20MG TAB.", 3000),
                                          line("ORAL REHYDRATION SOLUTIONS(ORS)/LTR", 1000, "ORS Jeevan Jal 1L")]),
    bill("DSP/81-82/177", "2025-06-30", 0, 3, [line(AUG, 1000, "Augmentin 625 Duo Tab"), line("FOLIC ACID 5 MG TAB.", 3000)], photo=True),
]


def build(i, b):
    rows, truth = [], []
    for n, l in enumerate(b["lines"], 1):
        ref = HIB[l["hib"]]
        unit = round(ref["rate"] * (l["factor"] or rnd.uniform(0.85, 1.0)), 2)
        mfg = months(b["date"], -rnd.randint(1, 5))
        exp = months(b["date"], l["left"]) if l["left"] else months(mfg, rnd.choice([24, 36]))
        batch = f"{rnd.choice('ABCDKMNPRT')}{rnd.choice('ABCDKMNPRT')}{rnd.randint(1000, 9999)}" if l["batch"] else None
        if l["real"]:  # after the random draws, so the other bills stay the same
            batch, mfg, exp = l["real"][0], dt.date.fromisoformat(l["real"][1] + "-01"), dt.date.fromisoformat(l["real"][2] + "-01")
        price = round(unit * l["per_pack"], 2)
        qty = l["qty"] // l["per_pack"]
        rows.append((n, l["printed"], l["pack"], batch or "", mfg.strftime("%m/%Y"), exp.strftime("%m/%Y") if l["expiry"] else "",
                     qty, price, round(qty * price, 2)))
        truth.append({"line": n, "printed": l["printed"], "hibCode": ref["code"], "hibName": ref["name"], "hibRate": ref["rate"],
                      "pack": l["pack"] or None, "qty": qty, "price": price, "unitsPerPack": l["per_pack"], "unitPrice": unit,
                      "amount": round(qty * price, 2), "batch": batch, "mfg": mfg.strftime("%Y-%m"),
                      "expiry": exp.strftime("%Y-%m") if l["expiry"] else None, "expectedFlags": l["flags"]})
    total = round(sum(r[-1] for r in rows), 2)
    return rows, {"id": f"S{i:02d}", "billNo": b["no"], "date": b["date"].isoformat(), "buyer": b["buyer"][0],
                  "supplier": b["supplier"], "total": total, "photoStyle": b["photo"], "lines": truth}


CSS = """
body{margin:0;font:13px/1.35 "Noto Sans","Noto Sans Devanagari",sans-serif;color:#111;background:#fff}
.page{position:relative;width:760px;padding:28px 32px;background:#fffdf7}
.photo{background:#8a8478;padding:40px}.photo .page{transform:rotate(-1.2deg);box-shadow:0 6px 18px #0006;filter:contrast(.92) brightness(.97)}
h1{margin:0;font-size:20px}.sub{color:#444}.hdr{display:flex;justify-content:space-between;border-bottom:2px solid #111;padding-bottom:8px}
table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #555;padding:3px 5px;text-align:left}
td.n{text-align:right}.stamp{position:absolute;top:40%;left:18%;font-size:90px;color:#c0000022;transform:rotate(-25deg);font-weight:700}
.foot{margin-top:18px;display:flex;justify-content:space-between}
"""


def page(rows, t, nep):
    tr = "".join(f"<tr><td>{n}</td><td>{html.escape(d)}</td><td>{p}</td><td>{bt}</td><td>{m}</td><td>{e}</td>"
                 f"<td class=n>{q:,}</td><td class=n>{pr:,.2f}</td><td class=n>{a:,.2f}</td></tr>" for n, d, p, bt, m, e, q, pr, a in rows)
    return f"""<!DOCTYPE html><html><head><meta charset=utf-8><style>{CSS}</style></head>
<body class="{'photo' if t['photoStyle'] else ''}"><div class=page><div class=stamp>SAMPLE</div>
<div class=hdr><div><h1>{html.escape(t['supplier'])}</h1><div class=sub>Wholesale medicines · PAN 000000000 (sample)</div></div>
<div><b>TAX INVOICE / बिल</b><br>No: {t['billNo']}<br>Date: {t['date']}</div></div>
<p>Buyer: <b>{html.escape(t['buyer'])}</b> / {nep}</p>
<table><tr><th>S.N.</th><th>Description</th><th>Pack</th><th>Batch</th><th>Mfg</th><th>Exp</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>{tr}
<tr><td colspan=8><b>Total (NPR)</b></td><td class=n><b>{t['total']:,.2f}</b></td></tr></table>
<div class=foot><span>Medicines are VAT exempt.</span><span>Received by: ____________</span></div>
<p class=sub>Synthetic bill for testing AushadhiLens. Not a real transaction.</p></div></body></html>"""


def main():
    chrome = os.environ["CHROME"]
    os.makedirs(OUT, exist_ok=True)
    bills = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, b in enumerate(BILLS, 1):
            rows, t = build(i, b)
            bills.append(t)
            src = os.path.join(tmp, f"{t['id']}.html")
            open(src, "w").write(page(rows, t, b["buyer"][1]))
            base = os.path.abspath(f"{OUT}/{t['id']}")
            common = [chrome, "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars"]
            subprocess.run(common + ["--no-pdf-header-footer", f"--print-to-pdf={base}.pdf", src], check=True, capture_output=True)
            subprocess.run(common + [f"--window-size=860,{330 + 26 * len(rows) + (90 if t['photoStyle'] else 0)}", f"--screenshot={base}.png", src], check=True, capture_output=True)
    # The check left behind: every planted rule is present, and split bills stay under the limit but not together.
    flags = [f for b in bills for l in b["lines"] for f in l["expectedFlags"]]
    assert {"price_above_reference", "price_below_estimate", "short_shelf_life", "missing_batch_or_expiry",
            "split_purchase", "not_registered", "recalled_batch"} <= set(flags)
    split = [b["total"] for b in bills if any("split_purchase" in l["expectedFlags"] for l in b["lines"])]
    assert all(s < ASSUMPTIONS["quotationLimitNpr"] for s in split) and sum(split) > ASSUMPTIONS["quotationLimitNpr"], split
    json.dump({"about": "Synthetic bills for B-03. Ground truth for extraction (B-06) and the rules (B-09 to B-14).",
               "assumptions": ASSUMPTIONS, "bills": bills}, open(f"{OUT}/bills.json", "w"), indent=1, ensure_ascii=False)
    print(len(bills), "bills,", len(flags), "expected flags")


if __name__ == "__main__":
    main()
