import re
def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:80]); s = s.replace(a, b)
def sub(a, b):
    global s
    s, n = re.subn(a, b, s); assert n, a
def save(): open(path, "w", encoding="utf-8").write(s)

load("components/Scene3D/Props.js")
s = s[:s.index("// the name, painted")] + '''// the name on the wall: letters rise one by one, lean away from the pointer, and change with the light
const NAME = "alice picco";
const EM = 2.62;
const GAP = -0.045;
const NIGHTBLUE = new THREE.Color("#8c8cff");
const INK = new THREE.Color("#0e0e10");
const makeLetters = () => {
  const P = 360;
  const font = `600 ${P}px "Inter Tight", sans-serif`;
  const [m] = canvasTex(8, 8);
  m.font = font;
  let x = 0;
  const out = [...NAME].map((ch) => {
    const w = m.measureText(ch).width / P;
    const at = x + w / 2;
    x += w + GAP;
    if (ch === " ") return null;
    const [c, t] = canvasTex(Math.ceil((w + 0.2) * P), Math.ceil(1.3 * P));
    c.font = font;
    c.fillStyle = "#fff";
    c.fillText(ch, 0.1 * P, 0.95 * P);
    return { ch, t, w: (w + 0.2) * EM, at };
  });
  const k = 12.5 / ((x - GAP) * EM);
  return { k, list: out.filter(Boolean).map((l) => ({ ...l, x: (l.at - (x - GAP) / 2) * EM })) };
};
export const Name = ({ api, live }) => {
  const [set, setSet] = useState(makeLetters);
  const g = useRef();
  const t = useRef(live ? -0.2 : 9);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    document.fonts.load('600 360px "Inter Tight"').then(() => {
      setSet(makeLetters());
      invalidate();
    });
  }, [invalidate]);
  useFrame(({ pointer }, dt) => {
    t.current += Math.min(dt, 0.05);
    g.current.children.forEach((m, i) => {
      const b = Math.max(0, Math.min(1, (t.current - i * 0.07) / 0.8));
      const rise = (1 - (1 - b) ** 4 - 1) * 4;
      const dx = m.userData.x * set.k * 0.15 - pointer.x;
      const near = live ? Math.max(0, 1 - Math.abs(dx) / 0.28) * Math.max(0, Math.min(1, pointer.y * 1.6)) : 0;
      m.position.y = ease(m.position.y, (live ? rise : 0) + near * 0.16, live ? dt : 1, 10);
      m.rotation.z = ease(m.rotation.z, -Math.sign(dx) * near * 0.13, live ? dt : 1, 8);
      m.material.color.copy(INK).lerp(NIGHTBLUE, Math.max(0, api.current.nightNow * 1.6 - 0.6));
    });
  });
  return (
    <group ref={g} position={[0, 2.3, -3.5]} scale={set.k}>
      {set.list.map((l, i) => (
        <mesh key={i} position={[l.x, live ? -4 : 0, i * 0.002]} userData={{ x: l.x }} raycast={() => null}>
          <planeGeometry args={[l.w, 1.3 * EM]} />
          <meshBasicMaterial map={l.t} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};
'''
save()
load("components/Scene3D/index.js")
rep("<Name api={api} />", "<Name api={api} live={live} />")
rep("stage.current.dataset.dark = String(dark);", "{\n      stage.current.dataset.dark = String(dark);\n      const page = stage.current.closest(\".ob-page\");\n      if (page) page.dataset.dark = String(dark);\n    }")
rep("    const io = new IntersectionObserver(([e]) => setSeen", "    const page = el.closest(\".ob-page\");\n    const io = new IntersectionObserver(([e]) => setSeen")
rep('      io.disconnect();\n      window.removeEventListener("scroll", read);', '      io.disconnect();\n      if (page) delete page.dataset.dark;\n      window.removeEventListener("scroll", read);')
for i, pos in {"14": "3.2, -2.5", "22": "-2.95, -3.5", "11": "-4.7, -0.6", "20": "-0.95, -0.5", "17": "0.85, -0.5", "0": "5.0, -0.6", "12": "-2.5, 1.35", "18": "2.6, 1.35"}.items(): sub(r'(id: "%s", p: \[)[^\]]*' % i, r"\g<1>" + pos)
rep("s: 0.62, foot: [0, 0.4], B: Wall", "s: 0.6, foot: [0, 0.15], B: Wall"); rep("r: 0, s: 0.9, foot: [0, 1.35]", "r: 0, s: 0.8, foot: [0, 1.2]")
rep("(11.3 + q.sc * 2)", "(11.9 + q.sc * 2)"); sub(r"1\.0 - q\.sc \* 0\.4", "1.42 - q.sc * 0.4")
rep("<em>in progress</em>", "<em>in progress</em>"); save()

