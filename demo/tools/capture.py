"""Capture screenshots of the running dev site (npm run dev on :5173) with headless Chrome via CDP.
Usage: python demo/tools/capture.py   -> writes demo/shots/*.jpg
"""
import base64, json, os, subprocess, sys, time, urllib.request, tempfile, shutil
import websocket

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
BASE = "http://localhost:5173"
OUT = os.path.join(os.path.dirname(__file__), "..", "shots")
os.makedirs(OUT, exist_ok=True)
PORT = 9333

prof = tempfile.mkdtemp(prefix="saaran-cap-")
proc = subprocess.Popen([CHROME, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={prof}",
                         "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
                         "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars", "--no-first-run", "about:blank"],
                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(50):
    try:
        tabs = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json"))
        page = next(t for t in tabs if t["type"] == "page")
        break
    except Exception:
        time.sleep(0.2)
ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=120, suppress_origin=True)
_id = 0
def cdp(method, **params):
    global _id
    _id += 1
    ws.send(json.dumps({"id": _id, "method": method, "params": params}))
    while True:
        m = json.loads(ws.recv())
        if m.get("id") == _id:
            if "error" in m: raise RuntimeError(f"{method}: {m['error']}")
            return m.get("result", {})

def size(w, h, mobile=False):
    cdp("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=2 if mobile else 1, mobile=mobile)

def go(path, wait=4):
    cdp("Page.navigate", url=BASE + path)
    time.sleep(wait)

def js(code, wait=0):
    r = cdp("Runtime.evaluate", expression=f"(async()=>{{{code}}})()", awaitPromise=True, returnByValue=True)
    if r.get("exceptionDetails"): print("JS error:", r["exceptionDetails"].get("exception", {}).get("description", r["exceptionDetails"])[:300])
    time.sleep(wait)
    return r.get("result", {}).get("value")

def shot(name, quality=82):
    r = cdp("Page.captureScreenshot", format="jpeg", quality=quality)
    with open(os.path.join(OUT, name + ".jpg"), "wb") as f:
        f.write(base64.b64decode(r["data"]))
    print("saved", name)

STORE = "const {useStudio,useShop}=await import('/src/store/useStore.ts');"
cdp("Page.enable"); cdp("Runtime.enable")

try:
    size(1440, 900)
    # clean state
    go("/", 1); js("localStorage.clear()")
    go("/", 7); shot("01-home-hero")
    n = js("return [...document.querySelectorAll('main section')].filter(s=>!s.parentElement.closest('main section')).length") or 0
    for i in range(1, n):
        js(f"const e=[...document.querySelectorAll('main section')].filter(s=>!s.parentElement.closest('main section'))[{i}]; window.scrollTo(0, e.getBoundingClientRect().top+scrollY-60);", 2.4)
        shot(f"02-home-{i:02d}")
    go("/collections", 4); shot("03-collections")
    js("window.scrollTo(0, 520)", 1.5); shot("03-collections-grid")
    js("document.querySelector('main button[aria-label^=View]')?.click()", 4.5); shot("04-product-modal")
    go("/studio", 3); shot("05-studio-welcome")
    js(STORE + "useStudio.getState().start('bathroom')", 7); shot("06-studio-bathroom")
    js(STORE + "useStudio.getState().select('back'); useStudio.getState().setView('front')", 3.5); shot("07-studio-front-view")
    js(STORE + "useStudio.getState().start('living')", 6)
    js(STORE + "useStudio.getState().select('floor'); [...document.querySelectorAll('button[aria-pressed]')].find(b=>b.textContent.trim()==='Surface')?.click()", 3); shot("08-studio-surface")
    js("[...document.querySelectorAll('button[aria-pressed]')].find(b=>b.textContent.trim()==='Estimate')?.click()", 2); shot("09-studio-estimate")
    js(STORE + "useShop.getState().clearCompare(); ['kajaria-oceano','johnson-teal-agate','kajaria-onyx-crema'].forEach(id=>useShop.getState().toggleCompare(id)); useStudio.getState().select('back'); [...document.querySelectorAll('button[aria-pressed]')].find(b=>b.textContent.trim()==='Compare')?.click()", 1.5)
    js("[...document.querySelectorAll('button')].find(b=>/Preview on/.test(b.textContent))?.click()", 9); shot("10-studio-compare")
    js(STORE + "useShop.getState().setCustomer({name:'Demo Customer', phone:'', city:'', note:''}); [...document.querySelectorAll('button[aria-pressed]')].find(b=>b.textContent.trim()==='Summary')?.click()", 2); shot("11-studio-summary")
    js(STORE + "useStudio.getState().start('kitchen')", 6); shot("12-studio-kitchen")
    js(STORE + "useStudio.getState().start('bedroom')", 6); shot("13-studio-bedroom")
    go("/studio?mode=photo", 3); shot("14-photo-upload")
    js("[...document.querySelectorAll('button')].find(b=>/sample room/i.test(b.textContent))?.click()", 6); shot("15-photo-editor")
    js("[...document.querySelectorAll('button')].find(b=>/Original vs preview/i.test(b.textContent))?.click()", 2); shot("16-photo-compare")
    # mobile
    size(390, 844, True)
    go("/", 7); shot("20-mobile-home")
    go("/collections", 4); js("window.scrollTo(0, 600)", 1.5); shot("21-mobile-collections")
    go("/studio", 2); js(STORE + "useStudio.getState().start('bathroom')", 7); shot("22-mobile-studio")
finally:
    ws.close(); proc.terminate(); time.sleep(1); shutil.rmtree(prof, ignore_errors=True)
