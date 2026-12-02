import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"))
    er = []
    def page(w, h, **k):
        g = b.new_page(viewport={"width": w, "height": h}, **k); g.on("pageerror", lambda e: er.append(str(e))); return g
    U = "http://127.0.0.1:3007/portfolio/objects/"
    g = page(1440, 900); g.goto(U, wait_until="load"); g.wait_for_timeout(2500); g.screenshot(path=".next/o1.png")
    print("overlaps", g.evaluate("""()=>{const a=[...document.querySelectorAll('.ob-thing,.ob-say,.ob-switch')].map(e=>[e.className.split('-').pop(),e.getBoundingClientRect()]);const o=[];a.forEach((x,i)=>a.slice(i+1).forEach(y=>{const w=Math.min(x[1].right,y[1].right)-Math.max(x[1].left,y[1].left),h=Math.min(x[1].bottom,y[1].bottom)-Math.max(x[1].top,y[1].top);if(w>4&&h>4)o.push([x[0],y[0],w|0,h|0])}));return o}"""))
    t = g.locator(".ob-k-bronze"); r = t.bounding_box(); cx, cy = r["x"] + r["width"] / 2, r["y"] + r["height"] / 2
    g.mouse.move(cx, cy); g.mouse.down(); g.mouse.move(cx - 300, cy + 200, steps=8); g.mouse.up(); g.wait_for_timeout(500)
    n = t.bounding_box(); print("drag moved", round(n["x"] - r["x"]), round(n["y"] - r["y"]), "still on", g.url)
    print("phone now", g.evaluate("document.querySelector('.phone-screen video[data-pos=now]').currentSrc.split('/').pop()")); g.wait_for_timeout(5000)
    print("phone later", g.evaluate("document.querySelector('.phone-screen video[data-pos=now]').currentSrc.split('/').pop()"))
    g.locator(".ob-reset").click(); g.locator(".ob-switch button").nth(1).click(); g.wait_for_timeout(500); g.screenshot(path=".next/o2.png")
    g.locator("tbody tr", has_text="Unobravo").hover(); g.wait_for_timeout(1500); g.screenshot(path=".next/o3.png")
    g.locator(".ob-switch button").first.click(); g.locator(".ob-k-tag").click(); g.wait_for_timeout(1500); print("click opens", g.url)
    g = page(390, 844); g.goto(U); g.wait_for_timeout(1500); print("phone width", g.evaluate("document.documentElement.scrollWidth")); g.screenshot(path=".next/o4.png", full_page=True)
    g = page(1440, 900, color_scheme="dark", reduced_motion="reduce"); g.goto(U); g.wait_for_timeout(1500); g.screenshot(path=".next/o5.png")
    g = page(1920, 1000); g.goto(U); g.wait_for_timeout(1500); g.screenshot(path=".next/o6.png")
    print("errors", er); b.close()
