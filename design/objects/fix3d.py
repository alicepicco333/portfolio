import re
def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:70])
    s = s.replace(a, b)
def save(): open(path, "w", encoding="utf-8").write(s)

# homepage uses the shared About
load("pages/index.js")
a = s.index('        <section id="about"'); b = s.index("</section>", a) + len("</section>")
s = s[:a] + "        <About />" + s[b:]
rep('import HydraPanel from "../components/HydraPanel";', 'import About from "../components/About";'); save()

load("components/Scene3D/index.js")
# the real car instead of the 3D Junior
a = s.index("const Rover = "); b = s.index("const Bronze = "); s = s[:a] + s[b:]
rep('import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";\nimport { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";\n', "")
rep('import { withBase } from "../../utils";', 'import { withBase } from "../../utils";\nimport Car from "./Car";')
rep("B: Rover", "B: Car"); rep("foot: [0, 1.15]", "foot: [0, 1.6]"); rep("p: [2.45, 1.5]", "p: [2.5, 1.25]")
# stills when motion is off
rep("const useClips = (clips, live, stillAt) => {", "const useClips = (clips, live, still) => {")
rep("  useEffect(() => {\n    const v = document.createElement(\"video\");", "  useEffect(() => {\n    if (!live) {\n      const t = new THREE.TextureLoader().load(withBase(still), () => {\n        t.colorSpace = THREE.SRGBColorSpace;\n        setTex(t);\n        invalidate();\n      });\n      return () => t.dispose();\n    }\n    const v = document.createElement(\"video\");")
rep("src: withBase(live ? clips[0] : clips[clips.length > 2 ? 2 : 0])", "src: withBase(clips[0])")
a = s.index("    const ready = () => {"); b = s.index("    return () => {\n      v.pause();")
s = s[:a] + '''    v.addEventListener("loadeddata", () => setTex(t), { once: true });
    v.addEventListener("ended", next);
    v.play().catch(() => {});
''' + s[b:]
rep("useClips(PHONE, live, 9)", 'useClips(PHONE, live, "/images/projects/unobravo/motion-booked-poster.jpg")')
rep("useClips([`${O}wall.mp4`], live, 1)", 'useClips([`${O}wall.mp4`], live, "/images/projects/14-g2.jpg")')
rep("<meshBasicMaterial key={tex ? 1 : 0}", "<meshBasicMaterial key={tex ? tex.uuid : 0}")
# labels stay at the viewer's side of each thing when the scene turns
rep("v.set(o.position.x + t.foot[0], t.up || 0, o.position.z + t.foot[1]).project(camera);", "const w = api.current.yawNow;\n      v.set(o.position.x + t.foot[1] * Math.sin(w), t.up || 0, o.position.z + t.foot[1] * Math.cos(w)).project(camera);")
rep("    e.stopPropagation();\n    const start", "    e.stopPropagation();\n    api.current.grab = true;\n    const start")
rep("      lift.current = 0;\n", "      lift.current = 0;\n      api.current.grab = false;\n")
# camera: orbit and scroll
a = s.index("// the camera leans"); b = s.index("const Scene3D = ")
s = s[:a] + '''// the camera circles the scene (drag the floor), leans with the pointer, rises as the page scrolls,
// and flies to a thing when it is opened
const Rig = ({ live, api, going }) => {
  const look = useRef(new THREE.Vector3(0, 1.35, 0));
  const to = useMemo(() => new THREE.Vector3(), []);
  const at = useMemo(() => new THREE.Vector3(), []);
  const st = useRef({ yaw: 0, pitch: 0, sc: 0, lean: 0, rise: 0 });
  useFrame(({ camera, pointer, size }, dt) => {
    const a = api.current;
    const q = st.current;
    const far = Math.max(1, 1.62 / (size.width / size.height));
    if (going) {
      const [x, z] = a[going].at();
      const k = 1 - Math.exp(-dt * 4.5);
      to.set(x * 0.85 + Math.sin(q.yaw) * 3.4, 1.9, z + Math.cos(q.yaw) * 3.4);
      at.set(x, 1.1, z);
      camera.position.lerp(to, k);
      look.current.lerp(at, k);
    } else {
      const k = live ? 1 - Math.exp(-dt * 8) : 1;
      const calm = a.orbit ? 0 : 1;
      q.yaw += (a.yaw - q.yaw) * k;
      q.pitch += (a.pitch - q.pitch) * k;
      q.sc += ((live ? a.scroll : 0) - q.sc) * k;
      q.lean += ((live ? pointer.x * 0.1 * calm : 0) - q.lean) * k * 0.4;
      q.rise += ((live ? pointer.y * 0.5 * calm : 0) - q.rise) * k * 0.4;
      const w = q.yaw + q.lean + q.sc * 0.55;
      const R = (12.6 + q.sc * 2) * far;
      camera.position.set(Math.sin(w) * R, (4.9 + q.rise + q.pitch + q.sc * 6) * far, Math.cos(w) * R);
      look.current.set(0, 1.35 - q.sc * 0.6, 0);
      a.yawNow = w;
    }
    camera.lookAt(look.current);
    camera.updateMatrixWorld();
  }, -1);
  return null;
};

''' + s[b:]
# a negative-priority useFrame keeps automatic rendering on
rep("const api = useRef({ labels: {}, dragging: false });", "const api = useRef({ labels: {}, dragging: false, yaw: 0, pitch: 0, scroll: 0, yawNow: 0 });\n  const stage = useRef(null);\n  const [seen, setSeen] = useState(true);\n  const [turning, setTurning] = useState(false);")
rep("  const key = (e, id) => {", '''  const poke = useRef(() => {});
  // render only while the scene is on screen; the page's scroll moves the camera
  useEffect(() => {
    const el = stage.current;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(el);
    const read = () => {
      api.current.scroll = Math.max(0, Math.min(1, window.scrollY / el.clientHeight));
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", read);
    };
  }, []);
  const turn = (d) => {
    api.current.yaw += d;
    setMoved(true);
    poke.current();
  };
  // dragging the empty surface turns the scene, all the way round
  const orbit = (e) => {
    if (e.button !== 0 || e.target.tagName !== "CANVAS" || api.current.grab) return;
    const s = [e.clientX, e.clientY, api.current.yaw, api.current.pitch];
    api.current.orbit = true;
    setTurning(true);
    const move = (ev) => {
      api.current.yaw = s[2] - (ev.clientX - s[0]) * 0.006;
      api.current.pitch = Math.max(-3, Math.min(6, s[3] + (ev.clientY - s[1]) * 0.02));
      if (Math.abs(ev.clientX - s[0]) > 8) setMoved(true);
      poke.current();
    };
    const up = () => {
      api.current.orbit = false;
      setTurning(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  const key = (e, id) => {''')
