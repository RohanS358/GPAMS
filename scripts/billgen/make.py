"""Make the 18 sample bills in public/samples as different real-world layouts, some clean PDFs, some scans, some phone photos.
The true values (lines, prices, batches, expiry, expected flags) come unchanged from scripts/fixtures/sample-bills/bills.json.
Run from the repo root:  python3 scripts/billgen/make.py   (needs Chrome at /usr/bin/google-chrome and playwright-core from the simblip app)"""
import datetime as dt, json, os, shutil, subprocess, sys, tempfile, random
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw, ImageChops
sys.path.insert(0, os.path.dirname(__file__))
from templates import TEMPLATES

ROOT = os.getcwd(); OUT = f"{ROOT}/public/samples"; SRC = f"{ROOT}/scripts/fixtures/sample-bills/bills.json"
# id: (template, month format, how it was captured)
PLAN = {"S01": ("t1", "mm/yyyy", "photo"), "S02": ("t2", "yyyy-mm", "clean"), "S03": ("t3", "mm/yy", "clean"), "S04": ("t4", "mm-yyyy", "scan"), "S05": ("t5", "mm/yyyy", "clean"), "S06": ("t6", "mon-yy", "clean"),
        "S07": ("t7", "mm/yyyy", "photo"), "S08": ("t3", "mm/yy", "photo"), "S09": ("t2", "mon yyyy", "scan"), "S10": ("t1", "mon-yy", "clean"), "S11": ("t5", "mm/yyyy", "scan"), "S12": ("t6", "mm/yyyy", "photo"),
        "S13": ("t4", "mm-yyyy", "photo"), "S14": ("t7", "mm/yyyy", "clean"), "S15": ("t2", "yyyy-mm", "photo"), "S16": ("t1", "mm/yyyy", "scan"), "S17": ("t3", "mm/yy", "scan"), "S18": ("t5", "mm/yyyy", "photo")}

def coeffs(src, dst):
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()

def noise(img, sigma, r):
    a = np.asarray(img).astype(np.float32); a += r.normal(0, sigma, a.shape[:2])[..., None]; return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))

def light(img, strength, r, angle=None):
    w, h = img.size; yy, xx = np.mgrid[0:h, 0:w]; a = r.uniform(0, 6.28) if angle is None else angle
    g = (np.cos(a) * (xx / w - .5) + np.sin(a) * (yy / h - .5)); g = 1 + strength * g
    return Image.fromarray(np.clip(np.asarray(img).astype(np.float32) * g[..., None], 0, 255).astype("uint8"))

def vignette(img, k=0.35):
    w, h = img.size; yy, xx = np.mgrid[0:h, 0:w]; d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    return Image.fromarray(np.clip(np.asarray(img).astype(np.float32) * (1 - k * np.clip(d - .55, 0, 1))[..., None], 0, 255).astype("uint8"))

def folds(img, r, n=2, depth=0.07):
    w, h = img.size; a = np.asarray(img).astype(np.float32); yy, xx = np.mgrid[0:h, 0:w]
    for _ in range(n):
        ang = r.uniform(0, 3.14); p = (xx * np.cos(ang) + yy * np.sin(ang)); c = r.uniform(p.min() * .2 + p.max() * .2, p.max() * .8); d = (p - c)
        a *= (1 - depth * np.exp(-(d / 5) ** 2) + depth * .6 * np.exp(-((d - 9) / 12) ** 2))[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))

def scan(img, seedkey):
    r = np.random.default_rng(abs(hash(seedkey)) % 2**32); rr = random.Random(seedkey)
    pad = 36; page = Image.new("RGB", (img.width + 2 * pad, img.height + 2 * pad), (236, 236, 232)); page.paste(img, (pad, pad))
    page = page.rotate(rr.uniform(-1.3, 1.3), resample=Image.BICUBIC, expand=True, fillcolor=(236, 236, 232))
    page = ImageEnhance.Contrast(page).enhance(0.93); page = Image.blend(page, Image.new("RGB", page.size, (250, 246, 232)), 0.12)
    page = light(page, 0.14, r, 0.4); page = noise(page.filter(ImageFilter.GaussianBlur(0.7)), 4.5, r); return page

