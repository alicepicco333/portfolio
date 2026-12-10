import os
from PIL import Image
from playwright.sync_api import sync_playwright
U = "https://www.figma.com/proto/JjhKF7g7GcAVJS4gy7W13a/DSP-prototype?node-id=1-2&p=f&scaling=scale-down&content-scaling=fixed&page-id=0%3A1&starting-point-node-id=1%3A2&hide-ui=1"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"), args=["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport={"width": 1000, "height": 1000}, device_scale_factor=1.5)
    g.goto(U, wait_until="domcontentloaded"); g.wait_for_timeout(20000)
    print(g.title(), g.evaluate("document.body.innerText.slice(0,400)"))
    for i in range(12):
        g.screenshot(path=f".next/fp{i:02d}.png"); g.keyboard.press("ArrowRight"); g.wait_for_timeout(2200)
    b.close()
o = Image.new("RGB", (1800, 900))
for i in range(12): o.paste(Image.open(f".next/fp{i:02d}.png").convert("RGB").resize((300, 300)), (i % 6 * 300, i // 6 * 300))
o.save(".next/fp.png")
