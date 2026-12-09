p = "components/Scene3D/Props.js"
s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, a[:80]; s = s.replace(a, b)
# the scarf in the site's colours: electric blue, near-black, grey and lilac
rep('const YARN = ["#a53a22", "#14686f", "#1d1c1e", "#c9742c"];', 'const YARN = ["#1a1aff", "#0e0e10", "#c9cbd6", "#8c8cff"];')
rep('      x.fillStyle = "#17120f";', '      x.fillStyle = "#07071a";')
rep('<meshStandardMaterial color="#6f2a1b" roughness={1} />', '<meshStandardMaterial color="#1313b8" roughness={1} />')
i = s.index("export const Switch = ")
j = s.index("// Archivio Luki Massa")
s = s[:i] + '''const PLATE_W = 1.25;
const PLATE_H = 1.75;
export const Switch = ({ live, hot, api }) => {
  const rocker = useRef();
  const led = useRef();
  const plate = useMemo(() => new THREE.ExtrudeGeometry(roundRect(PLATE_W, PLATE_H, 0.1), { depth: 0.06, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 12 }), []);
  const slot = useMemo(() => new THREE.ExtrudeGeometry(roundRect(0.7, 1.06, 0.08), { depth: 0.02, bevelEnabled: false, curveSegments: 10 }), []);
  const key = useMemo(() => new THREE.ExtrudeGeometry(roundRect(0.6, 0.96, 0.07), { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 10 }), []);
  // the printed front: a fine brushed grain, and on / off in the site's mono type
  const print = useMemo(() => {
    const [x, t] = canvasTex(500, 700);
    x.clearRect(0, 0, 500, 700);
    for (let y = 0; y < 700; y += 2) {
      x.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "40,42,52"},${0.03 + Math.random() * 0.05})`;
      x.fillRect(0, y, 500, 1);
    }
    x.fillStyle = "#0e0e10";
    x.font = '500 34px "JetBrains Mono", ui-monospace, monospace';
    x.textAlign = "center";
    x.fillText("on", 250, 112);
    x.fillText("off", 250, 622);
    t.needsUpdate = true;
    return t;
  }, []);
  const dark = useMemo(() => new THREE.Color("#3a3a44"), []);
  const glow = useMemo(() => new THREE.Color("#c9ccff"), []);
  useFrame((_, dt) => {
    const off = api.current.night > 0.5;
    const d = live ? dt : 1;
    rocker.current.rotation.x = ease(rocker.current.rotation.x, (off ? -1 : 1) * 0.16 * (hot ? 0.7 : 1), d, 18);
    // a small night light under the rocker, so the switch can be found in the dark
    led.current.color.lerpColors(dark, glow, Math.min(1, Math.max(0, (api.current.nightNow - 0.4) * 2.5)));
  });
  return (
    <group position={[0, 2.05, 0]}>
      <mesh geometry={plate} castShadow receiveShadow>
        <meshStandardMaterial color="#cdd0d8" roughness={0.38} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.0865]} raycast={() => null}>
        <planeGeometry args={[PLATE_W, PLATE_H]} />
        <meshStandardMaterial map={print} transparent roughness={0.38} metalness={0.25} depthWrite={false} />
      </mesh>
      <mesh geometry={slot} position={[0, 0.03, 0.08]}>
        <meshStandardMaterial color="#0e0e10" roughness={0.8} />
      </mesh>
      <group ref={rocker} position={[0, 0.03, 0.09]}>
        <mesh geometry={key} castShadow>
          <meshStandardMaterial color="#1a1aff" roughness={0.42} />
        </mesh>
      </group>
      <mesh position={[0, -0.58, 0.09]}>
        <circleGeometry args={[0.028, 20]} />
        <meshBasicMaterial ref={led} color="#3a3a44" toneMapped={false} />
      </mesh>
      {[0.73, -0.73].map((y) => (
        <group key={y} position={[0, y, 0.088]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.012, 20]} />
            <meshStandardMaterial color="#9a9ca6" roughness={0.3} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.007]} rotation={[0, 0, 0.6]}>
            <boxGeometry args={[0.07, 0.012, 0.004]} />
            <meshBasicMaterial color="#2b2c33" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

''' + s[j:]
open(p, "w", encoding="utf-8", newline="").write(s)
