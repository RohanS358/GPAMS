"""Seven bill layouts, the kinds a Nepali pharmacy supplier really prints. Each returns an HTML string with one #page element."""
from common import *

DISC = "Synthetic bill made for testing AushadhiLens. Not a real transaction."
BASE = "<!doctype html><meta charset=utf-8><style>*{box-sizing:border-box}body{margin:0;background:#fff}table{border-collapse:collapse}</style>"
def wrap(css, body, bg="#fff"): return f'{BASE}<style>{css}</style><body style="background:{bg}"><div id="page">{body}</div></body>'
def rows(b, f, fmt, cols):
    out = []
    for i, l in enumerate(b["lines"], 1):
        out.append("<tr>" + "".join(f(i, l, c) for c in cols) + "</tr>")
    return "".join(out)

# ---- T1: classic A4 tax invoice, black on white, letterhead -------------------------------------------------------------
def t1(b, k, fmt="mm/yyyy"):
    s = contact(b["supplier"], k); r = seed(b["id"])
    cell = lambda i, l, c: {"sn": f'<td class=c>{i}</td>', "d": f'<td>{e(l["printed"])}</td>', "pk": f'<td class=c>{e(l["pack"] or "")}</td>', "bt": f'<td class=c>{e(l["batch"] or "")}</td>',
                            "mf": f'<td class=c>{ym(l["mfg"], fmt)}</td>', "ex": f'<td class=c>{ym(l["expiry"], fmt)}</td>', "q": f'<td class=n>{qty(l["qty"])}</td>', "rt": f'<td class=n>{money(l["price"])}</td>', "am": f'<td class=n>{money(l["amount"])}</td>'}[c]
    css = """#page{width:794px;padding:34px 40px 28px;font:13px/1.35 'Liberation Sans',Arial,sans-serif;color:#111}
.hd{display:flex;gap:14px;align-items:center;border-bottom:3px double #111;padding-bottom:10px} .hd h1{font:700 30px 'Liberation Serif',serif;margin:0;letter-spacing:.3px} .hd p{margin:1px 0;font-size:12px}
.t{margin:12px 0 8px;text-align:center;font:700 17px 'Liberation Sans';letter-spacing:1px} .meta{display:flex;justify-content:space-between;gap:20px;margin-bottom:8px} .meta div{flex:1;border:1px solid #111;padding:6px 8px;font-size:12.5px;line-height:1.5}
table.l{width:100%;font-size:12.5px} .l th{background:#e8e8e8;border:1px solid #111;padding:5px 4px;font-weight:700} .l td{border:1px solid #111;padding:5px 6px;height:26px} .c{text-align:center}.n{text-align:right}
.tot{display:flex;justify-content:space-between;margin-top:8px;gap:16px} .tot .w{flex:1;border:1px solid #111;padding:8px;font-size:12.5px} .tot table{font-size:13px} .tot td{padding:4px 10px;border:1px solid #111}
.ft{display:flex;justify-content:space-between;align-items:flex-end;margin-top:14px;font-size:12px} .small{font-size:10.5px;color:#444;margin-top:10px}"""
    body = f'''<div class=hd>{logo("#111",56)}<div style="flex:1"><h1>{e(b["supplier"])}</h1><p>Importers &amp; Distributors of Pharmaceuticals, Surgical &amp; Hospital Supplies</p><p>{e(s["addr"])} &nbsp;|&nbsp; Ph: {s["phone"]} &nbsp;|&nbsp; Mob: {s["mob"]}</p><p>PAN No: <b>{s["pan"]}</b> &nbsp;|&nbsp; DDA Lic. No: {s["dda"]}</p></div></div>
<div class=t>TAX INVOICE / कर बीजक</div>
<div class=meta><div><b>Buyer:</b> {e(b["buyer"][0])}<br>{e(b["buyer"][1])}<br>Order Ref: PO/{b["date"].year}/{r.randint(100, 999)} &nbsp; Mode: {r.choice(["Credit", "Cheque", "Cash"])}</div><div>Invoice No: <b>{e(b["billNo"])}</b><br>Date: {b["date"]:%d/%m/%Y}<br>Miti: {miti(b["date"])}<br>Challan No: {r.randint(1000, 9999)}</div></div>
<table class=l><tr><th style="width:34px">S.N.</th><th>Description of Goods</th><th style="width:52px">Pack</th><th style="width:74px">Batch No.</th><th style="width:62px">Mfg.</th><th style="width:62px">Exp.</th><th style="width:60px">Qty</th><th style="width:66px">Rate</th><th style="width:86px">Amount</th></tr>
{rows(b, cell, fmt, ["sn", "d", "pk", "bt", "mf", "ex", "q", "rt", "am"])}</table>
<div class=tot><div class=w><b>In words:</b> {words(b["total"])}<br><br><b>Terms:</b> Payment within 30 days. Goods once sold will not be taken back. Subject to Kathmandu jurisdiction.<br>Bank: Sample Commercial Bank, A/C 0000-{r.randint(100000, 999999)}</div>
<table><tr><td>Sub total</td><td class=n>{money(b["total"])}</td></tr><tr><td>Discount</td><td class=n>0.00</td></tr><tr><td>VAT (exempt)</td><td class=n>0.00</td></tr><tr><td><b>Grand total</b></td><td class=n><b>{money(b["total"])}</b></td></tr></table></div>
<div class=ft><div>Received by: ________________<br>Name / Seal</div><div style="text-align:center">{stamp(b["supplier"], "AUTHORISED", "#1f3a93", 110, -6)}</div><div style="text-align:center">{signature("#1a2a7a", b["id"])}<br>_____________________<br>For {e(b["supplier"])}</div></div><div class=small>E. &amp; O.E. &nbsp;·&nbsp; {DISC}</div>'''
    return wrap(css, body)

