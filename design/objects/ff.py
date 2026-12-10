import os, glob
from PIL import Image
from playwright.sync_api import sync_playwright
exe = [None] + glob.glob(os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\firefox-*\firefox\firefox.exe"))
with sync_playwright() as p:
    for e in exe:
        try: b = p.firefox.launch(**({"executable_path": e} if e else {})); break
        except Exception as x: print("no", e, type(x).__name__); b = None
    if b:
        for red in ("no-preference", "reduce"):
            g = b.new_page(viewport={"width": 1440, "height": 900}, reduced_motion=red); er = []; g.on("pageerror", lambda e: er.append(str(e)[:200]))
            g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(9000); g.screenshot(path=f".next/ff_{red}.png")
            print("firefox", red, "3d", g.locator(".sc-stage canvas").count(), "flat", g.locator(".ob-thing").count(), er)
            for u in ("projects/18/", "contact/", "resume/"): g.goto("http://127.0.0.1:3007/portfolio/" + u); g.wait_for_timeout(1500); print(u, er, g.evaluate("document.documentElement.scrollWidth"))
        b.close()
    c = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"))
    g = c.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce", color_scheme="light"); g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(5000); g.screenshot(path=".next/o0.png"); a = g.screenshot(); g.wait_for_timeout(1500); print("still with motion off", a == g.screenshot())
    for i, u in enumerate(("projects/12/", "contact/", "resume/", "projects/22/")): g.goto("http://127.0.0.1:3007/portfolio/" + u); g.wait_for_timeout(1500); g.screenshot(path=f".next/o{i + 1}.png")
    c.close()
F = [".next/o0.png", ".next/ff_no-preference.png"] + [f".next/o{i}.png" for i in range(1, 5)]
o = Image.new("RGB", (1500, 1410))
for i, f in enumerate(F):
    if os.path.exists(f): o.paste(Image.open(f).convert("RGB").resize((745, 465)), (i % 2 * 750, i // 2 * 470))
o.save(".next/fin.png")