def photo(img, seedkey):
    r = np.random.default_rng(abs(hash(seedkey)) % 2**32); rr = random.Random(seedkey)
    img = ImageEnhance.Brightness(img).enhance(0.97); W, H = img.size; cw, ch = int(W * 1.45), int(H * 1.18)
    # table
    base = rr.choice([(112, 86, 64), (88, 92, 98), (150, 130, 104), (70, 74, 70)]); tab = Image.new("RGB", (cw, ch), base)
    ta = np.asarray(tab).astype(np.float32); yy = np.arange(ch)[:, None]; ta *= (1 + 0.05 * np.sin(yy / rr.uniform(6, 14)) + r.normal(0, .03, (ch, cw)))[..., None]; tab = Image.fromarray(np.clip(ta, 0, 255).astype("uint8"))
    j = lambda m: rr.uniform(-m, m)
    cx, cy = cw / 2, ch / 2; tl = (cx - W / 2 + j(W * .03), cy - H / 2 + j(H * .02)); tr = (cx + W / 2 + j(W * .035), cy - H / 2 + j(H * .03)); br = (cx + W / 2 + j(W * .03), cy + H / 2 + j(H * .02)); bl = (cx - W / 2 + j(W * .035), cy + H / 2 + j(H * .03))
    dst = [tl, tr, br, bl]; src = [(0, 0), (W, 0), (W, H), (0, H)]
    warped = img.convert("RGBA").transform((cw, ch), Image.PERSPECTIVE, coeffs(src, dst), Image.BICUBIC)
    mask = warped.split()[3]
    shadow = Image.new("L", (cw, ch), 0); shadow.paste(mask.point(lambda v: 150 if v > 128 else 0), (int(W * .012), int(H * .014))); shadow = shadow.filter(ImageFilter.GaussianBlur(W * .018))
    tab.paste(Image.new("RGB", (cw, ch), (0, 0, 0)), (0, 0), shadow)
    page = warped.convert("RGB"); page = folds(page, r, n=rr.choice([1, 2]), depth=0.06)
    tab.paste(page, (0, 0), mask)
    out = tab.rotate(rr.uniform(-3.5, 3.5), resample=Image.BICUBIC, expand=False, fillcolor=base)
    out = out.crop((int(cw * .06), int(ch * .05), int(cw * .94), int(ch * .95)))
    out = light(out, 0.28, r); out = vignette(out, 0.4); out = out.filter(ImageFilter.GaussianBlur(0.9)); out = noise(out, 5.5, r)
    out = ImageEnhance.Color(out).enhance(0.92); return out

def fit(img, longest):
    s = min(1, longest / max(img.size)); return img.resize((int(img.width * s), int(img.height * s)), Image.LANCZOS) if s < 1 else img

def main():
    bills = json.load(open(SRC))["bills"]; tmp = tempfile.mkdtemp(); meta = []
    for k, b in enumerate(bills):
        i = b["id"]; tpl, fmt, how = PLAN[i]
        ctx = dict(id=i, billNo=b["billNo"], date=dt.date.fromisoformat(b["date"]), buyer=(b["buyer"], dict(zip(["Sample District Hospital A", "Sample Provincial Hospital B", "Sample Municipality Health Section C"], ["नमुना जिल्ला अस्पताल क", "नमुना प्रादेशिक अस्पताल ख", "नमुना नगरपालिका स्वास्थ्य शाखा ग"])).get(b["buyer"], "")),
                   supplier=b["supplier"], total=b["total"], lines=[dict(printed=l["printed"], pack=l["pack"], qty=l["qty"], price=l["price"], amount=l["amount"], batch=l["batch"], mfg=l["mfg"], expiry=l["expiry"]) for l in b["lines"]])
        open(f"{tmp}/{i}.html", "w").write(TEMPLATES[tpl](ctx, k, fmt))
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "render.mjs"), tmp], check=True)
    for b in bills:
        i = b["id"]; tpl, fmt, how = PLAN[i]; img = Image.open(f"{tmp}/{i}.png").convert("RGB")
        for old in (f"{OUT}/{i}.png", f"{OUT}/{i}.jpg", f"{OUT}/{i}.pdf"):
            if os.path.exists(old): os.remove(old)
        if how == "clean":
            out = fit(img, 1700); out.save(f"{OUT}/{i}.png", optimize=True); ext = "png"; shutil.copy(f"{tmp}/{i}.clean.pdf", f"{OUT}/{i}.pdf")
        else:
            out = fit(scan(img, i) if how == "scan" else photo(img, i), 1500); out.save(f"{OUT}/{i}.jpg", quality=80, optimize=True); ext = "jpg"
            out.save(f"{OUT}/{i}.pdf", "PDF", resolution=130)
        th = out.copy(); th.thumbnail((200, 280)); th.save(f"{OUT}/thumb/{i}.webp", quality=78)
        flags = sorted({f for l in b["lines"] for f in l.get("expectedFlags", [])})
        meta.append(dict(id=i, lines=len(b["lines"]), flags=flags, ext=ext, kind=f"{tpl}/{how}"))
        print(i, tpl, how, ext, round(os.path.getsize(f"{OUT}/{i}.{ext}") / 1024), "KB png/jpg,", round(os.path.getsize(f"{OUT}/{i}.pdf") / 1024), "KB pdf")
    json.dump(meta, open(f"{tmp}/meta.json", "w")); shutil.copy(f"{tmp}/meta.json", f"{OUT}/meta.json"); return meta

if __name__ == "__main__": main()