# ---- T2: modern A4, colour header band, striped rows ----------------------------------------------------------------------
def t2(b, k, fmt="yyyy-mm", color="#0b5d75"):
    s = contact(b["supplier"], k); r = seed(b["id"])
    cell = lambda i, l, c: {"d": f'<td><b>{e(l["printed"])}</b><div class=sub>{e(l["pack"] or "")}{" · " if l["pack"] and l["batch"] else ""}{("Batch " + l["batch"]) if l["batch"] else ""}</div></td>', "mf": f'<td>{ym(l["mfg"], fmt)}</td>', "ex": f'<td>{ym(l["expiry"], fmt)}</td>',
                            "q": f'<td class=n>{qty(l["qty"])}</td>', "rt": f'<td class=n>{money(l["price"])}</td>', "am": f'<td class=n><b>{money(l["amount"])}</b></td>', "sn": f'<td>{i:02d}</td>'}[c]
    css = f"""#page{{width:794px;font:13px/1.4 'DejaVu Sans',Arial,sans-serif;color:#1c2b33;background:#fff;padding-bottom:26px}}
.band{{background:{color};color:#fff;padding:26px 40px;display:flex;justify-content:space-between;align-items:center}} .band h1{{margin:0;font-size:24px;letter-spacing:.2px}} .band p{{margin:2px 0;font-size:11.5px;opacity:.9}} .inv{{text-align:right}} .inv b{{font-size:26px;letter-spacing:1px;display:block;white-space:nowrap}}
.cards{{display:flex;gap:14px;margin:22px 40px 8px}} .card{{flex:1;border:1px solid #d6e0e4;border-radius:8px;padding:10px 12px;font-size:12px}} .card h4{{margin:0 0 4px;font-size:10px;letter-spacing:1.4px;color:{color}}}
table.l{{width:calc(100% - 80px);margin:12px 40px 0;font-size:12.5px}} .l th{{text-align:left;font-size:10.5px;letter-spacing:1px;color:#fff;background:#274552;padding:8px}} .l td{{padding:8px;border-bottom:1px solid #e3ebee}} .l tr:nth-child(even) td{{background:#f5f9fa}} .n{{text-align:right}} .sub{{font-size:10.5px;color:#5d7782}}
.sum{{display:flex;justify-content:space-between;margin:16px 40px 0;gap:20px}} .tb{{background:#eaf4f7;border-radius:8px;padding:12px 18px;min-width:250px}} .tb div{{display:flex;justify-content:space-between;gap:18px;padding:2px 0}} .tb .g{{border-top:1px solid #b9d3dc;margin-top:6px;padding-top:6px;font-size:16px;font-weight:700;color:{color}}}
.foot{{display:flex;justify-content:space-between;align-items:flex-end;margin:22px 40px 0;font-size:11.5px}} .small{{margin:14px 40px 0;font-size:10px;color:#7a8e96}}"""
    body = f'''<div class=band><div style="display:flex;gap:14px;align-items:center">{logo("#fff", 50)}<div><h1>{e(b["supplier"])}</h1><p>{e(s["addr"])} · {s["phone"]} · PAN {s["pan"]}</p></div></div><div class=inv>INVOICE<b>#{e(b["billNo"])}</b><span style="font-size:12px">{b["date"]:%d %b %Y} · Miti {miti(b["date"])}</span></div></div>
<div class=cards><div class=card><h4>BILLED TO</h4><b>{e(b["buyer"][0])}</b><br>{e(b["buyer"][1])}<br>Nepal</div><div class=card><h4>PAYMENT</h4>Terms: Net {r.choice([15, 30, 45])} days<br>Due: {(b["date"] + dt.timedelta(days=30)):%d %b %Y}<br>Ref: PO-{r.randint(1000, 9999)}</div><div class=card><h4>DDA LICENCE</h4>{s["dda"]}<br>VAT: Exempt (medicines)</div></div>
<table class=l><tr><th style="width:36px">#</th><th>ITEM</th><th style="width:70px">MFG</th><th style="width:70px">EXP</th><th style="width:64px" class=n>QTY</th><th style="width:70px" class=n>RATE</th><th style="width:96px" class=n>AMOUNT</th></tr>
{rows(b, cell, fmt, ["sn", "d", "mf", "ex", "q", "rt", "am"])}</table>
<div class=sum><div style="font-size:12px;max-width:380px"><b>Amount in words</b><br>{words(b["total"])}<div style="margin-top:12px">{qrlike(21, 3, "#274552", b["id"])}</div></div><div class=tb><div><span>Subtotal</span><span>NPR {money(b["total"])}</span></div><div><span>Discount</span><span>0.00</span></div><div class=g><span>Total due</span><span>NPR {money(b["total"])}</span></div></div></div>
<div class=foot><div>Thank you for your business.<br>Please quote the invoice number when paying.</div><div style="text-align:center">{signature("#274552", b["id"])}<br>Authorised signatory</div></div><div class=small>{DISC}</div>'''
    return wrap(css, body)

