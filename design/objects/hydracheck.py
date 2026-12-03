import os
from PIL import Image
from playwright.sync_api import sync_playwright
o = Image.new("RGB", (1600, 1500), "white")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"), args=["--ignore-gpu-blocklist"])
    g = b.new_page(viewport={"width": 1440, "height": 900}, color_scheme="light", device_scale_factor=2); er = []
    g.on("pageerror", lambda e: er.append(str(e)[:200])); g.on("console", lambda m: er.append(m.text[:200]) if m.type in ("error", "warning") else None)
    g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(6000); g.locator(".sc-light input").fill("0")
    for i in range(6):
        g.wait_for_timeout(9000); g.screenshot(path=".next/h.png"); m = Image.open(".next/h.png").convert("RGB")
        o.paste(m.crop((1860, 580, 2420, 1100)).resize((530, 492)), (i % 3 * 533, i // 3 * 500))
    o.paste(m.resize((800, 500)), (0, 1000)); print(list(dict.fromkeys(er))[:6]); b.close()
o.save(".next/hydra.png")
