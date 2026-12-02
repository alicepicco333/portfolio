import re
def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:80]); s = s.replace(a, b)
def cut(a, b, new=""):
    global s
    i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]
def sub(a, b):
    global s
    s, n = re.subn(a, b, s); assert n, a
def save(): open(path, "w", encoding="utf-8").write(s)

load("data/portfolio.json"); rep('"thesis period"', '"project period"'); save()

load("components/Scene3D/Props.js")
rep("<group position={[0, 3.1, 0]}>\n        <mesh geometry={body}", "<group position={[0, 2.05, 0]}>\n        <mesh geometry={body}"); rep("position={[-0.77, 2.05, 0.005]}", "position={[-0.77, 1.02, 0.005]}")
s += '''
// the name, painted across the wall: ink by day, the blue by night
export const Name = ({ api }) => {
  const m = useRef();
  const [x, t] = useMemo(() => canvasTex(4096, 1024), []);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const paint = () => {
      x.clearRect(0, 0, 4096, 1024);
      x.fillStyle = "#fff";
      x.textAlign = "center";
      x.font = '800 400px "Inter Tight", sans-serif';
      x.letterSpacing = "-20px";
      const w = x.measureText("alice picco").width;
      x.font = `800 ${(400 * 4040) / w}px "Inter Tight", sans-serif`;
      x.letterSpacing = `${(-20 * 4040) / w}px`;
      x.fillText("alice picco", 2048, 790);
      t.needsUpdate = true;
      invalidate();
    };
    paint();
    document.fonts.load('800 400px "Inter Tight"').then(paint, paint);
  }, [x, t, invalidate]);
  const a = useMemo(() => new THREE.Color("#0e0e10"), []);
  useFrame(() => m.current.color.copy(a).lerp(BLUE, Math.max(0, api.current.nightNow * 1.4 - 0.4)));
  return (
    <mesh position={[0, 2.62, -3.5]} raycast={() => null}>
      <planeGeometry args={[13.1, 3.275]} />
      <meshBasicMaterial ref={m} map={t} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
};
'''
save()

load("components/Scene3D/index.js")
rep("HaltePhone, Label,", "HaltePhone, Label, Name,")
rep("const THINGS = [", "const EVERY = [")
rep("const LIMIT = 1.15;", '''// ?only=18 draws one thing alone on nothing, to make the flat pictures for phones
const only = new URLSearchParams(window.location.search).get("only");
const THINGS = only ? EVERY.filter((t) => t.id === only) : EVERY;
const LIMIT = 1.15;''')
for i, pos in {"14": "3.5, -2.3", "22": "-2.75, -3.5", "11": "-4.6, -0.4", "20": "-0.95, -0.3", "17": "0.85, -0.3", "0": "5.0, -0.4", "12": "-2.35, 1.5", "18": "2.6, 1.5"}.items(): sub(r'(id: "%s", p: \[)[^\]]*' % i, r"\g<1>" + pos)
rep("r: -0.16, s: 1, foot: [0, 0], up: 3.7, B: Wall", "r: -0.16, s: 0.62, foot: [0, 0.4], B: Wall")
rep("up: 1.16, fixed", "up: 0.5, fixed")
rep('s: 0.92, foot: [0, 0.65], B: Bronze', 's: 0.8, foot: [0, 0.6], B: Bronze')
rep("        {/* the back wall", "        {!only && <Name api={api} />}\n        {/* the back wall")
rep("<mesh position={[0, 6, -3.52]}", "<mesh visible={!only} position={[0, 6, -3.52]}"); rep("<mesh position={[0, 0.16, -3.48]}", "<mesh visible={!only} position={[0, 0.06, -3.48]}"); rep("[70, 0.32, 0.08]", "[70, 0.12, 0.04]")
rep("<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>", "<mesh visible={!only} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>")
rep("    if (!scene.background)", "    if (only) scene.background = null;\n    else if (!scene.background)"); rep("    scene.background.copy(bg);", "    scene.background?.copy(bg);")
cut('      <p className="sc-say">', '      <label className="sc-light"', '''      <p className="sc-say">
        HCI researcher and designer, Amsterdam.
        <br />
        Open something, move it, or turn off the light.
      </p>
''')
rep('{clock ? `${clock} in Amsterdam` : "Light"}', '{clock ? `${clock} Amsterdam` : "Light"}')
save()