# ---- T3: 80 mm thermal receipt --------------------------------------------------------------------------------------------
def t3(b, k, fmt="mm/yy"):
    s = contact(b["supplier"], k); r = seed(b["id"]); items = []
    for i, l in enumerate(b["lines"], 1):
        items.append(f'<div class=it>{i}. {e(l["printed"].upper())}</div><div class=ln><span>{qty(l["qty"])} x {money(l["price"])}</span><span>{money(l["amount"])}</span></div><div class=bx>B:{e(l["batch"] or "-")}  EXP:{ym(l["expiry"], fmt) or "-"}</div>')
    css = """#page{width:302px;padding:18px 14px 22px;font:12px/1.3 'DejaVu Sans Mono','Liberation Mono',monospace;color:#1b1b1b;background:#fdfdfb} .c{text-align:center} .big{font-weight:700;font-size:15px}
.sep{border-top:1px dashed #222;margin:7px 0} .it{margin-top:5px;font-weight:700} .ln{display:flex;justify-content:space-between} .bx{font-size:10.5px;color:#444} .tt{display:flex;justify-content:space-between;font-weight:700;font-size:14px}"""
    body = f'''<div class="c big">{e(b["supplier"].upper())}</div><div class=c>{e(s["addr"])}<br>PH: {s["phone"]}<br>PAN: {s["pan"]}</div><div class=sep></div><div class="c"><b>TAX INVOICE</b></div>
<div class=ln><span>BILL NO:</span><span>{e(b["billNo"])}</span></div><div class=ln><span>DATE:</span><span>{b["date"]:%d/%m/%Y}</span></div><div class=ln><span>MITI:</span><span>{miti(b["date"])}</span></div><div>CUST: {e(b["buyer"][0])[:30]}</div><div class=sep></div>{"".join(items)}<div class=sep></div>
<div class=ln><span>SUB TOTAL</span><span>{money(b["total"])}</span></div><div class=ln><span>VAT</span><span>0.00</span></div><div class=tt><span>TOTAL</span><span>{money(b["total"])}</span></div><div class=sep></div><div style="font-size:10.5px">{words(b["total"])}</div><div class=sep></div>
<div class=c style="margin:8px 0">{barcode(46, 42, "#111", b["id"])}<br><span style="font-size:10px">{r.randint(10**11, 10**12 - 1)}</span></div><div class=c>THANK YOU. VISIT AGAIN</div><div class=c style="font-size:9px;margin-top:6px;color:#555">{DISC}</div>'''
    return wrap(css, body, "#fff")

