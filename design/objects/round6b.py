p = "components/Scene3D/Props.js"
s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, a[:80]; s = s.replace(a, b)
# scarf: blue, black, a middle blue and lilac (no near-white)
rep('const YARN = ["#1a1aff", "#0e0e10", "#c9cbd6", "#8c8cff"];', 'const YARN = ["#1a1aff", "#0e0e10", "#4b4fd6", "#8c8cff"];')
# switch: no screws, flatter rocker, the night light on the rocker's lower edge, labels with room
i = s.index('      {[0.73, -0.73].map((y) => (')
j = s.index("    </group>\n  );\n};\n\n// Archivio Luki Massa")
s = s[:i] + s[j:]
rep('''      <mesh position={[0, -0.58, 0.09]}>
        <circleGeometry args={[0.028, 20]} />
        <meshBasicMaterial ref={led} color="#3a3a44" toneMapped={false} />
      </mesh>
''', "")
rep('''        <mesh geometry={key} castShadow>
          <meshStandardMaterial color="#1a1aff" roughness={0.42} />
        </mesh>
      </group>''', '''        <mesh geometry={key} castShadow>
          <meshStandardMaterial color="#1a1aff" roughness={0.42} />
        </mesh>
        <mesh position={[0, -0.36, 0.088]}>
          <circleGeometry args={[0.03, 20]} />
          <meshBasicMaterial ref={led} color="#3a3a44" toneMapped={false} />
        </mesh>
      </group>''')
rep("roundRect(0.6, 0.96, 0.07), { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025", "roundRect(0.6, 0.96, 0.07), { depth: 0.04, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022")
rep('const dark = useMemo(() => new THREE.Color("#3a3a44"), []);', 'const dark = useMemo(() => new THREE.Color("#0d0d8a"), []);')
rep('x.fillText("on", 250, 112);', 'x.fillText("on", 250, 82);')
rep('x.fillText("off", 250, 622);', 'x.fillText("off", 250, 642);')
open(p, "w", encoding="utf-8", newline="").write(s)