load("pages/objects.js")
rep('import PhoneMockup', 'import BigText from "../components/BigText";\nimport PhoneMockup')
rep('<p className="br-big">{portfolioData.about.lead}</p>', '<BigText className="br-big" text={portfolioData.about.lead} live={live} />')
rep("<h2>{p.title}</h2>", '<BigText as="h2" by="letter" text={p.title} live={live} />')
rep('className="br-huge">\n          contact\n', 'className="br-huge">\n          <BigText as="span" by="letter" text="contact" live={live} />\n')
rep('<p className="ob-name" aria-hidden="true">alice picco</p>', '<BigText className="ob-name" by="letter" text="alice picco" live={live} />')
rep('          <A11yControls compact />\n          <Link href="/accessibility">accessibility</Link>', '''          <A11yControls compact />
          <nav aria-label="Footer">
            <a href="#top">top</a>
            <a href="#about">about</a>
            <Link href="/resume">cv</Link>
            <Link href="/accessibility">accessibility</Link>
          </nav>''')
rep('className="ob-page min-h-screen bg-bone text-ink"', 'className={`ob-page is-${view} min-h-screen bg-bone text-ink ${live ? "ob-moves" : ""}`}'); save()

open("styles/objects.css", "a", encoding="utf-8").write('''
/* nothing below 18px */
.ob-page { font-size: 20px; }
.br-head a, .br-head button { font-size: 22px; font-weight: 500; }
.sc-labels a { font-size: 18px; font-weight: 600; } .sc-labels small { font-size: 18px; width: 270px; } .sc-labels .is-on small { max-width: 270px; width: 270px; max-height: 90px; }
.sc-labels li { max-width: 280px; } .sc-labels em, .ob-label em { font: 18px "Inter Tight", sans-serif; }
.sc-stage .sc-labels a:not(.is-on) { background: rgb(var(--sc-bg) / 0.82); }
.sc-say, .sc-light, .sc-reset, .ob-say { font-size: 20px; } .sc-turn button { font-size: 30px; }
.ob-list td, .ob-list th, .ob-filter, .ob-list .c-year, .ob-list th button { font-size: 18px; } .ob-filter { font-size: 22px; }
.ob-filter button, .br-foot div a, .br-foot [role="group"] button { font-size: 20px; }
.br-cols { max-width: 1040px; gap: 48px; font-size: 22px; line-height: 1.45; }
.br-how div { grid-template-columns: minmax(0, 1fr) minmax(300px, 34%); } .br-how p { font-size: 22px; line-height: 1.35; margin: 0; }
.br-foot nav { display: flex; gap: 28px; }

/* the bar lies over the scene, takes its light, and scrolls away with it */
.br-head { position: absolute; inset: 0 0 auto; height: 72px; background: none; color: rgb(var(--ink)); }
.ob-page { position: relative; }
.ob-page.is-list main { padding-top: 72px; }
.sc-stage { height: 100svh; min-height: 640px; }
.ob-page[data-dark="true"] { --bone: 14 14 16; --ink: 236 237 240; --paper: 28 28 33; --olive: 150 150 255; --graphite: 170 170 180; color-scheme: dark; }
.ob-page[data-dark="false"] { --bone: 213 214 219; --ink: 14 14 16; --paper: 236 237 240; --olive: 26 26 255; color-scheme: light; }
.ob-page .sc-labels .is-on { background: #1a1aff; color: #fff; }
.ob-moves { transition: background-color 500ms, color 500ms; }
.br-head a:hover, .br-head button:hover, .br-foot div a:hover { color: inherit; text-decoration: none; }
.br-head a, .br-head button, .br-foot div a { position: relative; }
.br-head a::after, .br-head button::after, .br-foot div a::after { content: ""; position: absolute; left: 0; right: 0; bottom: 6px; height: 2px; background: currentColor; transform: scaleX(0); transform-origin: left; }
.br-head a:hover::after, .br-head button:hover::after, .br-foot div a:hover::after, .br-head a:focus-visible::after { transform: scaleX(1); }
.ob-moves .br-head a::after, .ob-moves .br-head button::after, .ob-moves .br-foot div a::after { transition: transform 260ms cubic-bezier(0.23, 1, 0.32, 1); }

/* text that rises */
.bt-w { display: inline-block; white-space: nowrap; }
.bt-i { display: inline-block; }
.bt.is-wait .bt-i { transform: translateY(0.7em) rotate(7deg); opacity: 0; }
.ob-moves .bt.is-in .bt-i { transition: transform 750ms cubic-bezier(0.16, 1, 0.3, 1) calc(var(--n) * 38ms), opacity 300ms calc(var(--n) * 38ms); }
.ob-moves .bt.by-letter .bt-i:hover { transform: translateY(-0.09em) rotate(-5deg); color: rgb(var(--olive)); transition: transform 160ms, color 120ms; }
.ob-moves .ob-list td.c-title a { display: inline-block; transition: transform 320ms cubic-bezier(0.16, 1, 0.3, 1); }
.ob-moves .ob-list tr.is-on td.c-title a { transform: translateX(0.35em); }
.ob-list td.c-title a::after { display: none; }
@media (max-width: 899px) {
  .br-head { height: 64px; padding-right: 12px; } .br-head a, .br-head button { font-size: 18px; } .br-head nav { gap: 14px; } .br-head > a { display: none; } .br-head nav { width: 100%; justify-content: space-between; }
  .ob-stage { padding-top: 64px; } .ob-say { font-size: 20px; } .br-cols { font-size: 20px; } .br-foot nav { flex-wrap: wrap; }
  .ob-filter { gap: 8px 18px; flex-wrap: wrap; } .ob-filter button { font-size: 20px; }
}
''')
load("design/objects/look.py"); s = s.replace("g.mouse.click(448, 345)", 'r = g.locator(".sc-labels a", has_text="Collective").bounding_box(); g.mouse.click(r["x"] + r["width"] / 2, r["y"] - 45)')
s = s.replace('print("width"', '''print("small text", g.evaluate("[...new Set([...document.querySelectorAll('.ob-page *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&!e.closest('.sr-only')&&parseFloat(getComputedStyle(e).fontSize)<18).map(e=>e.textContent.slice(0,30)+' '+getComputedStyle(e).fontSize))]")); print("width"''')
s = s.replace('g.evaluate("document.getElementById(\'about\').scrollIntoView()")', 'g.evaluate("document.getElementById(\'about\').scrollIntoView()"); g.wait_for_timeout(1500)').replace("g.evaluate(\"document.querySelector('.br-how').scrollIntoView()\")", "g.evaluate(\"document.querySelector('.br-how').scrollIntoView()\"); g.wait_for_timeout(1500)").replace('g.evaluate("scrollTo(0,1e6)")', 'g.evaluate("scrollTo(0,1e6)"); g.wait_for_timeout(1800)'); save()