# ---- T4: dot-matrix carbon-copy challan/invoice (blue ink) ------------------------------------------------------------------
def t4(b, k, fmt="mm-yyyy"):
    s = contact(b["supplier"], k); r = seed(b["id"]); ink = "#1c3a9e"
    cell = lambda i, l, c: {"sn": f'<td>{i}</td>', "d": f'<td>{e(l["printed"].upper())}</td>', "bt": f'<td>{e(l["batch"] or "")}</td>', "mf": f'<td>{ym(l["mfg"], fmt)}</td>', "ex": f'<td>{ym(l["expiry"], fmt)}</td>', "q": f'<td class=n>{qty(l["qty"])}</td>', "rt": f'<td class=n>{money(l["price"])}</td>', "am": f'<td class=n>{money(l["amount"])}</td>'}[c]
    css = f"""#page{{width:794px;padding:30px 36px 34px;background:#fbf4f1;font:13px/1.55 'DejaVu Sans Mono','Liberation Mono',monospace;color:{ink}}}
.pre{{color:#c8837a;border:1px solid #d9a8a0;padding:8px 12px;display:flex;justify-content:space-between;font:12px 'Liberation Sans',sans-serif}} h1{{margin:0;font:700 26px 'Liberation Serif',serif;color:#b4463c;letter-spacing:1px}}
table.l{{width:100%;margin-top:10px}} .l th{{font:700 11.5px 'Liberation Sans',sans-serif;color:#b4463c;border:1px solid #d9a8a0;padding:4px}} .l td{{border-left:1px solid #e6c4bd;border-right:1px solid #e6c4bd;padding:3px 6px;text-shadow:0 0 .6px {ink}}} .l tr:last-child td{{border-bottom:1px solid #d9a8a0}} .n{{text-align:right}}
.row{{display:flex;justify-content:space-between;margin-top:10px}} .row div{{text-shadow:0 0 .6px {ink}}}"""
    body = f'''<div class=pre><div><h1>{e(b["supplier"].upper())}</h1>{e(s["addr"])} · Ph {s["phone"]} · PAN {s["pan"]}</div><div style="text-align:right;color:#b4463c"><b>INVOICE CUM CHALLAN</b><br>No. <span style="color:{ink}">{e(b["billNo"])}</span></div></div>
<div class=row><div>M/S : {e(b["buyer"][0])}</div><div>DATE : {b["date"]:%d-%m-%Y}</div></div><div class=row><div>ORDER NO. : PO-{r.randint(1000, 9999)}</div><div>VEHICLE NO. : BA {r.randint(1, 9)} KHA {r.randint(1000, 9999)}</div></div>
<table class=l><tr><th style="width:30px">S.N</th><th>PARTICULARS</th><th style="width:78px">BATCH</th><th style="width:76px">MFG</th><th style="width:76px">EXP</th><th style="width:60px">QTY</th><th style="width:66px">RATE</th><th style="width:92px">AMOUNT</th></tr>{rows(b, cell, fmt, ["sn", "d", "bt", "mf", "ex", "q", "rt", "am"])}</table>
<div class=row><div>{words(b["total"]).upper()}</div><div><b>TOTAL Rs. {money(b["total"])}</b></div></div>
<div class=row style="align-items:center"><div style="color:#b4463c;font:11px 'Liberation Sans'">Goods received in good condition.<br>Subject to Kathmandu jurisdiction.</div><div>{stamp("RECEIVED " + b["buyer"][0], f"{b['date']:%d/%m/%y}", "#6a2f9c", 120, 10)}</div><div style="text-align:center">{signature(ink, b["id"], 110)}<br><span style="font:11px 'Liberation Sans'">Authorised signature</span></div></div><div style="font:9px 'Liberation Sans';color:#a77;margin-top:6px">{DISC}</div>'''
    return wrap(css, body, "#fbf4f1")

