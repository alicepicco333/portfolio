"""Readable strips of project pages: python strip.py <width> <id> [id...] -> .next/strip_<id>.png"""
import os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
W = int(sys.argv[1])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"))
    for i in sys.argv[2:]:
        g = b.new_page(viewport={"width": W, "height": 900}, reduced_motion="reduce", color_scheme="light"); er = []
        g.on("pageerror", lambda e: er.append(str(e)[:150])); g.goto(f"http://127.0.0.1:3007/portfolio/projects/{i}/"); g.wait_for_timeout(1000)
        g.evaluate("async()=>{document.querySelectorAll('img[loading]').forEach(i=>i.loading='eager');for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,0)}"); g.wait_for_timeout(1200)
        g.screenshot(path=".next/t.png", full_page=True); m = Image.open(".next/t.png").convert("RGB"); print(i, m.size, er, g.evaluate("document.documentElement.scrollWidth"))
        cw = 480; m = m.resize((cw, int(m.height * cw / W))); ch = 1500; n = min(4, -(-m.height // ch)); o = Image.new("RGB", (n * (cw + 8), ch), "red")
        for k in range(n): o.paste(m.crop((0, k * ch, cw, min((k + 1) * ch, m.height))), (k * (cw + 8), 0))
        o.save(f".next/strip_{i}.png"); g.close()
    b.close()
