"""The pictures of de voertaal's project page, from shoot.js's shots of the public app (voertaal.netlify.app).

    py design/voertaal/make.py <raw folder>

The ground is the yellow of the app's logo: its block is a verb in second place, and verbs are yellow in the app.
The picture behind the homepage's list is the course map itself (course-map.json, read off the app): one row of
blocks for each unit's sentence, here on the app's near-black.
"""
import json
import os
import subprocess
import sys
from PIL import Image, ImageDraw

RAW = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
PROJ = os.path.join(ROOT, "public", "images", "projects")
LIST = os.path.join(ROOT, "public", "images", "list")
BLUE, INK = (156, 203, 255), (21, 22, 19)
GROUND = (255, 210, 63)
WORDS = {"verb": (255, 210, 63), "de": BLUE, "het": (255, 159, 133), "adj": (180, 224, 138), "adv": (214, 195, 255), "small": (226, 228, 224)}


def mask(size, r):
    m = Image.new("L", (size[0] * 4, size[1] * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size[0] * 4 - 1, size[1] * 4 - 1], radius=r * 4, fill=255)
    return m.resize(size, Image.LANCZOS)


def sheet(size, names, w, gap, ratio, r):
    """screens side by side, centred on the ground"""
    W, H = size
    im = Image.new("RGB", size, GROUND)
    h = round(w / ratio)
    x = (W - w * len(names) - gap * (len(names) - 1)) // 2
    y = (H - h) // 2
    for n in names:
        s = Image.open(os.path.join(RAW, n + ".png")).convert("RGB").resize((w, h), Image.LANCZOS)
        im.paste(s, (x, y), mask((w, h), r))
        x += w + gap
    return im


def save(im, name, q=86):
    p = os.path.join(PROJ, name)
    im.save(p, quality=q, optimize=True, progressive=True, subsampling=0)
    print(name, im.size, os.path.getsize(p) // 1024, "KB")


def course():
    W, H = 2400, 1500
    levels = json.load(open(os.path.join(HERE, "course-map.json")))
    rows = levels[2]  # B1, "Aan het werk"
    im = Image.new("RGB", (W * 2, H * 2), INK)
    d = ImageDraw.Draw(im)
    px, gap = 12, {0: 8, 1: 34, 2: 70}
    width = lambda r, u: sum(w[1] * u + (gap[w[2]] if i else 0) for i, w in enumerate(r))
    u = min((W - 160 - sum(gap[w[2]] for w in r[1:])) / sum(w[1] for w in r) for r in rows)
    step = H / len(rows)
    for k, r in enumerate(rows):
        x, y = 80, k * step + step * 0.24
        for i, (kind, n, start) in enumerate(r):
            x += gap[start] if i else 0
            d.rectangle([x * 2, y * 2, (x + n * u) * 2, (y + step * 0.52) * 2], fill=WORDS[kind])
            x += n * u
    return im.resize((W, H), Image.LANCZOS)


NARROW, PHONE = 320 / 692, 390 / 844
save(sheet((2600, 1800), ["home", "start", "b104"], 722, 98, NARROW, 82), "23-hl.jpg")
save(sheet((2400, 1688), ["goal", "rule", "words"], 680, 88, PHONE, 78), "23-s1.jpg")
save(sheet((2400, 1688), ["dehet", "zin1", "zin2"], 680, 88, PHONE, 78), "23-s2.jpg")
save(sheet((2400, 1560), ["wide1"], 2180, 0, 1440 / 900, 26), "23-s3.jpg")
c = course()
c.save(os.path.join(LIST, "23.webp"), "WEBP", quality=80, method=6)
c.resize((1600, 1000), Image.LANCZOS).save(os.path.join(LIST, "23-1600.webp"), "WEBP", quality=80, method=6)
# the lead loop: the same sheet at 2000 wide, the recording playing on its first phone
sheet((2000, 1384), ["home", "start", "b104"], 555, 75, NARROW, 63).save(os.path.join(RAW, "lead-ground.png"))
mask((555, 1200), 63).save(os.path.join(RAW, "lead-mask.png"))
VID = os.path.join(ROOT, "public", "videos")
PLAY = os.path.join(VID, "23-phone-loop.mp4")
long = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", PLAY], capture_output=True, text=True, check=True).stdout.strip()
still = lambda n: ["-loop", "1", "-framerate", "30", "-i", os.path.join(RAW, n)]
lay = "[1:v]scale=555:1200:flags=lanczos,setsar=1,format=gbrp[p];[2:v]format=gray[m];[p][m]alphamerge[pm];[0:v][pm]overlay=92:92,format=yuv420p"
subprocess.run(["ffmpeg", "-v", "error", "-y", *still("lead-ground.png"), "-i", PLAY, *still("lead-mask.png"), "-filter_complex", lay, "-t", long, "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "25", "-movflags", "+faststart", "-an", os.path.join(VID, "23-app-loop.mp4")], check=True)
print("23-app-loop.mp4", long, "s", os.path.getsize(os.path.join(VID, "23-app-loop.mp4")) // 1024, "KB")