# ---- T5: Nepali bilingual invoice -------------------------------------------------------------------------------------------
def t5(b, k, fmt="mm/yyyy"):
    s = contact(b["supplier"], k); r = seed(b["id"]); red = "#a3281f"
    cell = lambda i, l, c: {"sn": f'<td class=c>{i}</td>', "d": f'<td>{e(l["printed"])}</td>', "bt": f'<td class=c>{e(l["batch"] or "")}</td>', "ex": f'<td class=c>{ym(l["expiry"], fmt)}</td>', "q": f'<td class=n>{qty(l["qty"])}</td>', "rt": f'<td class=n>{money(l["price"])}</td>', "am": f'<td class=n>{money(l["amount"])}</td>'}[c]
    css = f"""#page{{width:794px;padding:30px 40px 26px;font:13px/1.45 'Noto Sans Devanagari','Liberation Sans',sans-serif;color:#1b1b1b;border-top:10px solid {red}}}
h1{{margin:0;font:700 28px 'Noto Sans Devanagari','Liberation Serif';color:{red};text-align:center}} .c{{text-align:center}} .n{{text-align:right}} .m{{display:flex;justify-content:space-between;margin:10px 0;font-size:12.5px}}
table.l{{width:100%;margin-top:6px;font-size:12.5px}} .l th{{border:1.5px solid {red};color:{red};padding:5px;font-weight:700}} .l td{{border:1px solid #777;padding:5px 6px;height:27px}}
.bt{{display:flex;justify-content:space-between;margin-top:10px;gap:14px;align-items:flex-end}} .tt{{border:1.5px solid {red};padding:6px 12px;font-size:14px}}"""
    body = f'''<h1>{e(b["supplier"])}</h1><div class=c style="font-size:12px">औषधि तथा शल्य चिकित्सा सामग्री आयातकर्ता तथा वितरक · {e(s["addr"])} · फोन: {s["phone"]}<br>स्थायी लेखा नं. (PAN): <b>{s["pan"]}</b> · औषधि व्यवस्था विभाग दर्ता नं.: {s["dda"]}</div>
<div class=c style="margin:10px 0 4px;font:700 17px 'Noto Sans Devanagari'">कर बीजक <span style="font-weight:400">(Tax Invoice)</span></div>
<div class=m><div>श्री: <b>{e(b["buyer"][1])}</b> <span style="color:#555">({e(b["buyer"][0])})</span></div><div>बिल नं.: <b>{e(b["billNo"])}</b></div></div><div class=m><div>भुक्तानी: {r.choice(["उधारो", "नगद", "चेक"])}</div><div>मिति: {miti(b["date"])} &nbsp;(Date: {b["date"]:%d/%m/%Y})</div></div>
<table class=l><tr><th style="width:36px">क्र.सं.</th><th>विवरण</th><th style="width:78px">ब्याच नं.</th><th style="width:74px">म्याद सकिने</th><th style="width:62px">परिमाण</th><th style="width:66px">दर</th><th style="width:90px">रकम (रु.)</th></tr>{rows(b, cell, fmt, ["sn", "d", "bt", "ex", "q", "rt", "am"])}</table>
<div class=bt><div style="font-size:12.5px;flex:1"><b>अक्षरमा:</b> {words(b["total"])}<br><span style="font-size:11px;color:#555">औषधिमा मूल्य अभिवृद्धि कर छुट। बिक्री भएको सामान फिर्ता हुँदैन।</span></div><div class=tt>जम्मा रु. <b>{money(b["total"])}</b></div></div>
<div class=m style="margin-top:22px;align-items:flex-end"><div>बुझिलिनेको सही: ___________</div><div>{stamp(b["supplier"], "सक्कल", red, 104, 6)}</div><div class=c>{signature("#1a2a7a", b["id"], 110)}<br>प्रमाणित गर्ने</div></div><div style="font-size:10px;color:#777">{DISC}</div>'''
    return wrap(css, body)

