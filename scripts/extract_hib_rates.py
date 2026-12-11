"""Extract the "Listed medicines" table from the HIB benefit package 2081 PDF into data/hib-2081-medicines.json.

Source PDF (hib.gov.np link is now 404, archived copy):
https://web.archive.org/web/20241123094024id_/https://hib.gov.np/public/uploads/shares/Final_Benefit_Package_2081_Aug08_2024.pdf

Run: pip install pdfplumber && python scripts/extract_hib_rates.py path/to/hib.pdf
Rows are cut on the table's horizontal rules, so names wrapped over several lines stay whole.
"""
import json, re, sys
import pdfplumber

PDF_SHA256 = "bcecb90c94e72467b306840cff6ed4a7dbd3bc2015a3f140faeb9df9530810a3"
# Column left edges, in PDF points, read from the table's vertical rules.
COLS = [("sn", 51), ("code", 77), ("name", 155), ("rate", 334), ("three_month", 422), ("cap", 487), ("end", 535)]
CODE = re.compile(r"^MED\d{3,4}[A-Z]*$")


def column(x):
    for (key, left), (_, right) in zip(COLS, COLS[1:]):
        if left <= x < right:
            return key


def rows(page):
    rules = sorted({round(r["top"], 1) for r in page.rects if r["height"] < 1 and r["width"] > 400})
    words = page.extract_words()
    for top, bottom in zip(rules, rules[1:]):
        cells = {}
        for w in sorted((w for w in words if top <= (w["top"] + w["bottom"]) / 2 < bottom), key=lambda w: (round(w["top"]), w["x0"])):
            cells.setdefault(column(w["x0"]), []).append(w["text"])
        code = cells.get("code", [""])[0]
        if CODE.match(code):
            yield {k: " ".join(v) for k, v in cells.items()}


def main(path):
    import hashlib
    sha = hashlib.sha256(open(path, "rb").read()).hexdigest()
    assert sha == PDF_SHA256, f"different PDF: {sha}"
    out = []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            for c in rows(page):
                rate, cap, three = c["rate"], c.get("cap", ""), c.get("three_month", "").replace("N0", "NO")
                m = {
                    "code": c["code"],
                    "name": re.sub(r"\s+", " ", c.get("name", "")).strip(),
                    "rate": float(re.match(r"[\d.]+", rate).group()),  # "0.9/cap" -> 0.9
                    "threeMonths": {"YES": True, "NO": False}.get(three),  # None when blank or unreadable ("D")
                    "capPerVisit": int(cap) if cap.isdigit() else None,
                }
                if not re.fullmatch(r"[\d.]+", rate): m["rateNote"] = rate
                if cap and not cap.isdigit(): m["capNote"] = cap
                out.append(m)
    # Spot checks against the PDF, read by eye.
    by = {m["code"]: m for m in out}
    assert len(out) == len(by) == 1289, len(out)
    assert by["MED001IVFES"] == {"code": "MED001IVFES", "name": "10% DEXTROSE 500/540ML GLASS BTL.", "rate": 70.0, "threeMonths": False, "capPerVisit": 10}
    assert by["MED005IVF"]["name"] == "10% DEXTROSE SALINE 1000ML PLASTIC NIPPLE HEAD" and by["MED005IVF"]["rate"] == 70.0
    assert by["MED074ABES"]["name"] == "AMOXYCILLIN 500MG TAB." and by["MED074ABES"]["rate"] == 8.0
    assert by["MED718ADES"]["name"] == "METFORMIN 500 MG TAB." and by["MED718ADES"]["rate"] == 2.0
    assert by["MED121ST"]["rate"] == 0.9 and by["MED121ST"]["rateNote"] == "0.9/cap"
    assert by["MED079AB"]["threeMonths"] is None and by["MED1001DEV"]["rate"] > 0
    assert by["MED063ES"]["rate"] == 5.0 and by["MED015CA"]["capPerVisit"] == 360
    json.dump({
        "source": "HIB benefit package 2081, Listed medicines (approved 2081/04/15)",
        "url": "https://web.archive.org/web/20241123094024id_/https://hib.gov.np/public/uploads/shares/Final_Benefit_Package_2081_Aug08_2024.pdf",
        "sha256": sha,
        "rateUnit": "NPR per unit as listed in the item name (tab, cap, vial, bottle, tube)",
        "medicines": out,
    }, open("data/hib-2081-medicines.json", "w"), indent=1, ensure_ascii=False)
    print(len(out), "medicines")


if __name__ == "__main__":
    main(sys.argv[1])
