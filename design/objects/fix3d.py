import re, json
def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:80]); s = s.replace(a, b)
def save(): open(path, "w", encoding="utf-8").write(s)
T = "Collective Decision Making in Shared Spaces"
load("data/portfolio.json")
p = next(x for x in json.loads(s)["projects"] if x["id"] == "22"); print(p["title"], "|", p.get("short"), "|", p.get("summary"))
rep("Collective Decisions in Shared Spaces", T); rep("Thesis: shared spaces", T)
rep("My MSc thesis proposal: a shared room", "A shared room"); rep("My MSc thesis asks how", "This project asks how"); rep("The thesis follows research through design", "The project follows research through design")
json.loads(s); save()
load("pages/objects.js"); rep("Collective Decisions in Shared Spaces", T); rep("MSc thesis, in progress", "In progress"); save()
load("components/Scene3D/Props.js")
rep("The thesis: the light switch", "Collective Decision Making in Shared Spaces: the light switch")
i = s.index("      {/* a piece of the wall it belongs to */}"); j = s.index("      <group position={[0, 1.5, 0]}>", i); s = s[:i] + s[j:]
rep("<group position={[0, 1.5, 0]}>\n        <mesh geometry={body}", "<group position={[0, 3.1, 0]}>\n        <mesh geometry={body}")
rep("position={[-0.77, 0.42, 0.005]}", "position={[-0.77, 2.05, 0.005]}"); save()
load("components/Scene3D/index.js")
s = re.sub(r'  \{ id: "22",.*\n', '  { id: "22", p: [-2.9, -3.5], r: 0, s: 0.62, foot: [0, 0], up: 1.16, fixed: true, B: Switch, say: "Who decides about the light in a shared room? Press the switch." },\n', s)
rep("      nudge: (x, z) => {\n", "      nudge: (x, z) => {\n        if (t.fixed) return;\n")
rep("      far = true;\n", "      far = true;\n      if (t.fixed) return;\n")
rep("const born = useRef(-0.25", "const born = useRef(t.fixed ? 1 : -0.25")
rep("(hot && live && !lift.current ? 0.07 : 0)", "(hot && live && !t.fixed && !lift.current ? 0.07 : 0)")
rep("      if (far) {\n        api.current.dust", "      if (far && !t.fixed) {\n        api.current.dust")
rep(", -4, 3.3)", ", -2.8, 3.3)")
rep("        <Torch api", '''        {/* the back wall, with its skirting board */}
        <mesh position={[0, 6, -3.52]} receiveShadow raycast={() => null}>
          <planeGeometry args={[70, 12]} />
          <shadowMaterial opacity={0.22} />
        </mesh>
        <mesh position={[0, 0.16, -3.48]} receiveShadow castShadow>
          <boxGeometry args={[70, 0.32, 0.08]} />
          <meshStandardMaterial color="#eeeef2" roughness={0.9} />
        </mesh>
        <Torch api''')
rep("opens the thesis", "opens the project")
s = re.sub(r'(id: "11", p: \[)[^]]*', r"\g<1>-4.5, -0.5", s); s = re.sub(r'(id: "12", p: \[)[^]]*', r"\g<1>-2.5, 1.5", s); s = re.sub(r'(id: "18", p: \[)[^]]*', r"\g<1>2.45, 1.6", s); s = re.sub(r'(id: "14", p: \[)[^]]*', r"\g<1>2.95, -2.2", s)
save()
load("design/objects/check3d.py"); s = s.replace('L("Thesis")', 'L("Collective")'); save()