# ---- T6: landscape compact invoice with discount and taxable columns ---------------------------------------------------------
def t6(b, k, fmt="mon-yy"):
    s = contact(b["supplier"], k); r = seed(b["id"]); hs = [r.randint(3003, 3006) for _ in b["lines"]]
    cell = lambda i, l, c: {"sn": f'<td class=c>{i}</td>', "hs": f'<td class=c>{hs[i - 1]}.{r.randint(10, 90)}</td>', "d": f'<td>{e(l["printed"])}</td>', "pk": f'<td class=c>{e(l["pack"] or "-")}</td>', "bt": f'<td class=c>{e(l["batch"] or "")}</td>', "ex": f'<td class=c>{ym(l["expiry"], fmt)}</td>', "q": f'<td class=n>{qty(l["qty"])}</td>', "rt": f'<td class=n>{money(l["price"])}</td>', "ds": '<td class=n>0.00</td>', "tx": f'<td class=n>{money(l["amount"])}</td>', "am": f'<td class=n>{money(l["amount"])}</td>'}[c]
    css = """#page{width:1123px;padding:26px 34px 22px;font:12px/1.3 'Liberation Sans Narrow','Liberation Sans',sans-serif;color:#111;background:#fff} .top{display:flex;justify-content:space-between;gap:18px;border:1.5px solid #111;padding:10px 14px} .top h1{margin:0;font:700 26px 'Liberation Sans'} .top p{margin:1px 0}
.pb{display:flex;gap:18px;margin-top:8px} .pb div{flex:1;border:1px solid #111;padding:6px 10px;line-height:1.5} table.l{width:100%;margin-top:8px} .l th{border:1px solid #111;background:#d9e2ec;padding:4px;font-size:11.5px} .l td{border:1px solid #888;padding:4px 6px} .c{text-align:center}.n{text-align:right}
.bt{display:flex;gap:18px;margin-top:8px} .bt .w{flex:1;border:1px solid #111;padding:8px} .bt table td{border:1px solid #111;padding:4px 12px;font-size:13px}"""
    body = f'''<div class=top><div style="display:flex;gap:12px;align-items:center">{logo("#0a3d62", 52)}<div><h1>{e(b["supplier"])}</h1><p>{e(s["addr"])} · Tel {s["phone"]} · PAN {s["pan"]} · DDA {s["dda"]}</p></div></div><div style="text-align:right"><b style="font-size:20px">TAX INVOICE</b><p>Original for buyer</p></div></div>
<div class=pb><div><b>Bill to:</b> {e(b["buyer"][0])}<br>{e(b["buyer"][1])}</div><div>Invoice no: <b>{e(b["billNo"])}</b><br>Date: {b["date"]:%d-%b-%Y} &nbsp; Miti: {miti(b["date"])}</div><div>Terms: {r.choice(["30 days", "Cash on delivery", "15 days"])}<br>Dispatched via: {r.choice(["Own vehicle", "Transport", "Courier"])}</div></div>
<table class=l><tr><th style="width:30px">S.N</th><th style="width:62px">HS Code</th><th>Product description</th><th style="width:46px">Pack</th><th style="width:74px">Batch</th><th style="width:62px">Expiry</th><th style="width:62px">Qty</th><th style="width:64px">Rate</th><th style="width:52px">Disc %</th><th style="width:92px">Taxable</th><th style="width:92px">Amount</th></tr>
{rows(b, cell, fmt, ["sn", "hs", "d", "pk", "bt", "ex", "q", "rt", "ds", "tx", "am"])}</table>
<div class=bt><div class=w>In words: {words(b["total"])}<br>Declaration: we declare that this invoice shows the actual price of the goods described.<div style="margin-top:8px;font-size:10px;color:#555">{DISC}</div></div><table><tr><td>Taxable value</td><td class=n>{money(b["total"])}</td></tr><tr><td>VAT (exempt)</td><td class=n>0.00</td></tr><tr><td><b>Invoice total</b></td><td class=n><b>{money(b["total"])}</b></td></tr></table><div style="text-align:center;min-width:170px">{stamp(b["supplier"], "SEAL", "#0a3d62", 90, -5)}<br>{signature("#0a2a5a", b["id"], 110)}</div></div>'''
    return wrap(css, body)