load("pages/objects.js")
rep('import Header from "../components/Header";', 'import A11yControls from "../components/A11yControls";'); rep('import Footer from "../components/Footer";\nimport About from "../components/About";\nimport Journey from "../components/Journey";\nimport Archive from "../components/Archive";\n', "")
rep('import { gsap } from "gsap";\nimport { ScrollTrigger } from "gsap/dist/ScrollTrigger";\n', ""); rep("withBase, byDateDesc,", "withBase,")
cut("  const all = useMemo", "  const pick = (v)")
cut("// the rover turns", "// x, y: centre"); cut("const THINGS = [", "const short = ", '''const THINGS = [
  { id: "18", x: 66, y: 72, w: 24, pic: "car" },
  { id: "20", x: 44, y: 42, w: 14, phone: true },
  { id: "0", x: 90, y: 40, w: 11, pic: "bronze" },
  { id: "12", x: 24, y: 72, w: 17, memes: true },
  { id: "11", x: 11, y: 36, w: 14, pic: "tag" },
  { id: "17", x: 59, y: 32, w: 11, pic: "rijks" },
  { id: "14", x: 76, y: 28, w: 17, pic: "screen" },
  { id: "22", x: 27, y: 30, w: 8, pic: "switch" },
];

const Body = ({ t, live }) => {
  if (t.phone) return <PhoneMockup clips={PHONE} playing={live} />;
  if (t.memes) return <div className="ob-memes">{["troll", "pepe", "gusta", "doge"].map((m) => <span key={m}>{img(`${O}meme-${m}.webp`)}</span>)}</div>;
  return img(`${O}flat-${t.pic}.webp`);
};

''')
rep("<Body kind={t.kind} project={p} live={live} />", "<Body t={t} live={live} />"); rep("ob-k-${t.kind}", 'ob-k-${t.pic || "other"}'); rep('"--r": `${t.r}deg`', '"--r": "0deg"')
rep('<span className="ob-label">{short(p)}</span>', '<span className="ob-label">\n              {short(p)}\n              {p.category === "Work in Progress" && <em>in progress</em>}\n            </span>')
cut('      <p className="ob-say">', "      {moved && (", '      <p className="ob-name" aria-hidden="true">alice picco</p>\n      <p className="ob-say">HCI researcher and designer, Amsterdam.</p>\n')
cut("      <Header />", "        <h1 ", '''      <header className="br-head">
        <a href="#top">alice picco</a>
        <nav aria-label="Main">
          <button type="button" aria-pressed={view === "list"} onClick={() => pick(view === "list" ? "objects" : "list")}>
            {view === "list" ? "objects" : "list"}
          </button>
          <a href="#about">about</a>
          <Link href="/resume">cv</Link>
          <Link href="/contact">contact</Link>
        </nav>
      </header>
      <main id="main-content" tabIndex={-1} className={live ? "ob-live" : ""}>
''')
cut('        <div className="ob-switch"', "        {view ===")
cut("        <About />", "      </main>", '''        <section id="about" aria-label="About" className="br-about">
          <p className="br-big">{portfolioData.about.lead}</p>
          <div className="br-cols">
            {portfolioData.about.paragraphs.map((t) => (
              <p key={t.slice(0, 20)}>{t}</p>
            ))}
          </div>
        </section>
        <section aria-label="How I work" className="br-how">
          {portfolioData.about.practice.map((p) => (
            <div key={p.title}>
              <h2>{p.title}</h2>
              <p>{p.items}</p>
            </div>
          ))}
        </section>
''')
rep("      <Footer />", '''      <footer className="br-foot">
        <Link href="/contact" className="br-huge">
          contact
        </Link>
        <div>
          <A11yControls compact />
          <Link href="/accessibility">accessibility</Link>
        </div>
      </footer>''')
save()

