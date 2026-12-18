"""record.js's frames as the loop on the phone (homepage and project page).

    py design/voertaal/loop.py            (from the repo root; needs ffmpeg)

The loop starts on the finished logo, held for a moment, runs to the last game, fades to white and draws the logo
again, so its first frame is also its still and the end runs into the start. 780 x 1688, 30 frames a second.
"""
import json
import os
import shutil
import subprocess
import sys
from PIL import Image, ImageChops

SRC, TMP = ".tmp-perf/voertaal/frames/", ".tmp-perf/voertaal/loop/"
OUT = "public/videos/23-phone-loop.mp4"
FPS, HOLD, FADE = 30, 0.8, 0.3
T = json.load(open(SRC + "times.json"))
t0 = T[0][1]
T = [(k, t - t0) for k, t in T]


def at(t):
    """the frame on screen at t"""
    k = T[0][0]
    for n, u in T:
        if u > t:
            break
        k = n
    return k


# the finished logo: the stillest moment between its drawing and its move to the top
small = {k: Image.open(SRC + k + ".jpg").convert("L").resize((200, 432)) for k, t in T if 0.6 < t < 1.6}
keys = [(k, t) for k, t in T if k in small]
ink = lambda k: sum(small[k].histogram()[:110])
full = max(ink(k) for k, t in keys if t < 1.0)
done = next(t for k, t in keys if ink(k) >= full * 0.995 and t > 0.7)
moves = next(t for k, t in keys if t > done and (ImageChops.difference(small[k], small[at(done)]).point(lambda v: 255 if v > 24 else 0).getbbox()))
start = moves - 0.02
end = T[-1][1]
print(f"logo finished at {done:.2f}s, moves at {moves:.2f}s, recording ends at {end:.2f}s")

shutil.rmtree(TMP, ignore_errors=True)
os.makedirs(TMP)
size = (780, 1688)
cache = {}


def frame(k):
    if k not in cache:
        cache.clear()
        cache[k] = Image.open(SRC + k + ".jpg").convert("RGB").resize(size, Image.LANCZOS)
    return cache[k]


n = 0


def put(im):
    global n
    im.save(f"{TMP}{n:05d}.png", compress_level=1)
    n += 1


first = frame(at(start))
first.save(".tmp-perf/voertaal/raw/home.png")
for _ in range(round(HOLD * FPS)):
    put(first)
for i in range(round((end - start) * FPS)):
    put(frame(at(start + i / FPS)))
last, white = frame(at(end)).copy(), Image.new("RGB", size, "white")
for i in range(1, round(FADE * FPS) + 1):
    put(Image.blend(last, white, i / round(FADE * FPS)))
for i in range(round(start * FPS)):
    put(frame(at(i / FPS)))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", TMP + "%05d.png", "-vf", "format=yuv420p", "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "25", "-movflags", "+faststart", "-an", OUT], check=True)
shutil.rmtree(TMP)
first.save("public/images/objects/voertaal-phone-poster.webp", quality=88, method=6)
first.save("public/images/projects/23-phone.jpg", quality=88, optimize=True, progressive=True)
print(OUT, n / FPS, "s", os.path.getsize(OUT) // 1024, "KB")