# ---- T7: pre-printed cash/credit memo book, filled in by hand-looking ink ---------------------------------------------------
def t7(b, k, fmt="mm/yyyy"):
    s = contact(b["supplier"], k); r = seed(b["id"]); ink = "#1b2a8a"; g = "#2c6b4a"; n = r.randint(1000, 9999)
    trs = "".join(f'<tr style="transform:rotate({r.uniform(-.5, .5):.2f}deg)"><td class=c>{i}</td><td class=h>{e(l["printed"])}{(" - " + l["pack"]) if l["pack"] else ""}</td><td class="c h">{e(l["batch"] or "")}</td><td class="c h">{ym(l["expiry"], fmt)}</td><td class="n h">{qty(l["qty"])}</td><td class="n h">{money(l["price"])}</td><td class="n h">{money(l["amount"])}</td></tr>' for i, l in enumerate(b["lines"], 1))
    css = f"""#page{{width:794px;padding:26px 34px 28px;background:#f6fbf4;font:13px/1.5 'Liberation Sans',sans-serif;color:{g};border:3px double {g}}} h1{{margin:0;font:700 25px 'Liberation Serif',serif;text-align:center}} .c{{text-align:center}}.n{{text-align:right}}
.h{{font:italic 15px 'DejaVu Serif',serif;color:{ink}}} .m{{display:flex;justify-content:space-between;margin:9px 0}} .line{{border-bottom:1px dotted {g};padding:0 6px;min-width:260px;display:inline-block;font:italic 15px 'DejaVu Serif';color:{ink}}}
table.l{{width:100%;margin-top:8px}} .l th{{border:1.5px solid {g};padding:5px;font-weight:700}} .l td{{border-left:1.5px solid {g};border-right:1.5px solid {g};border-bottom:1px solid #9cc7ae;padding:4px 6px;height:28px}} .l tr:last-child td{{border-bottom:1.5px solid {g}}} .no{{color:#c0392b;font:700 22px 'Liberation Serif'}}"""
    body = f'''<h1>{e(b["supplier"])}</h1><div class=c style="font-size:12px">Medicine Wholesaler &amp; Retailer · {e(s["addr"])} · Ph: {s["phone"]} · PAN: {s["pan"]}</div><div class=m style="align-items:center"><b style="border:1.5px solid {g};padding:2px 12px;letter-spacing:2px">CASH / CREDIT MEMO</b><span>No. <span class=no>{n}</span></span></div>
<div class=m><div>Name: <span class=line>{e(b["buyer"][0])}</span></div><div>Date: <span class=line style="min-width:130px">{b["date"]:%d/%m/%Y}</span></div></div><div class=m><div>Bill No: <span class=line style="min-width:160px">{e(b["billNo"])}</span></div><div>Miti: <span class=line style="min-width:130px">{miti(b["date"])}</span></div></div>
<table class=l><tr><th style="width:34px">S.N.</th><th>Particulars</th><th style="width:84px">Batch</th><th style="width:76px">Exp.</th><th style="width:62px">Qty</th><th style="width:66px">Rate</th><th style="width:92px">Amount</th></tr>{trs}</table>
<div class=m style="align-items:flex-end"><div style="font-size:12px;max-width:430px">Rs. in words: <span class=line style="min-width:0;font-size:13px">{words(b["total"])}</span><br><br>Goods once sold will not be taken back or exchanged.</div><div><b style="font-size:15px">Total Rs. <span class=h style="font-size:18px">{money(b["total"])}</span></b></div></div>
<div class=m style="align-items:flex-end"><div style="font-size:10px;color:#6a8">{DISC}</div><div class=c>{signature(ink, b["id"], 120)}<br>Signature</div></div>'''
    return wrap(css, body, "#f6fbf4")

TEMPLATES = {"t1": t1, "t2": t2, "t3": t3, "t4": t4, "t5": t5, "t6": t6, "t7": t7}
