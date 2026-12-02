import os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
B = "http://127.0.0.1:3007/portfolio/"
P = ["projects/18/", "projects/20/", "projects/12/", "projects/22/", "projects/3/", "contact/", "resume/", "accessibility/"]
SMALL = """[...new Set([...document.querySelectorAll('body *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&!e.closest('.sr-only,script,style,svg,iframe')&&e.getClientRects().length&&parseFloat(getComputedStyle(e).fontSize)<18).map(e=>e.tagName+' '+e.textContent.trim().slice(0,24)+' '+getComputedStyle(e).fontSize))].slice(0,6)"""
def run(p, kind, w, h, tag, scheme="light"):
    b = getattr(p, kind).launch(**({"executable_path": os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe")} if kind == "chromium" else {}))
    c = b.new_context(viewport={"width": w, "height": h}, color_scheme=scheme, reduced_motion="reduce"); ims = []
    for u in P:
        g = c.new_page(); er = []; g.on("pageerror", lambda e: er.append(str(e)[:120])); g.goto(B + u); g.wait_for_timeout(1200)
        g.screenshot(path=".next/pp.png", full_page=True); m = Image.open(".next/pp.png").convert("RGB"); ims.append(m.copy())
        print(tag, u, "w", g.evaluate("document.documentElement.scrollWidth"), "h", m.height, "small", g.evaluate(SMALL), "h1", g.evaluate("document.querySelectorAll('h1').length"), er); g.close()
    b.close(); W = 225; H = int(W * 4.2); o = Image.new("RGB", (len(ims) * (W + 5), H), "red")
    for i, m in enumerate(ims):
        m = m.resize((W, int(m.height * W / m.width))); o.paste(m.crop((0, 0, W, min(H, m.height))), (i * (W + 5), 0))
    o.save(f".next/pages_{tag}.png")
with sync_playwright() as p:
    run(p, "chromium", 1440, 900, "desk")
    if len(sys.argv) > 1: run(p, "chromium", 390, 844, "phone"); run(p, "chromium", 1440, 900, "dark", "dark")
