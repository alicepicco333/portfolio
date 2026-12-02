import os, re, subprocess, urllib.request
def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:90]); s = s.replace(a, b)
def save(): open(path, "w", encoding="utf-8").write(s)
def ff(i, o, vf, crf): subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", i, "-an", "-vf", vf, "-c:v", "libx264", "-preset", "veryslow", "-pix_fmt", "yuv420p", "-crf", str(crf), "-movflags", "+faststart", o], check=True); print(o, os.path.getsize(o) // 1024)

# media
O = "public/images/objects/"
ff(O + "wall.mp4", O + "wall-sm.mp4", "scale=400:300", 33); os.replace(O + "wall-sm.mp4", O + "wall.mp4")
for n in ("section", "medita", "breathe"): ff(f"public/images/projects/unobravo/motion-{n}.mp4", f"{O}phone-{n}.mp4", "scale=432:934,fps=30", 27); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"public/images/projects/unobravo/motion-{n}-poster.jpg", "-vf", "scale=432:-2", "-q:v", "5", f"{O}phone-{n}-poster.jpg"], check=True)
for f in ("rover.webp", "poster.webp", "record.webp", "coat.webp"):
    used = subprocess.run(["git", "grep", "-l", f"objects/{f}\\|O}}{f}", "--", "components", "pages"], capture_output=True, text=True).stdout.split(); print(f, "used by", used)

