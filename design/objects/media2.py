import json, os, subprocess
from PIL import Image
D = "C:/Users/awlic/Downloads/"
T = "design/objects/_media/"
os.makedirs(T, exist_ok=True)
def vhash(f):
    # hash of the decoded pictures of the first 2 seconds: equal means the same video
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", D + f, "-t", "2", "-an", "-f", "md5", "-"], capture_output=True, text=True)
    return r.stdout.strip()[-10:]
def info(f):
    j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", D + f], capture_output=True, text=True).stdout)
    v = [s for s in j["streams"] if s["codec_type"] == "video"][0]
    return v["width"], v["height"], (v.get("side_data_list") or [{}])[0].get("rotation", 0), round(float(j["format"]["duration"]), 1)
old = ["Video.mov", "Video_1.mov", "Video_2.mov", "Video_3.mov", "Video_4.mov"]
new = ["Video_3(1).mov", "Video_2(1).mov", "Video_1(2).mov", "Video_1(1).mov"]
H = {f: vhash(f) for f in old + new}
for f in new:
    same = [o for o in old if H[o] == H[f]]
    print(f, info(f), "same as", same or "nothing: NEW")
fresh = [f for f in new if not any(H[o] == H[f] for o in old)]
sheet = Image.new("RGB", (1500, 160 * max(1, len(fresh)) + 330), "white")
for r, v in enumerate(fresh):
    dur = info(v)[3]
    for c in range(6):
        out = f"{T}n{r}-{c}.jpg"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(dur * (c + 0.5) / 6), "-i", D + v, "-frames:v", "1", "-vf", "scale=-2:150", out])
        im = Image.open(out).convert("RGB"); im.thumbnail((245, 150)); sheet.paste(im, (c * 250, r * 160))
im = Image.open(D + "image0(2).jpeg"); print("image0(2).jpeg", im.size)
im = im.convert("RGB"); im.thumbnail((440, 320)); sheet.paste(im, (0, 160 * max(1, len(fresh)) + 5))
sheet.save(T + "new.png")
