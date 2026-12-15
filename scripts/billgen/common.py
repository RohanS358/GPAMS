"""Shared bits for the sample-bill templates: dates, money in words, small SVGs. Everything printed is invented."""
import datetime as dt, hashlib, html, random

BS_MONTHS = ["Baisakh", "Jestha", "Ashadh", "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"]
e = html.escape

def money(x): 
    s = f"{x:,.2f}"; whole, frac = s.split("."); w = whole.replace(",", "")
    if len(w) > 3:  # Indian grouping: 12,34,567
        head, tail = w[:-3], w[-3:]; parts = []
        while len(head) > 2: parts.insert(0, head[-2:]); head = head[:-2]
        if head: parts.insert(0, head)
        w = ",".join(parts + [tail])
    return f"{w}.{frac}"

def qty(n): return f"{int(n):,}"

def bs(d: dt.date):
    """Approximate Bikram Sambat date (year, month index, day). Good enough for a printed miti on a synthetic bill."""
    y = d.year + (57 if (d.month, d.day) >= (4, 14) else 56)
    m = (d.month + 8) % 12 if d.day >= 14 else (d.month + 7) % 12
    day = d.day - 13 if d.day >= 14 else d.day + 17
    return y, m, min(max(day, 1), 31)

def miti(d): y, m, day = bs(d); return f"{y}/{m + 1:02d}/{day:02d}"
def miti_long(d): y, m, day = bs(d); return f"{day} {BS_MONTHS[m]} {y}"

def ym(s, fmt):
    """'2026-11' -> printed month/year in the style a template uses. None -> blank."""
    if not s: return ""
    y, m = s.split("-"); mm = int(m)
    return {"mm/yyyy": f"{mm:02d}/{y}", "yyyy-mm": f"{y}-{mm:02d}", "mm/yy": f"{mm:02d}/{y[2:]}", "mm-yyyy": f"{mm:02d}-{y}",
            "mon-yy": f"{dt.date(2000, mm, 1):%b}-{y[2:]}".upper(), "mon yyyy": f"{dt.date(2000, mm, 1):%b} {y}"}[fmt]

_ONES = "Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen".split()
_TENS = "_ _ Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split()
def _below100(n): return _ONES[n] if n < 20 else _TENS[n // 10] + (" " + _ONES[n % 10] if n % 10 else "")
def _below1000(n): return (_ONES[n // 100] + " Hundred" + (" " + _below100(n % 100) if n % 100 else "")) if n >= 100 else _below100(n)
def words(amount):
    r = int(round(amount)); out = []
    for div, name in ((10**7, "Crore"), (10**5, "Lakh"), (1000, "Thousand")):
        if r >= div: out.append(_below100(r // div) + " " + name); r %= div
    if r or not out: out.append(_below1000(r))
    p = round((amount - int(amount)) * 100)
    return "Rupees " + " ".join(out) + (f" and {_below100(p)} Paisa" if p else "") + " Only"

def seed(*a): return random.Random(int(hashlib.sha1("|".join(map(str, a)).encode()).hexdigest()[:8], 16))

ADDR = ["Putalisadak, Kathmandu", "Bagbazar, Kathmandu", "New Road, Kathmandu", "Teku, Kathmandu", "Lalitpur-3, Pulchowk", "Bharatpur-10, Chitwan", "Butwal-8, Rupandehi", "Biratnagar-4, Morang"]
def contact(name, i):
    r = seed(name, i)
    return dict(addr=ADDR[i % len(ADDR)], phone=f"01-555{r.randint(1000, 9999)}", pan=f"000{r.randint(100000, 999999)}", dda=f"{r.randint(100, 999)}/08{r.randint(0, 2)}", mob=f"98555{r.randint(10000, 99999)}")

def logo(color="#1b4d3e", size=44):
    return f'<svg width="{size}" height="{size}" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="none" stroke="{color}" stroke-width="2.5"/><path d="M14 30c2 6 18 6 20 0z" fill="{color}"/><path d="M26 12l6 12-4 2-6-12z" fill="{color}"/><circle cx="33" cy="15" r="3" fill="{color}"/></svg>'

def barcode(n=48, h=40, color="#111", seedkey="x"):
    r = seed("bar", seedkey); x = 0; bars = []
    for _ in range(n):
        w = r.choice([1, 1, 2, 3]); 
        if r.random() < 0.6: bars.append(f'<rect x="{x}" y="0" width="{w}" height="{h}" fill="{color}"/>')
        x += w + r.choice([1, 2])
    return f'<svg width="{x}" height="{h}" viewBox="0 0 {x} {h}">{"".join(bars)}</svg>'

def qrlike(n=21, cell=4, color="#111", seedkey="x"):
    r = seed("qr", seedkey); cells = []
    def finder(ox, oy): return [(ox + i, oy + j) for i in range(7) for j in range(7) if i in (0, 6) or j in (0, 6) or (2 <= i <= 4 and 2 <= j <= 4)]
    on = set(finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7))
    for i in range(n):
        for j in range(n):
            if not ((i < 8 and j < 8) or (i >= n - 8 and j < 8) or (i < 8 and j >= n - 8)) and r.random() < 0.48: on.add((i, j))
    return f'<svg width="{n * cell}" height="{n * cell}">' + "".join(f'<rect x="{i * cell}" y="{j * cell}" width="{cell}" height="{cell}" fill="{color}"/>' for i, j in on) + "</svg>"

def stamp(text, sub="", color="#2a3f9d", w=150, rot=-8):
    return f'''<svg width="{w}" height="{w}" viewBox="0 0 150 150" style="transform:rotate({rot}deg);opacity:.82"><defs><path id="c{abs(hash(text)) % 999}" d="M75,75 m-56,0 a56,56 0 1,1 112,0 a56,56 0 1,1 -112,0"/></defs>
<circle cx="75" cy="75" r="70" fill="none" stroke="{color}" stroke-width="3"/><circle cx="75" cy="75" r="62" fill="none" stroke="{color}" stroke-width="1.2"/>
<text font-family="Liberation Sans,sans-serif" font-size="12" font-weight="700" fill="{color}" letter-spacing="1.5"><textPath href="#c{abs(hash(text)) % 999}" startOffset="0">{e(text.upper())[:34]}</textPath></text>
<text x="75" y="80" text-anchor="middle" font-family="Liberation Sans,sans-serif" font-size="13" font-weight="700" fill="{color}">{e(sub)}</text></svg>'''

def signature(color="#1a2a7a", seedkey="s", w=120):
    r = seed("sig", seedkey); pts = [(5, 30)]; x = 5
    while x < w - 10: x += r.randint(6, 14); pts.append((x, r.randint(8, 38)))
    d = "M" + " L".join(f"{a},{b}" for a, b in pts)
    return f'<svg width="{w}" height="46" viewBox="0 0 {w} 46"><path d="{d}" fill="none" stroke="{color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M8,40 C40,34 80,44 {w-8},36" fill="none" stroke="{color}" stroke-width="1.2"/></svg>'