open("styles/objects.css", "a", encoding="utf-8").write('''
/* ——— brutalist pass: one size of small text, very large type, no boxes ——— */
.ob-page { --pad: clamp(16px, 2.2vw, 32px); font-size: 16px; }
.br-head { position: sticky; top: 0; z-index: 50; display: flex; justify-content: space-between; align-items: center; height: 64px; padding: 0 var(--pad); background: rgb(var(--bone)); }
.br-head nav { display: flex; gap: clamp(14px, 2vw, 32px); }
.br-head a, .br-head button, .br-foot div a { min-height: 44px; display: inline-flex; align-items: center; }
.br-head a:hover, .br-head button:hover, .br-foot a:hover { color: rgb(var(--olive)); text-decoration: underline; text-underline-offset: 5px; }
.sc-say { top: auto; bottom: 18px; left: 50%; width: auto; transform: translateX(-50%); text-align: center; font-size: 16px; line-height: 1.3; font-weight: 400; letter-spacing: 0; white-space: nowrap; }
.sc-light, .sc-turn, .sc-reset, .sc-turn button { background: none; border: 0; color: rgb(var(--sc-ink)); padding: 0; font: 16px "Inter Tight", sans-serif; }
.sc-light { gap: 12px; } .sc-light input { width: 110px; background: linear-gradient(rgb(var(--sc-ink)), rgb(var(--sc-ink))) center / 100% 1px no-repeat; }
.sc-turn { right: var(--pad); } .sc-turn button { font-size: 26px; width: 46px; }
.sc-turn button:hover { background: none; color: rgb(var(--sc-blue)); }
.sc-reset { text-decoration: underline; text-underline-offset: 5px; right: var(--pad); top: auto; bottom: 64px; }
/* names appear only when you point at a thing (they stay in the page for keyboards and screen readers) */
.sc-labels li { opacity: 0; pointer-events: none; }
.sc-labels li:has(.is-on), .sc-labels li:focus-within { opacity: 1; pointer-events: auto; }
.sc-labels small { width: 230px; }

.ob-list { padding: 24px var(--pad) 120px; }
.ob-filter { gap: 24px; font: 16px "Inter Tight", sans-serif; margin-bottom: 40px; }
.ob-filter button, .ob-list.is-hot .ob-filter button { border: 0; padding: 0; margin: 0; background: none; }
.ob-filter button[aria-pressed="true"], .ob-list.is-hot .ob-filter button[aria-pressed="true"] { background: none; color: inherit; text-decoration: underline; text-underline-offset: 5px; }
.ob-list th { font: 16px "Inter Tight", sans-serif; border: 0; } .ob-list td { border: 0; padding: 0 12px 0 0; }
.ob-list td.c-title { font-size: clamp(34px, 6.4vw, 108px); line-height: 0.98; letter-spacing: -0.05em; font-weight: 800; }
.ob-list .c-title { width: auto; } .ob-list .c-year { width: 6%; font: 16px "Inter Tight", sans-serif; } .ob-list .c-team { width: 9%; } .ob-list .c-status { width: 9%; } .ob-list .c-skills { display: none; }
.ob-list tr.is-on td { background: none; color: #fff; }

.br-about { padding: 26vh var(--pad) 22vh; scroll-margin-top: 64px; }
.br-big { margin: 0; font-size: clamp(38px, 7vw, 124px); line-height: 0.95; letter-spacing: -0.05em; font-weight: 800; }
.br-cols { margin: 20vh 0 0 auto; max-width: 760px; display: grid; grid-template-columns: 1fr 1fr; gap: 32px; line-height: 1.45; }
.br-how { padding: 0 var(--pad) 22vh; }
.br-how div { display: grid; grid-template-columns: minmax(0, 1fr) 360px; align-items: baseline; gap: 24px; }
.br-how h2 { margin: 0; font-size: clamp(44px, 11vw, 200px); line-height: 0.88; letter-spacing: -0.06em; font-weight: 800; text-transform: lowercase; }
.br-foot { padding: 10vh var(--pad) 20px; overflow: hidden; }
.br-huge { display: block; font-size: 27vw; line-height: 0.8; letter-spacing: -0.07em; font-weight: 800; margin-left: -0.05em; padding-bottom: 0.1em; }
.br-foot div { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 32px; }
.br-foot [role="group"] button { font: 16px "Inter Tight", sans-serif; padding-left: 0; }
.ob-label em { display: block; font: 16px "Inter Tight", sans-serif; }
.ob-name { position: absolute; left: var(--pad); top: 0; margin: 0; font-size: 20cqw; line-height: 0.9; letter-spacing: -0.06em; font-weight: 800; white-space: nowrap; z-index: 0; }

@media (max-width: 899px) {
  .ob-stage { display: block; padding: 0 var(--pad) 60px; }
  .ob-name { position: static; font-size: 39cqw; white-space: normal; width: min-content; line-height: 0.78; padding: 6vh 0 0; }
  .ob-say { font-size: 16px; font-weight: 400; letter-spacing: 0; line-height: 1.4; margin: 24px 0 0; }
  .ob-thing { min-height: 82svh; justify-content: center; gap: 28px; cursor: pointer; }
  .ob-stage .ob-thing .ob-body { width: 84%; }
  .ob-k-switch .ob-body { width: 46% !important; } .ob-k-rijks .ob-body, .ob-k-bronze .ob-body { width: 52% !important; }
  .ob-thing .phone-body { height: 112cqw; }
  .ob-label { align-self: stretch; text-align: left; padding: 0; background: none; font-size: 11cqw; line-height: 0.95; letter-spacing: -0.05em; font-weight: 800; }
  .ob-thing:hover .ob-label { background: none; color: rgb(var(--olive)); }
  .ob-stage { display: flex; flex-direction: column; } .ob-name { order: -2; } .ob-say { order: -1; }
  .br-cols, .br-how div { grid-template-columns: 1fr; } .br-how div { margin-bottom: 40px; gap: 12px; } .br-about { padding-block: 16vh; } .br-cols { margin-top: 10vh; }
  .ob-list .c-year, .ob-list .c-team, .ob-list .c-status { display: none; } .ob-list td.c-title { padding-bottom: 18px; }
  .ob-filter { gap: 14px; }
}
''')