# one self-hosted variable font (latin), instead of nine Google files
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read()
css = get("https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400..800&display=swap").decode()
os.makedirs("public/fonts", exist_ok=True); face = ""
for sub in ("latin", "latin-ext"):
    m = re.search(r"/\* " + sub + r" \*/.*?url\((.*?)\).*?unicode-range: (.*?);", css, re.S); open(f"public/fonts/inter-tight-{sub}.woff2", "wb").write(get(m[1])); print(sub, os.path.getsize(f"public/fonts/inter-tight-{sub}.woff2") // 1024)
    face += '@font-face{font-family:"Inter Tight";font-style:normal;font-weight:400 800;font-display:swap;src:url(${B}/fonts/inter-tight-' + sub + '.woff2) format("woff2");unicode-range:' + m[2] + '}'
load("pages/_document.js")
i = s.index('        <link rel="preconnect" href="https://fonts.googleapis.com"'); j = s.index("        {/* the browser bar")
s = s[:i] + '        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href={`${B}/fonts/inter-tight-latin.woff2`} />\n        <style dangerouslySetInnerHTML={{ __html: FONT }} />\n' + s[j:]
rep("export default function Document", 'const B = process.env.NEXT_PUBLIC_BASE_PATH || "";\nconst FONT = `' + face + "`;\n\nexport default function Document"); save()

# no animation library just for the motion switch
load("components/A11yControls/index.js"); rep('import { gsap } from "gsap";\n', "")
i = s.index("      gsap.globalTimeline"); j = s.index("    }\n    setMotion(next)")
s = s[:i] + "      document.getAnimations?.().forEach((a) => {\n        try {\n          a.finish();\n        } catch (e) {\n          a.cancel();\n        }\n      });\n" + s[j:]; save()

# homepage: only the fields it shows, and the scene after the page is up
load("pages/index.js")
rep('import portfolioData from "../data/portfolio.json";\n', 'import portfolioData from "../data/portfolio.json";\n')
rep("const Objects = () => {", '''export async function getStaticProps() {
  const keep = ["id", "title", "short", "category", "date", "collaborators", "tags", "homeCard", "cardWebp", "cardImage", "imageSrc"];
  const projects = portfolioData.projects.map((p) => ({ ...Object.fromEntries(keep.filter((k) => p[k] !== undefined).map((k) => [k, p[k]])), clip: p.video?.src || null }));
  return { props: { projects, about: portfolioData.about } };
}

const Objects = ({ projects, about }) => {''')
i = s.index("const Objects = ({"); s = s[:i] + s[i:].replace("portfolioData.projects", "projects").replace("portfolioData.about", "about")
rep("on.video?.src", "on.clip"); rep("/images/projects/unobravo/motion-${x}.mp4", "/images/objects/phone-${x}.mp4")
rep("    const read = () => setThree(gl && wide.matches);\n    read();", '''    const read = () => setThree(gl && wide.matches);
    // the page first, then the scene
    const later = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 300);
    if (gl && wide.matches) later(read);
    else read();''')
rep('          <div className="sc-stage" />', '          <div className="sc-stage sc-wait"><p aria-hidden="true">alice picco</p></div>')
save()
load("components/PhoneMockup/index.js")
rep("  const count = clips.length;", '''  const count = clips.length;
  const box = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(box.current);
    return () => io.disconnect();
  }, []);'''); rep("i === at && playing)", "i === at && playing && seen)"); rep("[at, playing]", "[at, playing, seen]"); rep('<div className="phone-body"', '<div ref={box} className="phone-body"'); rep('preload={i === at || i === (at + 1) % count ? "auto" : "none"}', 'preload={seen && i === at ? "auto" : "none"}'); save()
load("components/Verbs/index.js"); rep("      raf = 0;\n", "      raf = 0;\n      if (now - last < 14 && seen) {\n        raf = requestAnimationFrame(frame);\n        return;\n      }\n"); save()

# scene
load("components/Scene3D/Car.js")
rep('import * as THREE from "three";', 'import * as THREE from "three";\nimport { Hit, useBake } from "./bake";')
rep("  const spin = useRef(0);", "  const spin = useRef(0);\n  useBake(left);\n  useBake(right);\n  useBake(g);")
rep("<group key={x} ref={ref} position={[x, 0.48, 0.3]}>", "<group key={x} ref={ref} userData={{ keep: true }} position={[x, 0.48, 0.3]}>")
s = re.sub(r"\s*<pointLight[^\n]*", "", s)
rep("<mesh position={[0.02, 0.67, 0.2]}>", "<mesh userData={{ keep: true }} position={[0.02, 0.67, 0.2]}>"); rep("<mesh position={[0.36, 1.0, -0.5]}>", "<mesh userData={{ keep: true }} position={[0.36, 1.0, -0.5]}>")
rep("      <mesh geometry={plate}", "      <Hit s={[2.3, 1.1, 3]} p={[0, 0.6, -0.05]} />\n      <mesh raycast={() => null} geometry={plate}"); rep("<meshPhysicalMaterial color", "<meshStandardMaterial color"); rep("new THREE.Vector3(...v))), 28, 0.013, 6)", "new THREE.Vector3(...v))), 18, 0.013, 5)"); rep("torusGeometry args={[0.39, 0.1, 14, 40]}", "torusGeometry args={[0.39, 0.1, 10, 28]}"); save()
load("components/Scene3D/Props.js")
i = s.index("      <group ref={dots} position"); j = s.index("    </>", i)
s = s[:i] + '''      <instancedMesh ref={dots} args={[null, null, CROWD.length]} position={[-0.77, 1.02, 0.005]} raycast={() => null}>
        <circleGeometry args={[0.048, 16]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
''' + s[j:]
i = s.index("    dots.current.children.forEach((m, i) => {\n      const unhappy"); j = s.index("  });\n  return", i)
s = s[:i] + '''    CROWD.forEach((i) => {
      const unhappy = off ? i % 3 === 0 : i % 4 === 1;
      tints[i].lerp(unhappy ? AMBER : off ? PALE : BLUE, Math.min(1, d * 6));
      dots.current.setColorAt(i, tints[i]);
    });
    dots.current.instanceColor.needsUpdate = true;
''' + s[j:]
rep("  const dots = useRef();\n  const body = useMemo(() => new THREE.ExtrudeGeometry(roundRect(1.5", '''  const dots = useRef();
  const tints = useMemo(() => CROWD.map(() => new THREE.Color("#1a1aff")), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    CROWD.forEach((i) => dots.current.setMatrixAt(i, m.makeTranslation(i * 0.14, 0, 0)));
    dots.current.instanceMatrix.needsUpdate = true;
  }, []);
  const body = useMemo(() => new THREE.ExtrudeGeometry(roundRect(1.5''')
rep("import React, { useEffect, useMemo,", "import React, { useEffect, useLayoutEffect, useMemo,"); rep("family=EB+Garamond&display=swap", "family=EB+Garamond&display=swap&text=Teigetje%26Wolra%C2%AE")
rep("l.current.intensity = api.current.nightNow * 26;", "l.current.intensity = api.current.nightNow * 26;"); save()
load("components/Scene3D/index.js")
rep('import Car from "./Car";', 'import Car from "./Car";\nimport { Hit, useBake } from "./bake";')
rep("/images/projects/unobravo/motion-${x}.mp4", "/images/objects/phone-${x}.mp4"); rep("/images/projects/unobravo/motion-medita-poster.jpg", "/images/objects/phone-medita-poster.jpg")
rep('    v.play().catch(() => {});\n    return () => {\n      v.pause();', '''    v.play().catch(() => {});
    // no decoding while the scene is off screen
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(dom);
    return () => {
      io.disconnect();
      v.pause();'''); rep("  const invalidate = useThree((s) => s.invalidate);\n  const [tex", "  const invalidate = useThree((s) => s.invalidate);\n  const dom = useThree((s) => s.gl.domElement);\n  const [tex"); rep("    t.anisotropy = 8;\n    const next", "    t.anisotropy = 4;\n    t.generateMipmaps = false;\n    t.minFilter = THREE.LinearFilter;\n    const next")
rep("<mesh castShadow>\n          <planeGeometry args={[w, h, 110, 220]} />", "<mesh castShadow raycast={() => null}>\n          <planeGeometry args={[w, h, 64, 128]} />"); rep("[0, 1, 2, 3, 4, 5].map((i) => (\n          <mesh key={i} position={[0, 0, -0.015 * i]} castShadow={i === 5}>", "[0, 1, 2].map((i) => (\n          <mesh key={i} position={[0, 0, -0.04 * i]}>")
rep("{[0, 1, 2, 3].map((i) => (\n          <mesh key={i} position={[0, h / 2 + 0.06, -i * 0.012]}", "{[0, 1].map((i) => (\n          <mesh key={i} position={[0, h / 2 + 0.06, -i * 0.03]}")
rep("const Wall = ({ live }) => {", "const Wall = ({ live }) => {\n  const g = useRef();\n  useBake(g);"); rep("  const Y = 2.0;\n  return (\n    <group>", "  const Y = 2.0;\n  return (\n    <group ref={g}>")
rep("[2048, 2048]", "[1024, 1024]"); rep("dpr={[1, 1.75]}", "dpr={dpr}"); rep('frameloop={!seen ? "never" : live ? "always" : "demand"}', 'frameloop={!seen ? "never" : "demand"}'); rep("gl={{ alpha: true, antialias: true }}", 'gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}')
rep("          poke.current = invalidate;", "          poke.current = invalidate;\n          gl.shadowMap.autoUpdate = false;\n          gl.shadowMap.needsUpdate = true;")
rep("        <Torch api", "        <Pace api={api} live={live} seen={seen} setDpr={setDpr} />\n        <Torch api")
rep("  const [turning, setTurning] = useState(false);", "  const [turning, setTurning] = useState(false);\n  const [dpr, setDpr] = useState([1, 1.5]);")
rep("// day to night: the sky", '''// How often the scene is drawn: about 60 times a second while something happens, 24 at rest (the videos), never off
// screen. Shadows are redrawn only while something moves. If the computer cannot keep up, the picture gets coarser.
const Pace = ({ api, live, seen, setDpr }) => {
  const { invalidate, gl } = useThree();
  const until = useRef(0);
  const slow = useRef([0, 0, 0]);
  useEffect(() => {
    const wake = () => {
      until.current = performance.now() + 1400;
      if (!live) {
        gl.shadowMap.needsUpdate = true;
        invalidate();
      }
    };
    wake();
    until.current += 2600; // the opening
    const ev = ["pointermove", "pointerdown", "scroll", "keydown", "input"];
    ev.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    let raf = 0;
    let last = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const busy = now < until.current || api.current.grab || api.current.orbit || Math.abs(api.current.night - api.current.nightNow) > 0.004;
      const gap = now - last;
      if (gap < (busy ? 15 : 41)) return;
      if (busy && last) {
        const q = slow.current;
        q[0] = q[0] * 0.95 + Math.min(gap, 200) * 0.05;
        q[1] += 1;
        if (q[1] > 60 && q[0] > 30 && q[2] < 2) {
          q[2] += 1;
          q[0] = 16;
          q[1] = 0;
          setDpr(q[2] === 1 ? 1 : 0.75);
        }
      }
      last = now;
      gl.shadowMap.needsUpdate = busy;
      invalidate();
    };
    if (live && seen) raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ev.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [live, seen, invalidate, gl, api, setDpr]);
  return null;
};

// day to night: the sky''')
rep("      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, 0)`;", "      const at = `translate(${(((v.x + 1) / 2) * size.width).toFixed(1)}px, ${(((1 - v.y) / 2) * size.height).toFixed(1)}px) translate(-50%, 0)`;\n      if (el.dataset.at !== at) {\n        el.dataset.at = at;\n        el.style.transform = at;\n      }")
rep("import { Hit, useBake }", "import { useBake }"); save()
open("styles/objects.css", "a", encoding="utf-8").write('''
/* until the scene has loaded, the name is already there */
.sc-wait p { position: absolute; left: 50%; top: 11.5%; transform: translateX(-50%); margin: 0; font-size: 18.6vw; line-height: 1; letter-spacing: -0.045em; font-weight: 600; white-space: nowrap; }
''')
