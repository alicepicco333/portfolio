import os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
# live coding page: the Hydra 0pent0cl0se photo and clips on computer, phone and with motion off
U = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3007/portfolio/live-coding/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"))
    er = []
    for w, h, n, rm in [(1440, 900, "d", "no-preference"), (390, 844, "m", "no-preference"), (1440, 900, "r", "reduce")]:
        g = b.new_page(viewport={"width": w, "height": h}, color_scheme="light", reduced_motion=rm)
        g.on("pageerror", lambda e: er.append(str(e)[:200]))
        g.on("response", lambda r: er.append(f"{r.status} {r.url[:90]}") if r.status >= 400 and "vimeo" not in r.url and "cloudflare" not in r.url else None)
        g.goto(U); g.wait_for_timeout(2000)
        g.locator(".lc figure img").first.scroll_into_view_if_needed(); g.evaluate("scrollBy(0, -120)"); g.wait_for_timeout(2500); g.screenshot(path=f".next/lc-{n}0.png")
        g.locator(".lc-grid").first.scroll_into_view_if_needed(); g.evaluate("scrollBy(0, -60)"); g.wait_for_timeout(4000); g.screenshot(path=f".next/lc-{n}1.png")
        st = g.evaluate("[...document.querySelectorAll('.lc-grid video')].map(v=>[v.paused?'paused':'plays', v.controls?'controls':'', Math.round(v.getBoundingClientRect().width)+'x'+Math.round(v.getBoundingClientRect().height)])")
        im = g.evaluate("(()=>{const i=document.querySelector('.lc figure img');return [i.currentSrc.split('/').pop(), i.naturalWidth, Math.round(i.getBoundingClientRect().width)]})()")
        print(n, "page width", g.evaluate("document.documentElement.scrollWidth"), "photo", im, "clips", st)
        g.close()
    print("errors", er); b.close()
o = Image.new("RGB", (1500, 1000), "white")
o.paste(Image.open(".next/lc-d0.png").convert("RGB").resize((720, 450)), (0, 0))
o.paste(Image.open(".next/lc-d1.png").convert("RGB").resize((720, 450)), (0, 470))
o.paste(Image.open(".next/lc-m0.png").convert("RGB").resize((200, 433)), (740, 0))
o.paste(Image.open(".next/lc-m1.png").convert("RGB").resize((200, 433)), (740, 470))
o.paste(Image.open(".next/lc-r1.png").convert("RGB").resize((540, 338)), (960, 0))
o.save(".next/lc.png")