open("design/objects/flats.py", "w").write('''import os, io
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\\\\ms-playwright\\\\chromium-1243\\\\chrome-win64\\\\chrome.exe"), args=["--ignore-gpu-blocklist"])
    g = b.new_page(viewport={"width": 2400, "height": 1500}, reduced_motion="reduce", color_scheme="light")
    for i, n in {"18": "car", "0": "bronze", "11": "tag", "17": "rijks", "14": "screen", "22": "switch"}.items():
        g.goto(f"http://127.0.0.1:3007/portfolio/objects/?only={i}"); g.wait_for_timeout(3500)
        g.locator(".sc-light input").fill("0"); g.add_style_tag(content="html,body,.ob-page,.sc-stage{background:transparent!important}.br-head,.sc-say,.sc-light,.sc-turn,.sc-labels{visibility:hidden!important}"); g.wait_for_timeout(1500)
        m = Image.open(io.BytesIO(g.screenshot(omit_background=True, clip={"x": 0, "y": 64, "width": 2400, "height": 1436}))).convert("RGBA")
        box = m.getchannel("A").point(lambda v: 255 if v > 30 else 0).getbbox(); print(n, box)
        m.crop(box).save(f"public/images/objects/flat-{n}.webp", quality=90)
    b.close()
''')
open("design/objects/look.py", "w").write('''import os
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\\\\ms-playwright\\\\chromium-1243\\\\chrome-win64\\\\chrome.exe"), args=["--ignore-gpu-blocklist"]); er = []
    def page(w, h):
        g = b.new_page(viewport={"width": w, "height": h}, color_scheme="light"); g.on("pageerror", lambda e: er.append(str(e)[:200])); g.goto("http://127.0.0.1:3007/portfolio/objects/"); g.wait_for_timeout(4500); return g
    g = page(1440, 900); g.locator(".sc-light input").fill("0"); g.wait_for_timeout(1500); g.screenshot(path=".next/b0.png")
    g.locator(".sc-light input").fill("1"); g.mouse.move(620, 520); g.wait_for_timeout(2000); g.screenshot(path=".next/b1.png"); print("hover", g.locator(".sc-labels .is-on").all_inner_texts())
    g.mouse.click(426, 420); g.wait_for_timeout(800); print("switch", g.locator(".sc-light input").input_value())
    g.locator("#about").scroll_into_view_if_needed(); g.evaluate("document.getElementById('about').scrollIntoView()"); g.wait_for_timeout(900); g.screenshot(path=".next/b2.png")
    g.evaluate("document.querySelector('.br-how').scrollIntoView()"); g.wait_for_timeout(600); g.screenshot(path=".next/b3.png")
    g.evaluate("scrollTo(0,1e6)"); g.wait_for_timeout(600); g.screenshot(path=".next/b4.png"); print("width", g.evaluate("document.documentElement.scrollWidth"))
    g.evaluate("scrollTo(0,0)"); g.locator(".br-head nav button").click(); g.wait_for_timeout(900); g.screenshot(path=".next/b5.png"); g.close()
    g = page(390, 844); print("phone", g.evaluate("document.documentElement.scrollWidth")); g.screenshot(path=".next/m.png", full_page=True); print("err", er); b.close()
o = Image.new("RGB", (1840, 1500), "white")
for i in range(6): o.paste(Image.open(f".next/b{i}.png").convert("RGB").resize((720, 450)), (i % 2 * 730, i // 2 * 460))
m = Image.open(".next/m.png").convert("RGB"); print(m.size); m = m.resize((170, int(m.height * 170 / 390)))
for i in range(2): o.paste(m.crop((0, i * 1480, 170, (i + 1) * 1480)), (1470 + i * 180, 0))
o.save(".next/look.png")
''')
