import re, subprocess, os, tempfile
from PIL import Image, ImageSequence
def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:90]); s = s.replace(a, b)
def cut(a, b, new=""):
    global s
    i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]
def save(): open(path, "w", encoding="utf-8").write(s)
# second clip for the screen: the Glitching Materiality loop
im = Image.open("public/images/projects/5-loop-sm.webp"); d = tempfile.mkdtemp(); dur = im.info.get("duration") or 80
for i, f in enumerate(ImageSequence.Iterator(im)): f.convert("RGB").save(f"{d}/{i:04d}.png")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-stream_loop", "2", "-framerate", str(1000 / dur), "-i", f"{d}/%04d.png", "-vf", "scale=400:300:force_original_aspect_ratio=increase,crop=400:300", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "33", "-movflags", "+faststart", "public/images/objects/wall2.mp4"], check=True); print(os.path.getsize("public/images/objects/wall2.mp4") // 1024, "KB", im.size)

load("components/Scene3D/Props.js")
cut("// Teigetje & Woelrat: a clothing label", "// Rijksmuseum:", '''// Teigetje & Woelrat: a folded knit with the woven label that closes their site sewn on it
const YARN = ["#a53a22", "#14686f", "#1d1c1e", "#c9742c"];
export const Knit = ({ live, hot }) => {
  const lab = useRef();
  const invalidate = useThree((s) => s.invalidate);
  const knit = useMemo(() => {
    // one repeat of the stitches, in stripes of their colours
    const [x, t] = canvasTex(512, 1024);
    const sw = 32;
    const sh = 22;
    for (let r = 0; r * sh < 1024; r++) {
      const y = r * sh;
      const band = [0, 0, 0, 1, 1, 2, 3, 2, 1, 1, 0, 0][Math.floor((r / 47) * 12) % 12];
      x.fillStyle = "#17120f";
      x.fillRect(0, y, 512, sh);
      for (let c = 0; c * sw < 512; c++) {
        x.fillStyle = YARN[band];
        [-1, 1].forEach((k) => {
          x.beginPath();
          x.ellipse(c * sw + sw / 2 + k * 7, y + sh / 2, 6.4, 15, k * 0.5, 0, Math.PI * 2);
          x.fill();
        });
        x.strokeStyle = "rgba(255,255,255,0.14)";
        x.lineWidth = 2;
        [-1, 1].forEach((k) => {
          x.beginPath();
          x.moveTo(c * sw + sw / 2 + k * 3, y + sh + 1);
          x.lineTo(c * sw + sw / 2 + k * 11, y - 1);
          x.stroke();
        });
      }
    }
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }, []);
  const [lx, label] = useMemo(() => canvasTex(720, 410), []);
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=EB+Garamond:wght@500&display=swap&text=KnitedArTgjWolamsx%26%C2%AE%20";
    const paint = () => {
      lx.fillStyle = "#0b0b0c";
      lx.fillRect(0, 0, 720, 410);
      lx.fillStyle = "rgba(255,255,255,0.05)";
      for (let y = 0; y < 410; y += 6) lx.fillRect(0, y, 720, 2); // the weave
      lx.strokeStyle = "#fff";
      lx.lineWidth = 9;
      lx.strokeRect(36, 36, 648, 338);
      lx.fillStyle = "#0b0b0c";
      lx.fillRect(330, 20, 60, 34);
      lx.fillStyle = "#fff";
      lx.save();
      lx.translate(342, 8);
      lx.scale(0.3, 0.3);
      lx.fill(new Path2D(TULIP), "evenodd");
      lx.restore();
      lx.textAlign = "center";
      lx.font = '500 78px "EB Garamond", Georgia, serif';
      ["Knitted Art", "Teigetje & Woelrat®", "Amsterdam"].forEach((t, i) => lx.fillText(t, 360, 146 + i * 92, 610));
      label.needsUpdate = true;
      invalidate();
    };
    l.onload = () => document.fonts.load('500 78px "EB Garamond"', "Knit").then(paint, paint);
    document.head.appendChild(l);
    paint();
    return () => l.remove();
  }, [lx, label, invalidate]);
  const W = 2.7;
  const cloth = useMemo(() => {
    // the knit seen from the side: up the back, over the top in two soft folds, down the front
    const side = new THREE.CatmullRomCurve3([[-0.95, 0.02], [-1.0, 0.55], [-0.86, 1.05], [-0.4, 1.2], [0.15, 1.16], [0.62, 1.12], [0.92, 0.9], [0.96, 0.5], [1.0, 0.16], [1.18, 0.03], [1.5, 0.025]].map(([z, y]) => new THREE.Vector3(0, y, z)));
    const g = new THREE.PlaneGeometry(1, 1, 40, 72);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i);
      const k = 1 - uv.getY(i);
      side.getPointAt(k, v);
      const e = Math.abs(u - 0.5) * 2;
      const soft = Math.max(0, e - 0.86) / 0.14;
      const wave = Math.sin(u * 9 + k * 5) * 0.022 + Math.sin(u * 4.2 - k * 7) * 0.03;
      p.setXYZ(i, (u - 0.5) * W, Math.max(0.015, v.y * (1 - soft * soft * 0.12) + (v.y > 0.1 ? wave : 0)), v.z + (v.y > 0.1 ? wave * 1.2 : wave * 2));
      uv.setXY(i, u * 2.2, uv.getY(i) * 1.0);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const ends = useMemo(() => {
    const q = new THREE.Shape();
    q.moveTo(-0.93, 0.02).lineTo(-0.96, 0.6).quadraticCurveTo(-0.9, 1.14, -0.3, 1.12).lineTo(0.5, 1.06).quadraticCurveTo(0.9, 1.0, 0.9, 0.5).lineTo(0.92, 0.02).closePath();
    return new THREE.ExtrudeGeometry(q, { depth: W - 0.12, bevelEnabled: false }).rotateY(-Math.PI / 2).translate((W - 0.12) / 2, 0, 0);
  }, []);
  useFrame((_, dt) => {
    // pointed at, the label lifts off the knit along its sewn edge
    lab.current.rotation.x = ease(lab.current.rotation.x, hot && live ? -0.5 : -0.06, dt, 6);
  });
  return (
    <>
      <mesh geometry={cloth} castShadow receiveShadow>
        <meshStandardMaterial map={knit} bumpMap={knit} bumpScale={2} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={ends} castShadow raycast={() => null}>
        <meshStandardMaterial color="#6f2a1b" roughness={1} />
      </mesh>
      <group ref={lab} position={[0, 0.98, 1.0]}>
        <mesh position={[0, -0.41, 0.012]} castShadow>
          <boxGeometry args={[1.5, 0.855, 0.02]} />
          <meshStandardMaterial color="#0b0b0c" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.41, 0.0235]}>
          <planeGeometry args={[1.5, 0.855]} />
          <meshStandardMaterial map={label} roughness={0.85} />
        </mesh>
        {[-0.66, -0.4, -0.13, 0.13, 0.4, 0.66].map((x) => (
          <mesh key={x} position={[x, -0.015, 0.03]}>
            <boxGeometry args={[0.1, 0.022, 0.012]} />
            <meshBasicMaterial color="#f4f4f7" />
          </mesh>
        ))}
      </group>
    </>
  );
};

''')
s = s.replace("// Rijksmuseum:", 'const TULIP =\n  "M60 154C92 154 112 130 111 94C110 66 106 44 99 24C93 36 86 44 77 49C73 36 68 22 60 8C52 22 47 36 43 49C34 44 27 36 21 24C14 44 10 66 9 94C8 130 28 154 60 154ZM63 140C70 118 74 84 76 55C85 84 81 118 63 140ZM57 140C50 118 46 84 44 55C35 84 39 118 57 140Z";\n\n// Rijksmuseum:', 1)
cut("      <instancedMesh ref={dots}", "    </>"); cut("    CROWD.forEach((i) => {\n      const unhappy", "  });\n  return"); cut("  const tints = useMemo", "  const body = useMemo(() => new THREE.ExtrudeGeometry(roundRect(1.5"); rep("  const dots = useRef();\n  const body", "  const body") if "  const dots = useRef();\n  const body" in s else rep("  const dots = useRef();\n", "")
cut("// The thesis:", "export const Switch") if "// The thesis:" in s else cut("// Collective Decision Making in Shared Spaces: the light switch", "export const Switch", "// Collective Decision Making in Shared Spaces: the light switch of the room\n")
s = s.replace('const PALE = new THREE.Color("#9c9cff");\nconst AMBER = new THREE.Color("#f08a00");\n', ""); s = s.replace("useEffect, useLayoutEffect, useMemo", "useEffect, useMemo"); save()

