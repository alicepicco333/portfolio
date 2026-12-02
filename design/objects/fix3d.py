p = "components/Scene3D/index.js"; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, a[:60]
    s = s.replace(a, b)
# rover: the model may carry a skeleton, which a plain clone breaks
rep("const s = gltf.scene.clone(true);", "const s = gltf.scene;\n    s.position.set(0, 0, 0);\n    s.updateMatrixWorld(true);")
rep("if (m.isMesh) m.castShadow = true;", "if (m.isMesh) {\n        m.castShadow = true;\n        m.frustumCulled = false;\n      }")
rep("const b = new THREE.Box3().setFromObject(s);", "s.parent?.remove(s);\n    s.updateMatrixWorld(true);\n    const b = new THREE.Box3().setFromObject(s);")
# phone body: a rounded slab
rep('import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";\n', "")
a = s.index("  const body = useMemo(() => new RoundedBox"); b = s.index("  useFrame((_, dt) => {\n    g.current.rotation.y = ease(g.current.rotation.y, hot && live ? 0.32")
s = s[:a] + '''  const round = (w, h, r) => {
    const q = new THREE.Shape();
    const x = w / 2;
    const y = h / 2;
    q.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
    q.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
    return q;
  };
  const body = useMemo(() => new THREE.ExtrudeGeometry(round(W + 0.1, H + 0.1, 0.27), { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.06), [W]);
  const screen = useMemo(() => {
    const geo = new THREE.ShapeGeometry(round(W, H, 0.23), 14);
    const p = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
    return geo;
  }, [W]);
''' + s[b:]
rep("position={[0, 0, 0.104]}", "position={[0, 0, 0.074]}")
# labels lie at the foot of each thing
a = s.index("const THINGS = ["); b = s.index("];", a)
s = s[:a] + '''const THINGS = [
  { id: "14", p: [3.2, -2.7], r: -0.2, foot: [0, 0.75], B: Wall },
  { id: "17", p: [-2.35, -2.9], r: 0.16, foot: [0, 0.3], B: Poster },
  { id: "11", p: [-4.75, -0.6], r: 0.35, foot: [0, 0.65], B: Tag },
  { id: "20", p: [0.15, 0.1], r: 0, foot: [0, 0.35], B: Phone },
  { id: "0", p: [5.1, 0.2], r: -0.2, foot: [0, 0.7], B: Bronze },
  { id: "12", p: [-2.3, 0.55], r: 0.1, foot: [0, 1.0], B: Memes },
  { id: "18", p: [2.6, 1.5], r: 0, foot: [0, 1.5], B: Rover },
  { id: "13", p: [-3.7, 2.75], r: 0.2, foot: [0, 1.0], B: Record },
  { id: "22", p: [-0.15, 2.7], r: -0.1, foot: [0, 0.6], B: Card },
''' + s[b:]
rep("// p: place on the surface; r: turn; top: label height; B: what is drawn", "// p: place on the surface; r: turn; foot: where its label lies, from its place; B: what is drawn")
rep("v.set(o.position.x, t.top + o.position.y, o.position.z).project(camera);", "v.set(o.position.x + t.foot[0], 0, o.position.z + t.foot[1]).project(camera);")
rep("translate(-50%, -100%)`", "translate(-50%, 0)`")
rep("        shadows\n", "        shadows\n        flat\n")
rep("dark ? 0.9 : 1.7", "dark ? 1.3 : 2.1"); rep("dark ? 2 : 2.5", "dark ? 2 : 2.2")
rep("4.7 + pointer.y * 0.75 : 4.7) * far, 13 * far", "4.9 + pointer.y * 0.75 : 4.9) * far, 12.6 * far")
rep("live ? pointer.x * 0.25 : 0, 1.0, 0", "live ? pointer.x * 0.25 : 0, 1.35, 0")
open(p, "w", encoding="utf-8").write(s)
p = "styles/objects.css"; s = open(p, encoding="utf-8").read()
rep(".sc-say { position: absolute; left: max(16px, 2.2vw); bottom: 20px; width: 330px; margin: 0; font-size: 25px;", ".sc-say { position: absolute; left: max(16px, 2.2vw); top: 18px; width: min(640px, 60%); margin: 0; font-size: clamp(24px, 2.3vw, 36px);")
open(p, "w", encoding="utf-8").write(s)
p = "design/objects/check3d.py"; s = open(p).read()
rep('y = r["x"] + r["width"] / 2, r["y"] + 110', 'y = r["x"] + r["width"] / 2, r["y"] - 70')
open(p, "w").write(s)
