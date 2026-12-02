import os, time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe"), args=["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    er = []
    def page(w, h, **k):
        g = b.new_page(viewport={"width": w, "height": h}, **k); g.set_default_timeout(90000); g.on("pageerror", lambda e: er.append(str(e)[:300])); g.on("console", lambda m: er.append(m.text[:200]) if m.type == "error" else None); return g
    U = "http://127.0.0.1:3007/portfolio/objects/"
    g = page(1440, 900); g.goto(U, wait_until="load"); g.wait_for_timeout(14000); g.screenshot(path=".next/s1.png")
    f = g.evaluate("new Promise(r=>{let n=0,t=performance.now();const k=()=>{n++;performance.now()-t>3000?r(n/3):requestAnimationFrame(k)};k()})"); print("fps software", round(f, 1), g.evaluate("(()=>{const c=document.createElement('canvas').getContext('webgl2');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)})()"))
    L = lambda n: g.locator(".sc-labels a", has_text=n).bounding_box()
    print("light start", g.locator(".sc-light").inner_text(), g.locator(".sc-light input").input_value())
    g.locator(".sc-light input").fill("0"); g.wait_for_timeout(1800); g.screenshot(path=".next/s1.png")
    for i, (n, dy) in enumerate((("Luki", -90), ("Teigetje", -90))):
        r = L(n); g.mouse.move(r["x"] + r["width"] / 2, r["y"] + dy); g.wait_for_timeout(1500); print("hover", n, g.locator(".sc-labels .is-on").all_inner_texts()); g.screenshot(path=f".next/h{i}.png")
    g.mouse.move(400, 830); g.wait_for_timeout(700)
    r = L("Glove"); x, y = r["x"] + r["width"] / 2, r["y"] - 170
    g.mouse.move(x, y); g.wait_for_timeout(600); g.mouse.down(); g.mouse.move(x + 90, y + 30, steps=8); g.mouse.up(); g.wait_for_timeout(1500); n = L("Glove"); print("drag", round(n["x"] - r["x"]), g.url)
    g.locator(".sc-reset").click(); g.wait_for_timeout(1200)
    r = L("Thesis"); g.mouse.click(r["x"] + r["width"] / 2, r["y"] - 70); g.mouse.move(800, 600); g.wait_for_timeout(2500); print("switch click night", g.locator(".sc-light input").input_value(), g.locator(".sc-stage").get_attribute("data-dark")); g.screenshot(path=".next/s4.png")
    g.locator(".sc-light input").fill("0.5"); g.wait_for_timeout(1500); g.screenshot(path=".next/s5.png"); g.locator(".sc-light input").fill("0")
    r = L("Thesis"); print("after switch", g.url); g.screenshot(path=".next/h2.png")
    for _ in range(6): g.locator(".sc-turn button").nth(1).click()
    g.wait_for_timeout(1800); g.screenshot(path=".next/s6.png"); g.locator(".sc-reset").click(); g.wait_for_timeout(1000)
    g.locator(".sc-labels a", has_text="Meme").focus(); g.keyboard.press("Enter"); g.wait_for_timeout(5000); print("open", g.url); g.close()
    g = page(1440, 900, color_scheme="dark", reduced_motion="reduce"); g.goto(U); g.wait_for_timeout(9000); g.screenshot(path=".next/s3.png"); g.close()
    g = page(390, 844); g.goto(U); g.wait_for_timeout(2500); print("phone flat", g.locator(".ob-thing").count(), g.evaluate("document.documentElement.scrollWidth")); g.close()
    print("errors", er); b.close()
