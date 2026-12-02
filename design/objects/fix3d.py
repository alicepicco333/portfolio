p = "components/Scene3D/index.js"; s = open(p, encoding="utf-8").read()
def cut(a, b, new=""):
    global s
    i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]
cut("      <group position={[PX, 0, PZ]}>", "    </group>\n  );\n};\n\n// stickers")
cut("  // light from the lens", "  return (\n    <group>\n      <mesh position={[0, Y, 0]}")
for a, b in (("  const beam = useRef();\n", ""), ("  const PZ = 2.0;\n  const PX = -0.45;\n", ""), ("const Wall = ({ live, hot }) =>", "const Wall = ({ live }) =>"),
             ("// the live set: a projector on the table throws the visuals on a screen that stands on a tripod", "// the live set, on a screen that stands on a tripod"),
             ('id: "18", p: [3.2, 1.85]', 'id: "18", p: [2.55, 1.7]')):
    assert a in s, a; s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
