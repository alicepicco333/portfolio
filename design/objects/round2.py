import re, subprocess, os
def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:90]); s = s.replace(a, b)
def sub(a, b):
    global s
    s, n = re.subn(a, b, s); assert n, a
def save(): open(path, "w", encoding="utf-8").write(s)
o = "public/images/objects/wall2.mp4"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-t", "6", "-i", o, "-vf", "fps=15,scale=320:240", "-c:v", "libx264", "-preset", "veryslow", "-pix_fmt", "yuv420p", "-crf", "38", "-movflags", "+faststart", o + ".t.mp4"], check=True); os.replace(o + ".t.mp4", o); print(os.path.getsize(o) // 1024, "KB")
load("components/Scene3D/index.js")
sub(r'(id: "11", p: \[)[^]]*', r"\g<1>-4.35, 0.15"); rep("s: 0.72, foot: [0, 1.25]", "s: 0.56, foot: [0, 1.0]")
sub(r'(id: "12", p: \[)[^]]*', r"\g<1>-1.7, 1.75"); rep("s: 0.72, foot: [0, 0.55], B: Memes", "s: 0.58, foot: [0, 0.5], B: Memes")
rep("1.75 + Math.sin", "1.5 + Math.sin"); rep("<group ref={g} position={[0, 1.75, 0]}>", "<group ref={g} position={[0, 1.5, 0]}>")
# the drop runs on the clock, so a slow computer skips frames instead of leaving things in the air
rep("born.current = Math.min(1, born.current + Math.min(dt, 0.08) * 2);", "if (!fell.current) fell.current = performance.now();\n      born.current = Math.min(1, -0.1 - THINGS.indexOf(t) * 0.07 + (performance.now() - fell.current) / 500);")
rep("  const vel = useRef(0);\n  const { camera", "  const vel = useRef(0);\n  const fell = useRef(0);\n  const { camera"); save()
load("components/Scene3D/Props.js")
rep("q.moveTo(-0.93, 0.02).lineTo(-0.96, 0.6).quadraticCurveTo(-0.9, 1.14, -0.3, 1.12).lineTo(0.5, 1.06).quadraticCurveTo(0.9, 1.0, 0.9, 0.5).lineTo(0.92, 0.02).closePath();", "q.moveTo(-0.8, 0.02).lineTo(-0.82, 0.55).quadraticCurveTo(-0.74, 0.98, -0.3, 1.0).lineTo(0.4, 0.95).quadraticCurveTo(0.74, 0.85, 0.76, 0.45).lineTo(0.78, 0.02).closePath();"); rep("depth: W - 0.12", "depth: W - 0.2"); rep("(W - 0.12) / 2", "(W - 0.2) / 2"); save()
load("design/objects/flats.py"); rep("html,body,.ob-page", "html,body,.br-page,.ob-page"); save()
load("design/objects/look.py"); s = s.replace('r["y"] - 45)', 'r["y"] - 60)'); save()