rep('<div className={`sc-stage ${hot', '<div ref={stage} onPointerDown={orbit} className={`sc-stage ${turning ? "is-turning" : ""} ${hot')
rep('frameloop={live ? "always" : "demand"}', 'frameloop={!seen ? "never" : live ? "always" : "demand"}')
rep("onCreated={({ gl }) => gl.dom", "onCreated={({ gl, invalidate }) => {\n          poke.current = invalidate;\n          gl.dom")
rep('("webglcontextlost", onFail)}', '("webglcontextlost", onFail);\n        }}')
rep("<span>Move them around, or open one.</span>", "<span>Open one, move it, or drag the floor to look around.</span>")
rep("            setMoved(false);", "            api.current.yaw = Math.round(api.current.yaw / (Math.PI * 2)) * Math.PI * 2;\n            api.current.pitch = 0;\n            poke.current();\n            setMoved(false);")
rep("      {moved && (\n        <button\n          type=\"button\"\n          className=\"sc-reset\"", '''      <div className="sc-turn" role="group" aria-label="Turn the scene">
        <button type="button" aria-label="Turn left" onClick={() => turn(-Math.PI / 6)}>
          &larr;
        </button>
        <button type="button" aria-label="Turn right" onClick={() => turn(Math.PI / 6)}>
          &rarr;
        </button>
      </div>
      {moved && (
        <button
          type="button"
          className="sc-reset"''')
save()

