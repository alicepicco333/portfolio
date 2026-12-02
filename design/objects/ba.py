import sys, os
if len(sys.argv) > 1:
    p = "components/CaseStudy/research.js"; s = open(p, encoding="utf-8").read()
    i = s.index("export function BeforeAfterPairs"); a = s.index("    <div className=\"flex flex-col gap-5\">", i); j = s.index("/* ", a)
    s = s[:a] + '''    <>
      {lead && <p>{lead}</p>}
      <div className="ba">
        <div role="tablist" aria-label="Screen" aria-orientation="vertical" className="ba-tabs">
          {pairs.map((pair, idx) => (
            <button key={pair.key} id={`ba-tab-${pair.key}`} role="tab" type="button" aria-selected={idx === i} aria-controls="ba-panel" tabIndex={idx === i ? 0 : -1} onClick={() => go(idx)} onKeyDown={(e) => onKey(e, idx)}>
              {pair.label}
            </button>
          ))}
        </div>
        <div id="ba-panel" role="tabpanel" aria-labelledby={`ba-tab-${p.key}`} className="ba-panel">
          {[
            ["before", "Before", p.before],
            ["after", "After", p.after],
          ].map(([kind, label, note]) => (
            <figure key={kind}>
              <h3>{label}</h3>
              <div className="ba-phone">
                <img key={p.key} src={withBase(`${path}${kind}-${p.key}.jpg`)} alt={`${p.label}, ${kind === "before" ? "original app" : "redesign"}`} />
              </div>
              <figcaption>{note}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </>
  );
}

''' + s[j:]
    k = s.index("  const onKey = (e, idx) => {", s.index("export function BeforeAfterPairs")); k2 = s.index("    go(n);", k)
    s = s[:k] + '''  const onKey = (e, idx) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const n = (idx + step + pairs.length) % pairs.length;
''' + s[k2:]
    if "withBase" not in s[:1500]: raise SystemExit("withBase not imported")
    open(p, "w", encoding="utf-8").write(s)
    p = "components/Verbs/index.js"; s = open(p, encoding="utf-8").read()
    for x, y in (("fades through three numbers and back to itself", "turns into a number and back"), ("Math.min(4, (t - 0.2 - i * 0.14) * 1.5)", "Math.min(2, (t - 0.1 - i * 0.07) * 2.3)"), ("step === 0 || step >= 4", "step === 0 || step >= 2"), ("if (clock > 0 && clock < 4.5) return;", "if (clock > 0 && clock < LONG) return;"), ("    const measure = () => {\n", '    const LONG = word === "counting" ? 1.8 : 4.5;\n    const measure = () => {\n')):
        assert x in s, x; s = s.replace(x, y, 1)
    s = s.replace("clock > 4.5", "clock > LONG"); open(p, "w", encoding="utf-8").write(s)
    open("styles/pages.css", "a", encoding="utf-8").write('''
.pj main .pj-body > .ba { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 28px 32px; align-items: start; margin-top: 12px; }
.ba-tabs { grid-column: 1 / 5; display: flex; flex-direction: column; align-items: flex-start; }
.ba-tabs button { min-height: 48px; padding: 2px 0; font-size: clamp(22px, 2.1vw, 34px); line-height: 1.15; letter-spacing: -0.03em; font-weight: 600; text-align: left; color: rgb(var(--graphite)); }
.ba-tabs button:hover { color: rgb(var(--ink)); } .ba-tabs button[aria-selected="true"] { color: rgb(var(--ink)); text-decoration: underline; text-underline-offset: 7px; text-decoration-thickness: 3px; }
.ba-panel { grid-column: 5 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 32px; } .ba-panel figure { margin: 0; }
.pj main .ba-panel h3 { margin: 0 0 16px; }
.ba-phone { max-width: 400px; border: 8px solid #1f1a19; border-radius: 44px; overflow: hidden; background: #1f1a19; } .ba-phone img { display: block; width: 100%; height: auto; border-radius: 36px; }
.ba-panel figcaption { margin-top: 16px; max-width: 24em; min-height: 5.6em; }
@keyframes ba-in { from { opacity: 0; } }
.ob-moves .ba-phone img { animation: ba-in 350ms ease-out; }
@media (max-width: 899px) { .pj main .pj-body > .ba { display: block; } .ba-tabs { flex-direction: row; flex-wrap: wrap; gap: 0 20px; margin-bottom: 20px; } .ba-tabs button { font-size: 20px; } .ba-panel { gap: 14px; } .ba-phone { border-width: 5px; border-radius: 24px; } .ba-phone img { border-radius: 19px; } }
'''); sys.exit()
import glob
from PIL import Image
from playwright.sync_api import sync_playwright
U = "http://127.0.0.1:3007/portfolio/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe")); ims = []
    for w, h in ((1440, 1000), (390, 844)):
        g = b.new_page(viewport={"width": w, "height": h}, color_scheme="light"); er = []; g.on("pageerror", lambda e: er.append(str(e)[:150])); g.goto(U + "projects/20/"); g.locator(".ba").scroll_into_view_if_needed(); g.locator(".ba-tabs button").nth(2).click(); g.wait_for_timeout(1200)
        g.locator("section:has(.ba)").last.screenshot(path=f".next/ba{w}.png"); g.locator(".ba-tabs button").nth(2).press("ArrowDown"); print(w, g.locator(".ba-tabs [aria-selected=true]").inner_text(), er, g.evaluate("document.documentElement.scrollWidth")); g.goto(U + "projects/18/"); g.wait_for_timeout(800); print("rover", w, g.evaluate("document.documentElement.scrollWidth"), er)
    b.close()
    for e in glob.glob(os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\firefox-*\firefox\firefox.exe"))[:1]:
        b = p.firefox.launch(executable_path=e); g = b.new_page(viewport={"width": 1440, "height": 900}); er = []; g.on("pageerror", lambda x: er.append(str(x)[:150]))
        for u in ["", "contact/", "resume/", "accessibility/"] + [f"projects/{i}/" for i in (0, 1, 2, 3, 5, 10, 11, 12, 13, 14, 15, 17, 18, 20, 21, 22)]:
            g.goto(U + u); g.wait_for_timeout(900); w = g.evaluate("document.documentElement.scrollWidth")
            if w > 1440 or er: print("FF", u, w, er)
        print("firefox done", er); b.close()
o = Image.new("RGB", (1700, 900), "red"); m = Image.open(".next/ba1440.png").convert("RGB"); m.thumbnail((1200, 900)); o.paste(m, (0, 0)); m = Image.open(".next/ba390.png").convert("RGB"); m.thumbnail((480, 900)); o.paste(m, (1210, 0)); o.save(".next/ba.png")
