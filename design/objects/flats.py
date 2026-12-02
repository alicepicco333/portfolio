import os, io
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe"), args=["--ignore-gpu-blocklist"])
    g = b.new_page(viewport={"width": 2400, "height": 1500}, reduced_motion="reduce", color_scheme="light")
    for i, n in {"18": "car", "0": "bronze", "11": "tag", "17": "rijks", "14": "screen", "22": "switch", "12": "memes"}.items():
        g.goto(f"http://127.0.0.1:3007/portfolio/?only={i}"); g.wait_for_timeout(6000)
        g.locator(".sc-light input").fill("0"); g.add_style_tag(content="html,body,.br-page,.ob-page,.sc-stage{background:transparent!important}.br-head,.sc-say,.sc-light,.sc-turn,.sc-labels{visibility:hidden!important}"); g.wait_for_timeout(1500)
        m = Image.open(io.BytesIO(g.screenshot(omit_background=True, clip={"x": 0, "y": 64, "width": 2400, "height": 1436}))).convert("RGBA")
        box = m.getchannel("A").point(lambda v: 255 if v > 30 else 0).getbbox(); print(n, box)
        m.crop(box).save(f"public/images/objects/flat-{n}.webp", quality=90)
    b.close()
