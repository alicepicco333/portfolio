import os, gzip, glob
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"), args=["--ignore-gpu-blocklist"])
    for red in ("reduce", "no-preference"):
        g = b.new_page(viewport={"width": 1440, "height": 900}, reduced_motion=red, color_scheme="light"); g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(5000)
        for n in ("1", "0", "1"):
            g.locator(".sc-light input").fill(n); g.wait_for_timeout(2500)
            print(red, "night", n, g.evaluate("[document.querySelector('.ob-page').dataset.dark,...['.br-head','.br-mark','.br-mark span','.br-head nav a'].map(q=>getComputedStyle(document.querySelector(q)).color)]"), g.screenshot(path=f".next/head_{red}_{n}.png", clip={"x": 0, "y": 0, "width": 700, "height": 72}) and "")
    b.close()
z = lambda f: len(gzip.compress(open(f, "rb").read())) // 1024
print("gzipped script KB", sum(z(f) for f in glob.glob("out/_next/static/chunks/fb7d5399*.js") + glob.glob("out/_next/static/chunks/421*.js") + glob.glob("out/_next/static/chunks/framework*.js") + glob.glob("out/_next/static/chunks/main-*.js")))