load("pages/objects.js")
rep('import Header from "../components/Header";', '''import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import Header from "../components/Header";
import Footer from "../components/Footer";
import About from "../components/About";
import Journey from "../components/Journey";
import Archive from "../components/Archive";''')
rep('import { withBase, useMotionOn, usePrefersReducedMotion } from "../utils";', 'import { withBase, byDateDesc, useMotionOn, usePrefersReducedMotion } from "../utils";')
rep('  const pick = (v) => {', '''  const all = useMemo(() => [...portfolioData.projects].sort(byDateDesc), []);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => clearTimeout(t);
  }, [view, three]);
  const pick = (v) => {''')
rep('        <div className="ob-switch"', '        <section id="work" aria-label="Work" className={`ob-work scroll-mt-16 is-${view}`}>\n        <div className="ob-switch"')
rep("          <Surface projects={portfolioData.projects} live={live} />\n        )}\n", '''          <Surface projects={portfolioData.projects} live={live} />
        )}
        </section>
        <About />
        <Journey projects={all.filter((p) => p.category !== "Archive")} />
        <Archive projects={all.filter((p) => p.category === "Archive")} />
''')
rep("      </main>\n    </div>\n  );\n};\n\nexport default Objects", "      </main>\n      <Footer />\n    </div>\n  );\n};\n\nexport default Objects")
save()

load("components/Header/index.js")
rep('const onHome = pathname === "/";', 'const onHome = pathname === "/" || pathname === "/objects";\n  const home = pathname === "/objects" ? "/objects" : "/";')
rep("s.href || `/#${s.id}`", "s.href || `${home}#${s.id}`"); save()

load("styles/objects.css")
rep(".ob-switch { position: fixed; z-index: 45; right: max(16px, 2.2vw); bottom: 18px;", ".ob-work { position: relative; }\n.ob-switch { position: absolute; z-index: 20; right: max(16px, 2.2vw); bottom: 18px;")
rep(".ob-backdrop { position: fixed; inset: 64px 0 0; z-index: -1;", ".ob-backdrop { position: absolute; inset: 0; z-index: -1;")
rep(".ob-clip { position: absolute; inset: 0;", ".ob-clip { position: sticky; top: 64px; height: min(100%, calc(100svh - 64px));")
s += '''
.ob-work.is-list .ob-switch { bottom: auto; top: 14px; }
.sc-stage canvas { touch-action: pan-y; cursor: grab; }
.sc-stage.is-turning canvas, .sc-stage.is-turning { cursor: grabbing; user-select: none; }
.sc-turn { position: absolute; z-index: 20; right: calc(max(16px, 2.2vw) + 174px); bottom: 18px; display: inline-flex; background: rgb(var(--paper)); }
.sc-turn button { width: 46px; height: 46px; border: 1px solid rgb(var(--ink)); margin-left: -1px; font: 18px "JetBrains Mono", monospace; }
.sc-turn button:hover { background: rgb(var(--olive-fill)); color: #fff; }
@media (max-width: 899px) { .ob-work.is-objects .ob-switch { position: sticky; float: right; top: 76px; bottom: auto; right: 16px; } .ob-work.is-list .ob-list { padding-top: 70px; } }
'''
save()

load("design/objects/check3d.py")
rep('r["y"] - 160', 'r["y"] - 190')
rep('    g.locator(".sc-labels a", has_text="Meme").focus()', '''    g.wait_for_timeout(1500)
    c = L("Stolen"); g.mouse.move(700, 800); g.mouse.down(); g.mouse.move(430, 790, steps=10); g.wait_for_timeout(1500); g.screenshot(path=".next/s4.png"); g.mouse.up(); n = L("Stolen"); print("orbit moved bronze", round(n["x"] - c["x"]), g.url)
    g.locator(".sc-reset").click(); g.wait_for_timeout(1500); print("back", round(L("Stolen")["x"] - c["x"]))
    g.mouse.move(700, 500); g.mouse.wheel(0, 420); g.wait_for_timeout(1500); print("scroll over scene", g.evaluate("scrollY")); g.screenshot(path=".next/s5.png")
    g.evaluate("document.getElementById('about').scrollIntoView()"); g.wait_for_timeout(1500); print("page height", g.evaluate("document.body.scrollHeight")); g.evaluate("scrollTo(0,0)"); g.wait_for_timeout(1500)
    g.locator(".sc-labels a", has_text="Meme").focus()''')
save()
