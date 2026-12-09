import os, re, subprocess
from PIL import Image, ImageOps
D = "C:/Users/awlic/Downloads/"
O = "public/images/projects/opc/"
# the projection video: silent, 15 s loop, like the others
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", D + "Video_1(1).mov", "-t", "15", "-an", "-vf", "fps=24", "-c:v", "libx264", "-preset", "veryslow", "-crf", "32", "-pix_fmt", "yuv420p", "-movflags", "+faststart", O + "opc-5.mp4"], check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "2", "-i", O + "opc-5.mp4", "-frames:v", "1", O + "opc-5.png"], check=True)
Image.open(O + "opc-5.png").save(O + "opc-5.webp", quality=82); os.remove(O + "opc-5.png")
print("opc-5", os.path.getsize(O + "opc-5.mp4") // 1024, "KB")
# the sharp photo, cut to 16:9 around the laptop and hands, saved without its camera data
im = ImageOps.exif_transpose(Image.open(D + "image0(2).jpeg")).convert("RGB")
print("photo", im.size)
w, h = im.size
ch = round(w * 9 / 16)
top = min(max(0, round(h * 0.066)), h - ch)
im = im.crop((0, top, w, top + ch))
im.save(O + "opc-photo.webp", quality=80)
im.resize((1000, round(1000 * ch / w)), Image.LANCZOS).save(O + "opc-photo-1000.webp", quality=80)
print("photo", im.size, os.path.getsize(O + "opc-photo.webp") // 1024, "KB", os.path.getsize(O + "opc-photo-1000.webp") // 1024, "KB")
os.remove(O + "opc-photo-yellow.webp")

p = "pages/live-coding.js"
s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, a; s = s.replace(a, b)
rep('''  embed: null,
  image: null,''', '''  embed: null,
  image: "/images/projects/opc/opc-photo.webp",
  small: "/images/projects/opc/opc-photo-1000.webp",
  imageAlt: "Hands on the laptop keyboard, yellow swirls on the screen",''')
s, n = re.subn(r'\n\s*\{\s*src: "opc-photo-yellow\.webp",[^}]*\},', "", s); assert n == 1
s, n = re.subn(r'(\n(\s*)\{\s*src: "opc-2\.mp4",[^}]*\},)', r'\1\n\2{ src: "opc-5.mp4", alt: "The visuals projected large in a dark room" },', s); assert n == 1
i = s.index("          {p.media && (")
j = s.index("          {(p.embed || p.image) && (")
grid = s[i:j]
s = s[:i] + s[j:]
k = s.index("            </figure>\n          )}\n") + len("            </figure>\n          )}\n")
s = s[:k] + grid + s[k:]
rep('''                <img src={withBase(p.image)} alt="" loading="lazy" />''', '''                <img
                  src={withBase(p.image)}
                  srcSet={p.small ? `${withBase(p.small)} 1000w, ${withBase(p.image)} 2016w` : undefined}
                  sizes={p.small ? "100vw" : undefined}
                  alt={p.imageAlt || ""}
                  loading="lazy"
                />''')
open(p, "w", encoding="utf-8", newline="").write(s)
