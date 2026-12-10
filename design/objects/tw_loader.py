"""Look at the Teigetje & Woelrat site's loader: frames, and any svg/logo in it."""
import os, sys, json
from playwright.sync_api import sync_playwright
url = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"))
    g = b.new_page(viewport={"width": 900, "height": 600}); seen = []
    g.on("response", lambda r: seen.append(r.url) if r.request.resource_type in ("image", "media", "font") or ".svg" in r.url or "lottie" in r.url else None)
    g.goto(url, wait_until="commit")
    for i in range(12):
        try: g.screenshot(path=f".next/tw{i:02d}.png")
        except Exception as e: print(e)
        if i in (2, 5): print(i, g.evaluate("[...document.querySelectorAll('[class*=load i],[class*=splash i],[class*=intro i],[id*=load i]')].map(e=>e.outerHTML.slice(0,1500)).slice(0,3)"))
        g.wait_for_timeout(250)
    print("\n".join(seen[:40])); b.close()
from PIL import Image
o = Image.new("RGB", (1800, 900))
for i in range(12): o.paste(Image.open(f".next/tw{i:02d}.png").convert("RGB").resize((450, 300)), (i % 4 * 450, i // 4 * 300))
o.save(".next/tw.png")
