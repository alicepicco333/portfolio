p = "components/Scene3D/index.js"
s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, a; s = s.replace(a, b)
rep("const Wall = ({ live }) => {", "const Wall = ({ live, hot }) => {")
rep('  const tex = useClips([`${O}wall.mp4`, `${O}wall2.mp4`], live, "/images/projects/14-g2.jpg");\n', "  const tex = useHydra(live, hot);\n")
rep('''        <planeGeometry args={[W, H]} />
        <meshBasicMaterial key={tex ? tex.uuid : 0} map={tex} color={tex ? "#fff" : "#101512"} toneMapped={false} />
      </mesh>
''', '''        <planeGeometry args={[W, H]} />
        <meshBasicMaterial key={tex ? 1 : 0} map={tex ? tex.pic : null} color={tex ? "#fff" : "#0e0e10"} toneMapped={false} />
      </mesh>
      {tex && (
        <mesh position={[0, Y, 0.036]} raycast={() => null}>
          <planeGeometry args={[W, H]} />
          <meshBasicMaterial map={tex.code} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      )}
''')
rep('import { Hit, useBake } from "./bake";', 'import { Hit, useBake } from "./bake";\nimport { useHydra } from "./hydra";')
rep("        }, 60);\n      if (gap < (busy ? 13 : 30)) return;", "        }, 26);\n      if (gap < (busy ? 13 : 30)) return;")
open(p, "w", encoding="utf-8", newline="").write(s)
