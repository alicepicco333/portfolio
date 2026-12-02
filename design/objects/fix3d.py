import os, glob
from PIL import Image
for f in glob.glob("public/images/objects/halte-*.webp"): os.remove(f)
for i in range(4):
    m = Image.open(f".next/fp{i:02d}.png").convert("RGB").crop((400, 60, 1100, 1340))
    box = m.convert("L").point(lambda v: 255 if v > 245 else 0).getbbox(); print(m.crop(box).size)
    c = m.crop(box)
    # the phone's rounded corners are black in the capture: the 3D phone rounds them itself
    px = c.load(); r = int(c.width * 0.17)
    for x in range(c.width):
        for y in list(range(r)) + list(range(c.height - r, c.height)):
            dx = r - x if x < r else x - (c.width - r); dy = r - y if y < r else y - (c.height - r)
            if dx > 0 and dy > 0 and dx * dx + dy * dy > (r * 0.9) ** 2: px[x, y] = (255, 255, 255)
    c.resize((585, 1266)).save(f"public/images/objects/rijks-{i + 1}.webp", quality=92)
p = "components/Scene3D/Props.js"; s = open(p, encoding="utf-8").read()
for a, b in (('["player", "host", "start"].map((n) => `/images/objects/halte-${n}.webp`)', '[1, 2, 3, 4].map((n) => `/images/objects/rijks-${n}.webp`)'),
             ("the halte prototype on a phone", "the group's Figma prototype on a phone"),
             ("s.at = (s.at + 1) % 3;", "s.at = (s.at + 1) % tex.length;"), ("tex[(s.at + 1) % 3]", "tex[(s.at + 1) % tex.length]")):
    assert a in s, a; s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
p = "design/objects/check3d.py"; s = open(p).read(); s = s.replace('r["y"] - 170', 'r["y"] - 125'); open(p, "w").write(s)
p = "components/Scene3D/index.js"; s = open(p, encoding="utf-8").read(); s = s.replace('id: "0", p: [4.85, -0.5]', 'id: "0", p: [4.9, -1.2]').replace('id: "18", p: [3.35, 1.75]', 'id: "18", p: [3.2, 1.85]').replace("up: 3.5, B: Wall", "up: 3.7, B: Wall"); open(p, "w", encoding="utf-8").write(s)
