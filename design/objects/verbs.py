import os, sys
if len(sys.argv) > 1:
    p = "pages/index.js"; s = open(p, encoding="utf-8").read()
    i = s.index('        <section aria-label="How I work"'); j = s.index("</section>", i) + 10
    s = s[:i] + "        <Verbs practice={portfolioData.about.practice} projects={portfolioData.projects} short={short} />" + s[j:]
    s = s.replace('import PhoneMockup', 'import Verbs from "../components/Verbs";\nimport PhoneMockup', 1); open(p, "w", encoding="utf-8").write(s)
    open("styles/objects.css", "a", encoding="utf-8").write('''
/* the five words that act out what they mean (components/Verbs) */
.vbs { padding: 0 var(--pad) 18vh; overflow: hidden; }
.vb { display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 27%); gap: 32px; align-items: center; padding: 3.2vw 0; }
.br-page main .vb h2 { margin: 0; font-size: 13.4vw; line-height: 0.95; letter-spacing: 0; font-weight: 600; }
.vb-line { display: inline-block; white-space: nowrap; position: relative; cursor: default; }
.vb-slot { display: inline-block; margin-right: -0.055em; }
.vb-in { display: inline-block; transform-origin: 50% 82%; }
.vb-side p { margin: 0; font-size: 20px; line-height: 1.4; }
.vb-side ul { list-style: none; margin: 14px 0 0; padding: 0; }
.vb-side a { display: inline-flex; align-items: center; min-height: 32px; font-size: 20px; font-weight: 600; text-decoration: underline; text-underline-offset: 5px; text-decoration-thickness: 2px; }
.vb-side a:hover { color: rgb(var(--olive)); }
@media (max-width: 899px) { .vb { grid-template-columns: 1fr; gap: 14px; padding: 36px 0; } .br-page main .vb h2 { font-size: 22vw; } .vb-side a { min-height: 44px; } }
''')
    sys.exit()
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe")); er = []
    g = b.new_page(viewport={"width": 1440, "height": 900}, color_scheme="light"); g.on("pageerror", lambda e: er.append(str(e)[:200]))
    g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(3000); n = 0
    for w in range(5):
        l = g.locator(".vb-line").nth(w); g.evaluate("i=>document.querySelectorAll('.vb')[i].scrollIntoView({block:'center',behavior:'instant'})", w); g.wait_for_timeout(700)
        r = l.bounding_box(); g.screenshot(path=f".next/v{n}.png"); n += 1
        g.mouse.move(r["x"] + r["width"] * .45, r["y"] + r["height"] / 2); g.wait_for_timeout(250 if w in (1, 2) else 900); g.screenshot(path=f".next/v{n}.png"); n += 1; g.mouse.move(5, 5)
        g.wait_for_timeout(3200); print(l.inner_text().replace("\n", ""), round(r["width"]), g.evaluate("i=>document.querySelectorAll('.vb-side')[i].innerText", w).split("\n")[1:])
    print(er, g.evaluate("document.documentElement.scrollWidth"))
    g = b.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce"); g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(2000); g.locator(".vbs").scroll_into_view_if_needed(); g.locator(".vbs").screenshot(path=".next/vm.png"); print("phone", g.evaluate("document.documentElement.scrollWidth")); b.close()
o = Image.new("RGB", (1800, 1200), "red")
for i in range(10): o.paste(Image.open(f".next/v{i}.png").convert("RGB").crop((0, 250, 1440, 650)).resize((720, 200)), (i % 2 * 725, i // 2 * 205))
m = Image.open(".next/vm.png").convert("RGB"); m.thumbnail((340, 1200)); o.paste(m, (1455, 0)); o.save(".next/verbs.png")
