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
load("components/Scene3D/index.js")
cut("const Wall = (", "// stickers stood up", '''// the live set: a projector on the table throws the visuals on a screen that stands on a tripod
const Dark = () => <meshStandardMaterial color="#2b292e" roughness={0.45} metalness={0.3} />;
const Wall = ({ live, hot }) => {
  const tex = useClips([`${O}wall.mp4`], live, "/images/projects/14-g2.jpg");
  const beam = useRef();
  const W = 3.2;
  const H = 2.4;
  const Y = 2.0;
  const PZ = 2.0;
  const PX = 0.5;
  // light from the lens to the four corners of the picture
  const cone = useMemo(() => {
    const L = [PX, 0.42, PZ - 0.3];
    const c = [[-W / 2, Y - H / 2, 0.06], [W / 2, Y - H / 2, 0.06], [W / 2, Y + H / 2, 0.06], [-W / 2, Y + H / 2, 0.06]];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(c.flatMap((p, i) => [...L, ...p, ...c[(i + 1) % 4]]), 3));
    return g;
  }, []);
  useFrame((_, dt) => {
    beam.current.opacity = ease(beam.current.opacity, hot ? 0.16 : 0.07, live ? dt : 1);
  });
  return (
    <group>
      <mesh position={[0, Y, 0]} castShadow>
        <boxGeometry args={[W + 0.16, H + 0.16, 0.05]} />
        <Dark />
      </mesh>
      <mesh position={[0, Y, 0.03]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial key={tex ? tex.uuid : 0} map={tex} color={tex ? "#fff" : "#101512"} toneMapped={false} />
      </mesh>
      <mesh position={[0, Y - H / 2 - 0.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, W + 0.3, 20]} />
        <Dark />
      </mesh>
      <mesh position={[0, 0.5, -0.08]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.8, 12]} />
        <Dark />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, 0, -0.08]} rotation={[0, Math.PI / 2 + (i * Math.PI * 2) / 3, 0]}>
          <mesh position={[0.36, 0.25, 0]} rotation={[0, 0, 0.98]} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.9, 10]} />
            <Dark />
          </mesh>
        </group>
      ))}
      <group position={[PX, 0, PZ]}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <boxGeometry args={[0.95, 0.4, 0.75]} />
          <meshStandardMaterial color="#f4f4f7" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[0.8, 0.12, 0.6]} />
          <Dark />
        </mesh>
        <mesh position={[0, 0.42, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.12, 28]} />
          <Dark />
        </mesh>
        <mesh position={[0.3, 0.505, 0.2]}>
          <boxGeometry args={[0.14, 0.015, 0.14]} />
          <meshBasicMaterial color="#1a1aff" toneMapped={false} />
        </mesh>
      </group>
      <mesh geometry={cone} raycast={() => null}>
        <meshBasicMaterial ref={beam} color="#dfe6ff" transparent opacity={0.07} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

''')
rep('p: [2.5, -2.6], r: -0.16, s: 1.1, foot: [0, 0], up: 3.5', 'p: [2.75, -2.7], r: -0.16, s: 1, foot: [0, 0], up: 3.5')
rep('id: "22", p: [-2.6, -2.1], r: 0.14, s: 1, foot: [0, 0], up: 3.05', 'id: "22", p: [-2.55, -0.6], r: 0.14, s: 0.5, foot: [0, 0.3]')
rep('id: "17", p: [0.95, -0.45]', 'id: "17", p: [0.85, -0.45]')
rep('"#c9a58f"', '"#8f91c4"')
rep("sun.current.color.setRGB(1, 1 - Math.min(1, n * 1.6) * 0.32, 1 - Math.min(1, n * 1.6) * 0.6);", "sun.current.color.setRGB(1 - Math.min(1, n * 1.6) * 0.45, 1 - Math.min(1, n * 1.6) * 0.42, 1);")
save()
load("components/Scene3D/Props.js"); rep('color="#ffdca0" distance={8}', 'color="#e6e8ff" distance={8}'); save()
load("styles/objects.css"); rep("linear-gradient(90deg, #fff, #ffc27a 50%, #15151d)", "linear-gradient(90deg, #d5d6db, #1a1aff 50%, #0e0e10)"); rep("box", "box") if "box" in s else None
save()
load("design/objects/check3d.py"); rep('r["y"] + 90)', 'r["y"] - 70)'); save()
