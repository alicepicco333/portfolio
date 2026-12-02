import os
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe"), args=["--ignore-gpu-blocklist"]); er = []
    def page(w, h):
        g = b.new_page(viewport={"width": w, "height": h}, color_scheme="light"); g.on("pageerror", lambda e: er.append(str(e)[:200])); g.goto("http://127.0.0.1:3007/portfolio/objects/"); g.wait_for_timeout(4500); return g
    g = page(1440, 900); g.locator(".sc-light input").fill("0"); g.wait_for_timeout(1500); g.screenshot(path=".next/b0.png")
    g.locator(".sc-light input").fill("1"); g.mouse.move(620, 520); g.wait_for_timeout(2000); g.screenshot(path=".next/b1.png"); print("hover", g.locator(".sc-labels .is-on").all_inner_texts())
    r = g.locator(".sc-labels a", has_text="Collective").bounding_box(); g.mouse.click(r["x"] + r["width"] / 2, r["y"] - 45); g.wait_for_timeout(800); print("switch", g.locator(".sc-light input").input_value())
    g.locator("#about").scroll_into_view_if_needed(); g.evaluate("document.getElementById('about').scrollIntoView()"); g.wait_for_timeout(1500); g.wait_for_timeout(900); g.screenshot(path=".next/b2.png")
    g.evaluate("document.querySelector('.br-how').scrollIntoView()"); g.wait_for_timeout(1500); g.wait_for_timeout(600); g.screenshot(path=".next/b3.png")
    g.evaluate("scrollTo(0,1e6)"); g.wait_for_timeout(1800); g.wait_for_timeout(600); g.screenshot(path=".next/b4.png"); print("small text", g.evaluate("[...new Set([...document.querySelectorAll('.ob-page *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&!e.closest('.sr-only')&&parseFloat(getComputedStyle(e).fontSize)<18).map(e=>e.textContent.slice(0,30)+' '+getComputedStyle(e).fontSize))]")); print("width", g.evaluate("document.documentElement.scrollWidth"))
    g.evaluate("scrollTo(0,0)"); g.locator(".br-head nav button").click(); g.wait_for_timeout(900); g.screenshot(path=".next/b5.png"); g.close()
    g = page(390, 844); print("phone", g.evaluate("document.documentElement.scrollWidth")); g.screenshot(path=".next/m.png", full_page=True); print("err", er); b.close()
o = Image.new("RGB", (1840, 1500), "white")
for i in range(6): o.paste(Image.open(f".next/b{i}.png").convert("RGB").resize((720, 450)), (i % 2 * 730, i // 2 * 460))
m = Image.open(".next/m.png").convert("RGB"); print(m.size); m = m.resize((170, int(m.height * 170 / 390)))
for i in range(2): o.paste(m.crop((0, i * 1480, 170, (i + 1) * 1480)), (1470 + i * 180, 0))
o.save(".next/look.png")
