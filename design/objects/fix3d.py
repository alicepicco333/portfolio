import re
p = "components/Scene3D/index.js"; s = open(p, encoding="utf-8").read()
s, n = re.subn(r'  \{ id: "13",.*\n', "", s); assert n == 1
for i, pos in {"14": "2.95, -2.4", "22": "-2.6, -0.75", "11": "-4.35, -0.75", "20": "-0.85, -0.45", "17": "0.8, -0.45", "0": "4.75, -0.6", "12": "-2.5, 1.75", "18": "2.0, 1.75"}.items():
    s, n = re.subn(r'(id: "%s", p: \[)[^\]]*' % i, r"\g<1>" + pos, s); assert n == 1, i
s = s.replace('s: 0.82, foot: [0, 0.95], B: Memes', 's: 0.95, foot: [0, 1.1], B: Memes').replace("Folder, HaltePhone", "HaltePhone")
a = "{short(projects.find((p) => p.id === t.id))}"; assert a in s
s = s.replace(a, a + '\n              {projects.find((p) => p.id === t.id).category === "Work in Progress" && <em>in progress</em>}')
open(p, "w", encoding="utf-8").write(s)
open("styles/objects.css", "a").write('\n.sc-labels em { display: block; font: 13px "JetBrains Mono", monospace; letter-spacing: 0; }\n')
p = "design/objects/check3d.py"; s = open(p).read(); s = s.replace('("Luki", -90), ', ''); open(p, "w").write(s)