load("components/Scene3D/index.js")
cut("// stickers stood up", "// One scale", '''// The Meme Ontology: a graph that floats over the table, with the stickers as its nodes. Edges turn with the graph;
// the stickers keep facing you
const NODES = [["troll", -1.05, 0.55, 0.15, 1.15], ["gusta", 0.95, 0.75, -0.25, 1.05], ["doge", 0.8, -0.75, 0.3, 0.95], ["pepe", -0.85, -0.7, -0.2, 1.05]];
const DOTS = [[0, 0.05, 0.1], [0.05, 1.15, 0.2], [-1.75, -0.1, -0.3], [1.7, -0.05, 0.2], [0, -1.15, -0.25]];
const AT = [...NODES.map((n) => [n[1], n[2], n[3]]), ...DOTS];
const EDGES = [[0, 4], [1, 4], [2, 4], [3, 4], [0, 5], [1, 5], [0, 6], [3, 6], [1, 7], [2, 7], [2, 8], [3, 8], [0, 3]];
const MemeNode = ({ name, size, turn }) => {
  const map = useTex(`${O}meme-${name}.webp`);
  const g = useRef();
  useFrame(() => {
    g.current.rotation.y = -turn.current;
  });
  const h = (size * map.image.height) / map.image.width;
  return (
    <group ref={g}>
      <mesh castShadow>
        <planeGeometry args={[size, h]} />
        <meshStandardMaterial map={map} alphaTest={0.45} side={THREE.DoubleSide} roughness={0.6} />
      </mesh>
    </group>
  );
};
const Memes = ({ live, hot }) => {
  const g = useRef();
  const net = useRef();
  const turn = useRef(0);
  useBake(net);
  const bars = useMemo(
    () =>
      EDGES.map(([a, b]) => {
        const p = new THREE.Vector3(...AT[a]);
        const q = new THREE.Vector3(...AT[b]);
        const d = q.clone().sub(p);
        return { at: p.clone().add(q).multiplyScalar(0.5), len: d.length(), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()) };
      }),
    []
  );
  useFrame(({ clock }, dt) => {
    const t = live ? clock.elapsedTime : 0;
    turn.current = ease(turn.current, live ? Math.sin(t * 0.45) * 0.4 + (hot ? 0.7 : 0) : 0.2, live ? dt : 1, 3);
    g.current.rotation.y = turn.current;
    g.current.position.y = 1.75 + Math.sin(t * 0.9) * 0.07;
  });
  return (
    <group ref={g} position={[0, 1.75, 0]}>
      <group ref={net}>
        {bars.map((b, i) => (
          <mesh key={i} position={b.at} quaternion={b.q}>
            <cylinderGeometry args={[0.022, 0.022, b.len, 8]} />
            <meshStandardMaterial color="#1a1aff" />
          </mesh>
        ))}
        {DOTS.map((d, i) => (
          <mesh key={i} position={d}>
            <sphereGeometry args={[i ? 0.1 : 0.15, 18, 14]} />
            <meshStandardMaterial color="#1a1aff" />
          </mesh>
        ))}
      </group>
      {NODES.map(([name, x, y, z, size]) => (
        <group key={name} position={[x, y, z + 0.05]}>
          <MemeNode name={name} size={size} turn={turn} />
        </group>
      ))}
      <Hit s={[3.6, 2.6, 1]} p={[0, 0, 0]} />
    </group>
  );
};

''')
rep('import { useBake }', 'import { Hit, useBake }'); rep("HaltePhone, Label,", "HaltePhone, Knit,"); rep("B: Label", "B: Knit")
rep("useClips([`${O}wall.mp4`]", "useClips([`${O}wall.mp4`, `${O}wall2.mp4`]")
rep('B: Wall, say: "I write the visuals live, while the music plays."', 'B: Wall, name: "Live coding", to: "/live-coding", say: "I write the visuals live, while people watch."')
rep('r: 0.3, s: 0.7, foot: [0, 0.55]', 'r: 0.26, s: 0.72, foot: [0, 1.25]'); rep("s: 0.85, foot: [0, 1.0], B: Memes", "s: 0.72, foot: [0, 0.55], B: Memes")
s = re.sub(r'(id: "11", p: \[)[^]]*', r"\g<1>-4.45, 0.3", s); s = re.sub(r'(id: "12", p: \[)[^]]*', r"\g<1>-2.0, 1.4", s)
rep("      router.push(`/projects/${id}`);\n      return;", "      router.push(url(id));\n      return;"); rep("router.push(`/projects/${id}`), 650", "router.push(url(id)), 650"); rep("  api.current.moved = ", "  const url = (id) => EVERY.find((t) => t.id === id).to || `/projects/${id}`;\n  api.current.moved = ")
rep("href={withBase(`/projects/${t.id}/`)}", "href={withBase(`${url(t.id)}/`)}"); rep("{short(projects.find((p) => p.id === t.id))}", "{t.name || short(projects.find((p) => p.id === t.id))}"); save()

