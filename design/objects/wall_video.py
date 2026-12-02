"""Animated webp loop -> mp4 (video texture), and the bronze's relief map from its own shading."""
import os, subprocess, tempfile
from PIL import Image, ImageFilter, ImageSequence
im = Image.open("public/images/projects/14-loop43.webp"); d = tempfile.mkdtemp(); n = 0
dur = im.info.get("duration") or 80
for i, f in enumerate(ImageSequence.Iterator(im)):
    f.convert("RGB").save(f"{d}/{i:04d}.png"); n += 1
print(n, dur, im.size)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(1000 / dur), "-i", f"{d}/%04d.png", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "25", "-movflags", "+faststart", "public/images/objects/wall.mp4"], check=True)
b = Image.open("public/images/objects/bronze.webp").convert("RGBA")
g = Image.new("L", b.size, 0); g.paste(b.convert("L"), (0, 0), b.getchannel("A"))
e = b.getchannel("A").filter(ImageFilter.GaussianBlur(14))
px = [int(min(255, 0.45 * v + 0.55 * max(0, (a - 110) * 1.75))) for v, a in zip(g.filter(ImageFilter.GaussianBlur(2)).getdata(), e.getdata())]
g.putdata(px); g.save("public/images/objects/bronze-relief.png")
print(os.path.getsize("public/images/objects/wall.mp4"), b.size)
