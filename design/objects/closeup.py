import io, os
from PIL import Image
from playwright.sync_api import sync_playwright
# sharp close-ups of single things (?only=<id>): clip boxes in css px of a 1440x900 page (from flats.py boxes x 0.6)
SHOTS = [("22", "0", (300, 280, 450, 450)), ("22", "1", (300, 280, 450, 450)), ("11", "0", (10, 500, 270, 680))]
o = Image.new("RGB", (1500, 520), "white")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"), args=["--ignore-gpu-blocklist"])
    er = []
    g = b.new_page(viewport={"width": 1440, "height": 900}, color_scheme="light", device_scale_factor=4, reduced_motion="reduce")
    g.on("pageerror", lambda e: er.append(str(e)[:200]))
    for k, (i, night, (x0, y0, x1, y1)) in enumerate(SHOTS):
        g.goto(f"http://127.0.0.1:3007/portfolio/?only={i}"); g.wait_for_timeout(5000)
        g.locator(".sc-light input").fill(night); g.wait_for_timeout(2500)
        m = Image.open(io.BytesIO(g.screenshot(clip={"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0}))).convert("RGB")
        m.thumbnail((490, 510)); o.paste(m, (k * 500, 0))
    print("errors", er); b.close()
o.save(".next/closeup.png")