load("pages/index.js")
rep('pic: "screen" }', 'pic: "screen", name: "Live coding", to: "/live-coding" }'); rep('memes: true }', 'pic: "memes" }'); rep("href={`/projects/${t.id}`}", "href={t.to || `/projects/${t.id}`}") if "href={`/projects/${t.id}`}" in s else None
rep("{short(p)}\n              {p.category", "{t.name || short(p)}\n              {p.category"); s = re.sub(r"  if \(t\.memes\)[^\n]*\n", "", s); save()
load("components/Verbs/index.js")
rep("          ))}\n        </ul>", '          ))}\n          {word === "playing" && (\n            <li>\n              <Link href="/live-coding">All live coding</Link>\n            </li>\n          )}\n        </ul>'); save()
load("components/Footer/index.js"); rep('          <Link href="/resume">cv</Link>', '          <Link href="/live-coding">live coding</Link>\n          <Link href="/resume">cv</Link>'); save()
open("styles/pages.css", "a", encoding="utf-8").write('''
.lc + .lc { margin-top: calc(var(--gap) * 0.6); }
.pj main .lc .pj-sec { padding-bottom: 40px; }
.pj main .pj-body > .lc-meta { font-size: 20px; } .lc-meta a { margin-left: 20px; font-weight: 600; text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 2px; } .lc-meta a:hover { color: rgb(var(--olive)); }
''')
load("design/objects/flats.py"); s = s.replace("portfolio/objects/?only", "portfolio/?only").replace('"22": "switch"}', '"22": "switch", "12": "memes"}').replace("wait_for_timeout(3500)", "wait_for_timeout(6000)"); save()
load("design/objects/pages.py"); s = re.sub(r"P = \[.*", 'P = ["live-coding/", "projects/14/", "projects/11/"]', s, count=1); s = s.replace("W = 115", "W = 400"); save()
