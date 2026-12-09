import io, os
from PIL import Image
from playwright.sync_api import sync_playwright
# the hosted recordings: our still and play button first, the player only after a press
B = "http://127.0.0.1:3007/portfolio/"
o = Image.new("RGB", (1500, 820), "white")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"))
    er = []
    for k, (path, w, h) in enumerate([("live-coding/", 1440, 900), ("projects/14/", 1440, 900), ("live-coding/", 390, 844)]):
        g = b.new_page(viewport={"width": w, "height": h}, color_scheme="light")
        g.on("pageerror", lambda e: er.append(str(e)[:200]))
        g.goto(B + path); g.wait_for_timeout(1500)
        print(path, w, "iframes before press", g.locator("iframe").count(), "buttons", g.locator(".em-play").all_inner_texts() and g.locator(".em-play").count())
        btn = g.locator(".em-play").first
        btn.scroll_into_view_if_needed(); g.evaluate("scrollBy(0, -80)"); g.wait_for_timeout(1500)
        shot = Image.open(io.BytesIO(g.screenshot())).convert("RGB")
        if k == 0:
            g.keyboard.press("Tab")
            btn.focus(); g.wait_for_timeout(300)
            print("focused label", btn.get_attribute("aria-label"))
            btn.press("Enter"); g.wait_for_timeout(1500)
            print("after press: iframe src", g.locator(".em iframe").first.get_attribute("src"))
        shot.thumbnail((740 if k < 2 else 300, 800)); o.paste(shot, ([0, 750, 0][k], [0, 0, 420][k]) if k < 2 else (0, 0)) if False else o.paste(shot, [(0, 0), (750, 0), (0, 470)][k])
        g.close()
    print("errors", er); b.close()
o.save(".next/embed.png")
