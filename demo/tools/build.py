"""Bundle demo/src/index.html into one self-contained, offline file: demo/SAARAN-Website-Demo.html
Images are resized and embedded as base64. Run from the project root:  python demo/tools/build.py
"""
import base64, json, os, re
import cv2

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DEMO = os.path.join(ROOT, "demo")
SHOTS = os.path.join(DEMO, "shots")

# friendly names -> captured files
ALIAS = {
    "02-home-collections": "02-home-01", "02-home-arrivals": "02-home-02", "02-home-rooms": "02-home-03",
    "02-home-studio": "02-home-04", "02-home-why": "02-home-05", "02-home-inspiration": "02-home-06",
    "02-home-about": "02-home-07", "02-home-contact": "02-home-08",
}
DEMO_TILES = ["kajaria-oceano", "kajaria-black-marquino", "johnson-gold-vein-statuario", "kajaria-glacier-white-matt",
              "johnson-persian-timber", "kajaria-onyx-crema", "kajaria-donari-pearl", "johnson-teal-agate",
              "kajaria-kasmira-wood", "johnson-pietra-grey", "kajaria-infinity-sapphire-blue", "kajaria-bianco-copper-vein"]

def data_uri(path, maxw=1280, q=74):
    im = cv2.imread(path)
    if im is None:
        raise FileNotFoundError(path)
    h, w = im.shape[:2]
    if w > maxw:
        im = cv2.resize(im, (maxw, round(h * maxw / w)), interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".jpg", im, [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
    return "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode()

def shot_path(name):
    return os.path.join(SHOTS, ALIAS.get(name, name) + ".jpg")

def load_products():
    s = open(os.path.join(ROOT, "src", "data", "products.ts"), encoding="utf-8").read()
    start = s.index("= [") + 2
    depth = 0
    for i in range(start, len(s)):
        if s[i] == "[": depth += 1
        elif s[i] == "]":
            depth -= 1
            if depth == 0:
                return json.loads(s[start:i + 1])
    raise ValueError("products array not found")

html = open(os.path.join(DEMO, "src", "index.html"), encoding="utf-8").read()

# shots used anywhere (gallery JSON + node previews): embed every captured shot once
shots = {}
names = set(re.findall(r"'(\d\d-[a-z0-9-]+)'", html)) | set(ALIAS)
for n in sorted(names):
    p = shot_path(n)
    if os.path.exists(p):
        shots[n] = data_uri(p, 1280, 72)

prods = {p["id"]: p for p in load_products()}
tiles = []
for pid in DEMO_TILES:
    p = prods[pid]
    g = p["textureGrid"]
    tiles.append({
        "id": pid, "name": p["name"], "brand": p["brand"], "finish": p["finish"],
        "size": f"{min(p['tileW'], p['tileH'])} × {max(p['tileW'], p['tileH'])} cm",
        "tw": p["tileW"], "th": p["tileH"], "bw": g["cols"] * p["tileW"], "bh": g["rows"] * p["tileH"],
        "price": p.get("pricePerBox"), "cov": p["coveragePerBoxM2"],
        "tex": data_uri(os.path.join(ROOT, "public", p["images"]["texture"].lstrip("/")), 512, 80),
        "thumb": data_uri(os.path.join(ROOT, "public", p["images"]["thumb"].lstrip("/")), 200, 78),
    })

def sub(m):
    kind, arg = m.group(1), m.group(2)
    name, _, mw = arg.partition("|")
    mw = int(mw) if mw else 1280
    if kind == "img":
        return data_uri(os.path.normpath(os.path.join(DEMO, "src", name)), mw, 74)
    if kind == "shot":
        return shots.get(name) if mw == 1280 and name in shots else data_uri(shot_path(name), mw, 74)
    if kind == "json":
        return json.dumps({"shots": shots, "tiles": tiles}[name], ensure_ascii=False)
    raise ValueError(kind)

out = re.sub(r"\{\{(img|shot|json):([^}]+)\}\}", sub, html)
dst = os.path.join(DEMO, "SAARAN-Website-Demo.html")
open(dst, "w", encoding="utf-8").write(out)
print(f"wrote {dst}  ({os.path.getsize(dst)/1e6:.1f} MB, {len(shots)} screens, {len(tiles)} tiles)")
