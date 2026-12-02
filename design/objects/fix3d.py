def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:80]); s = s.replace(a, b)
def cut(a, b, new=""):
    global s
    i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]
def save(): open(path, "w", encoding="utf-8").write(s)

load("components/Scene3D/Props.js")
cut("// The thesis: a shared room", "// Archivio Luki Massa", '''// The thesis: the light switch of a shared room. Clicking it turns the light on or off for everyone; the dots are
// the people in the room, and some (amber) are uncomfortable either way. Never who.
const CROWD = Array.from({ length: 12 }, (_, i) => i);
export const Switch = ({ live, hot, api }) => {
  const rocker = useRef();
  const dots = useRef();
  const body = useMemo(() => new THREE.ExtrudeGeometry(roundRect(1.5, 1.5, 0.12), { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 12 }), []);
  const key = useMemo(() => new THREE.ExtrudeGeometry(roundRect(0.92, 0.92, 0.06), { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 10 }), []);
  useFrame((_, dt) => {
    const off = api.current.night > 0.5;
    const d = live ? dt : 1;
    rocker.current.rotation.x = ease(rocker.current.rotation.x, (off ? -1 : 1) * 0.13 * (hot ? 0.75 : 1), d, 18);
    dots.current.children.forEach((m, i) => {
      const unhappy = off ? i % 3 === 0 : i % 4 === 1;
      m.material.color.lerp(unhappy ? AMBER : off ? PALE : BLUE, Math.min(1, d * 6));
    });
  });
  return (
    <>
      {/* a piece of the wall it belongs to */}
      <mesh position={[0, 1.3, -0.14]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 2.6, 0.26]} />
        <meshStandardMaterial color="#ecedf0" roughness={0.95} />
      </mesh>
      <group position={[0, 1.5, 0]}>
        <mesh geometry={body} castShadow>
          <meshStandardMaterial color="#fbfbfc" roughness={0.35} />
        </mesh>
        <group ref={rocker} position={[0, 0, 0.08]}>
          <mesh geometry={key} castShadow>
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.28, 0.115]}>
            <boxGeometry args={[0.22, 0.035, 0.012]} />
            <meshBasicMaterial color="#1a1aff" toneMapped={false} />
          </mesh>
        </group>
      </group>
      <group ref={dots} position={[-0.77, 0.42, 0.005]}>
        {CROWD.map((i) => (
          <mesh key={i} position={[i * 0.14, 0, 0]}>
            <circleGeometry args={[0.048, 20]} />
            <meshBasicMaterial color="#1a1aff" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </>
  );
};

''')
rep('const DARK = "#2b292e";', 'const BLUE = new THREE.Color("#1a1aff");\nconst PALE = new THREE.Color("#9c9cff");\nconst AMBER = new THREE.Color("#f08a00");')
cut("// A lamp: click it", "// a ring of dust", '''// with the light off, a soft torch follows the pointer over the table
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);
export const Torch = ({ api, live }) => {
  const l = useRef();
  const hit = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ raycaster, camera, pointer }, dt) => {
    if (live) {
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(floor, hit)) {
        hit.set(Math.max(-6, Math.min(6, hit.x)), 2.3, Math.max(-3, Math.min(4, hit.z)) + 1);
        l.current.position.lerp(hit, Math.min(1, dt * 6));
      }
    }
    l.current.intensity = api.current.nightNow * 26;
  });
  return <pointLight ref={l} position={[0, 2.3, 2]} color="#ffdca0" distance={8} decay={1.8} />;
};

''')
save()

load("components/Scene3D/index.js")
rep("Label, Lamp, Room,", "Label, Switch, Torch,")
cut("// say: one line", "];", '''// One scale for the whole table (a phone is 2.3 high): s brings each thing to it. say: one line, shown with the
// name when you point at the thing
const THINGS = [
  { id: "14", p: [2.5, -2.6], r: -0.16, s: 1.1, foot: [0, 0], up: 3.5, B: Wall, say: "I write the visuals live, while the music plays." },
  { id: "22", p: [-2.6, -2.1], r: 0.14, s: 1, foot: [0, 0], up: 3.05, B: Switch, say: "Who decides about the light in a shared room? Press the switch." },
  { id: "11", p: [-4.55, -0.5], r: 0.3, s: 0.7, foot: [0, 0.55], B: Label, say: "I designed and built this Amsterdam label's website." },
  { id: "20", p: [-0.75, -0.45], r: 0.06, s: 0.72, foot: [0, 0.35], B: Phone, say: "Starting therapy online, made easier to understand." },
  { id: "17", p: [0.95, -0.45], r: -0.08, s: 0.84, foot: [0, 0.35], B: HaltePhone, say: "A museum hunt for teenagers who come as a group." },
  { id: "0", p: [4.75, -0.5], r: -0.25, s: 0.92, foot: [0, 0.65], B: Bronze, say: "Thirty looted objects, and how each one left home." },
  { id: "12", p: [-3.75, 1.85], r: 0.16, s: 0.82, foot: [0, 0.95], B: Memes, say: "5,000 memes, and how each one changes." },
  { id: "18", p: [3.0, 1.75], r: 0, s: 0.95, foot: [0, 1.45], B: Car, say: "It listens, and it stops when you make a fist." },
  { id: "13", p: [-0.7, 2.15], r: -0.08, s: 1.2, foot: [0, 1.3], B: Folder, say: "Decades of lesbian and feminist activism, described page by page." },
''')
rep("      <group ref={tilt}>\n        <Suspense", "      <group ref={tilt}>\n        <group scale={t.s}>\n        <Suspense")
rep("        </Suspense>\n      </group>", "        </Suspense>\n        </group>\n      </group>")
rep('    if (id === "lamp") {\n      setNight(api.current.night > 0.5 ? 0 : 1);\n      return;\n    }\n', "")
rep("      if (!far) api.current.open(t.id);", "      if (!far) api.current.press(t.id);")
rep("  const key = (e, id) => {", "  // the switch switches; everything else opens. Its name opens the thesis.\n  api.current.press = (id) => (id === \"22\" ? setNight(api.current.night > 0.5 ? 0 : 1) : api.current.open(id));\n  const key = (e, id) => {")
cut('            {t.id === "lamp" ? (', "            <a\n"); rep("            </a>\n            )}", "            </a>")
rep("        <Dust api", "        <Torch api={api} live={live} />\n        <Dust api")
rep("or turn off the sun.", "or turn off the light.")
rep("sky.current.intensity = 0.28 + day * 1.85;", "sky.current.intensity = 0.42 + day * 1.7;")
rep(" + w * 0.5 * day", ""); rep("    const w = a.window || 0;\n", "")
rep("const R = (12.6 + q.sc * 2) * far;", "const R = (11.3 + q.sc * 2) * far;"); rep("(4.9 + q.rise", "(5.0 + q.rise"); rep("1.35 - q.sc * 0.6", "1.0 - q.sc * 0.4")
save()
load("design/objects/check3d.py")
rep('("Thesis", 130), ', ''); rep('g.locator(".sc-labels button").click(); g.mouse.move(800, 600)', 'r = L("Thesis"); g.mouse.click(r["x"] + r["width"] / 2, r["y"] + 90); g.mouse.move(800, 600)'); rep("lamp click", "switch click")
rep('    for _ in range(6)', '    r = L("Thesis"); print("after switch", g.url); g.screenshot(path=".next/h2.png")\n    for _ in range(6)')
save()
