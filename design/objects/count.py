import os, sys
if len(sys.argv) > 1:
    p = "components/Verbs/index.js"; s = open(p, encoding="utf-8").read()
    def cut(a, b, new):
        global s
        i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]
    def rep(a, b):
        global s
        assert a in s, a; s = s.replace(a, b)
    cut("      counting: (n, i, t) => {", "      shaping:", '''      counting: (n, i, t) => {
        // the letters are counted: each lights up in turn and the number beside the word goes up with it
        const c = (t - 0.2) * 5;
        const w = Math.exp(-(((c - i - 0.5) / 0.75) ** 2));
        n.style.color = w > 0.01 ? `color-mix(in srgb, rgb(var(--olive)) ${Math.round(w * 100)}%, currentColor)` : "";
        n.style.transform = `translateY(${-w * 0.05}em)`;
        if (i === 0 && tally.current) {
          const k = Math.max(0, Math.min(word.length, Math.ceil(c)));
          const v = k ? String(k) : "";
          if (tally.current.textContent !== v) tally.current.textContent = v;
        }
      },
''')
    cut("      // digits are wider", "      boxes =", "")
    rep("const slots = [...line.current.children];", 'const slots = [...line.current.querySelectorAll(".vb-slot")];')
    rep("  const line = useRef(null);", "  const line = useRef(null);\n  const tally = useRef(null);")
    rep('          ))}\n        </span>\n      </h2>', '          ))}\n          {word === "counting" && <span className="vb-count" ref={tally} />}\n        </span>\n      </h2>')
    rep("    const reset = () =>\n      ins.forEach", '    const reset = () => {\n      if (tally.current) tally.current.textContent = "";\n      ins.forEach')
    rep("        n.firstChild.nodeValue = word[i];\n      });", "        n.firstChild.nodeValue = word[i];\n      });\n    };")
    s = s.replace('word === "counting" ? 1.8 : 4.5', 'word === "counting" ? 2.4 : 4.5'); open(p, "w", encoding="utf-8").write(s)
    open("styles/objects.css", "a", encoding="utf-8").write("\n.vb-count { position: absolute; left: calc(100% + 0.12em); top: 0.06em; font-size: 0.3em; line-height: 1; letter-spacing: -0.03em; color: rgb(var(--olive)); font-variant-numeric: tabular-nums; }\n.vb-in { color: inherit; }\n"); sys.exit()
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe")); er = []
    g = b.new_page(viewport={"width": 1440, "height": 900}, color_scheme="light"); g.on("pageerror", lambda e: er.append(str(e)[:200])); g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(2500)
    g.evaluate("document.querySelectorAll('.vb')[2].scrollIntoView({block:'center',behavior:'instant'})"); g.wait_for_timeout(4000); r = g.locator(".vb-line").nth(2).bounding_box(); g.mouse.move(r["x"] + 200, r["y"] + 90)
    for i in range(6): g.wait_for_timeout(300); g.screenshot(path=f".next/c{i}.png", clip={"x": 0, "y": r["y"] - 30, "width": 1000, "height": 260})
    g = b.new_page(viewport={"width": 390, "height": 844}, color_scheme="light"); g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(1500); g.evaluate("document.querySelectorAll('.vb')[2].scrollIntoView({block:'center',behavior:'instant'})"); g.wait_for_timeout(3000); g.screenshot(path=".next/c6.png"); m = g.locator(".vb-count").bounding_box(); print("phone count", m, g.evaluate("document.documentElement.scrollWidth"), er); b.close()
o = Image.new("RGB", (1400, 420), "red")
for i in range(6): o.paste(Image.open(f".next/c{i}.png").convert("RGB").resize((500, 130)), (i % 2 * 510, i // 2 * 140))
m = Image.open(".next/c6.png").convert("RGB"); m.thumbnail((300, 420)); o.paste(m, (1040, 0)); o.save(".next/count.png")
