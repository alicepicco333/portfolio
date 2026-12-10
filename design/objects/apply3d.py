p = "pages/objects.js"; s = open(p, encoding="utf-8").read()
s = s.replace('import Link from "next/link";', 'import Link from "next/link";\nimport dynamic from "next/dynamic";', 1)
s = s.replace('// Draft homepage:', '''// the 3D scene loads only in the browser; small screens and browsers without WebGL get the flat things
const Scene3D = dynamic(() => import("../components/Scene3D"), { ssr: false });
const canGL = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch (e) {
    return false;
  }
};

// Draft homepage:''', 1)
s = s.replace('  const pick = (v) => {', '''  // null until the browser is known, so nothing flashes
  const [three, setThree] = useState(null);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 900px)");
    const gl = canGL();
    const read = () => setThree(gl && wide.matches);
    read();
    wide.addEventListener("change", read);
    const el = document.documentElement;
    const theme = () => setDark(el.dataset.theme === "dark");
    theme();
    const ob = new MutationObserver(theme);
    ob.observe(el, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      wide.removeEventListener("change", read);
      ob.disconnect();
    };
  }, []);
  const pick = (v) => {''', 1)
s = s.replace(''': <Surface projects={portfolioData.projects} live={live} />}''', ''': three === null ? (
          <div className="sc-stage" />
        ) : three ? (
          <Scene3D projects={portfolioData.projects} live={live} short={short} dark={dark} onFail={() => setThree(false)} />
        ) : (
          <Surface projects={portfolioData.projects} live={live} />
        )}''', 1)
open(p, "w", encoding="utf-8").write(s)
p = "styles/objects.css"; s = open(p, encoding="utf-8").read()
s += '''
/* the 3D scene (components/Scene3D) */
.sc-stage { position: relative; height: calc(100svh - 64px); min-height: 560px; overflow: hidden; }
.sc-stage canvas { touch-action: none; }
.sc-stage.is-hot canvas { cursor: grab; }
.sc-stage.is-hot canvas:active { cursor: grabbing; }
.sc-labels { list-style: none; margin: 0; padding: 0; transition: opacity 250ms; }
.sc-labels li { position: absolute; left: 0; top: 0; white-space: nowrap; will-change: transform; }
.sc-labels a { display: block; padding: 3px 7px; font-size: 15px; font-weight: 600; letter-spacing: -0.01em; background: rgb(var(--bone) / 0.88); }
.sc-labels a.is-on, .sc-labels a:hover { background: rgb(var(--olive-fill)); color: #fff; }
.sc-labels a:focus-visible { outline: 3px solid rgb(var(--ink)); outline-offset: 2px; }
.sc-stage.is-going .sc-labels, .sc-stage.is-going .sc-say { opacity: 0; }
.sc-say { position: absolute; left: max(16px, 2.2vw); bottom: 20px; width: 330px; margin: 0; font-size: 25px; line-height: 1.08; font-weight: 700; letter-spacing: -0.03em; pointer-events: none; }
.sc-say span { color: rgb(var(--olive)); }
.sc-reset { position: absolute; right: max(16px, 2.2vw); top: 10px; min-height: 44px; padding: 0 16px; border: 1px solid rgb(var(--ink)); font: 14px "JetBrains Mono", monospace; background: rgb(var(--paper)); }
'''
open(p, "w", encoding="utf-8").write(s)
open("design/objects/check3d.py", "w").write('''import os, time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\\\\ms-playwright\\\\chromium-1243\\\\chrome-win64\\\\chrome.exe"), args=["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    er = []
    def page(w, h, **k):
        g = b.new_page(viewport={"width": w, "height": h}, **k); g.set_default_timeout(90000); g.on("pageerror", lambda e: er.append(str(e)[:300])); g.on("console", lambda m: er.append(m.text[:200]) if m.type == "error" else None); return g
    U = "http://127.0.0.1:3007/portfolio/objects/"
    g = page(1440, 900); g.goto(U, wait_until="load"); g.wait_for_timeout(14000); g.screenshot(path=".next/s1.png")
    f = g.evaluate("new Promise(r=>{let n=0,t=performance.now();const k=()=>{n++;performance.now()-t>3000?r(n/3):requestAnimationFrame(k)};k()})"); print("fps software", round(f, 1), g.evaluate("(()=>{const c=document.createElement('canvas').getContext('webgl2');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)})()"))
    L = lambda n: g.locator(".sc-labels a", has_text=n).bounding_box()
    r = L("Glove"); x, y = r["x"] + r["width"] / 2, r["y"] + 110
    g.mouse.move(x, y); g.wait_for_timeout(1500); print("hover", g.locator(".sc-labels a.is-on").all_inner_texts())
    g.mouse.down(); g.mouse.move(x - 100, y + 60, steps=5); g.mouse.up(); g.wait_for_timeout(2500); n = L("Glove"); print("drag", round(n["x"] - r["x"]), round(n["y"] - r["y"]), g.url)
    g.screenshot(path=".next/s2.png"); g.locator(".sc-reset").click()
    g.locator(".sc-labels a", has_text="Meme").focus(); g.keyboard.press("ArrowRight"); g.wait_for_timeout(1200); print("reset button after key", g.locator(".sc-reset").count())
    g.keyboard.press("Enter"); g.wait_for_timeout(6000); print("open", g.url); g.close()
    g = page(1440, 900, color_scheme="dark", reduced_motion="reduce"); g.goto(U); g.wait_for_timeout(9000); g.screenshot(path=".next/s3.png"); g.close()
    g = page(390, 844); g.goto(U); g.wait_for_timeout(2500); print("phone flat", g.locator(".ob-thing").count(), g.evaluate("document.documentElement.scrollWidth")); g.close()
    print("errors", er); b.close()
''')
