import os
from playwright.sync_api import sync_playwright
# after a deploy: the live homepage and a project page load without errors
B = "https://alicepicco333.github" + ".io/portfolio/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"), args=["--ignore-gpu-blocklist"])
    er = []
    g = b.new_page(viewport={"width": 1440, "height": 900})
    g.on("pageerror", lambda e: er.append(str(e)[:200]))
    g.on("response", lambda r: er.append(f"{r.status} {r.url[:90]}") if r.status >= 400 else None)
    g.goto(B); g.wait_for_timeout(9000)
    print("home: canvas", g.locator("canvas").count(), "labels", g.locator(".sc-labels a").count())
    g.goto(B + "projects/14/"); g.wait_for_timeout(2500)
    print("5PIC3 page: play buttons", g.locator(".em-play").count(), "iframes", g.locator("iframe").count())
    g.goto(B + "live-coding/"); g.wait_for_timeout(2500)
    print("live coding: play buttons", g.locator(".em-play").count(), "clips", g.locator(".lc-grid video").count())
    print("errors", er); b.close()
