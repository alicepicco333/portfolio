"""The pictures behind the homepage's list, 2400 x 1500 each, from shoot.js's raw shots and the project images.

    py design/list-pictures/make.py <raw folder> [id ...]   (only those ids, when given)

Nothing is enlarged with smoothing unless it is a photo, and no picture carries text that would show behind the
titles. Line drawings on white (the folktales map, the bias matrix) are turned to white on black, since the list
lays its white text over them.
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageOps

RAW = sys.argv[1]
ONLY = sys.argv[2:]
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PROJ = os.path.join(ROOT, "public", "images", "projects")
OUT = os.path.join(ROOT, "public", "images", "list")
W, H = 2400, 1500
os.makedirs(OUT, exist_ok=True)
raw = lambda n: Image.open(os.path.join(RAW, n))
proj = lambda n: Image.open(os.path.join(PROJ, n)).convert("RGB")


def cover(im, fx=0.5, fy=0.5, size=(W, H)):
    return ImageOps.fit(im.convert("RGB"), size, Image.LANCZOS, centering=(fx, fy))


def contain(im, ground, height, cx, cy=0.5):
    """the whole drawing on its own ground, centred at cx, cy of the picture"""
    im = im.convert("RGB")
    im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    out = Image.new("RGB", (W, H), ground)
    out.paste(im, (round(W * cx - im.width / 2), round(H * cy - im.height / 2)))
    return out


def negative(im):
    """lightness turned round, hue kept: blue stays blue and red stays red"""
    h, s, v = im.convert("RGB").convert("HSV").split()
    r = ImageOps.invert(im.convert("RGB")).convert("HSV").split()
    return Image.merge("HSV", (h, r[1], r[2])).convert("RGB")


def lifted(im, gain):
    """a dark drawing made to stand out under the list's shade: its ground goes to near black, the rest up by gain"""
    g = im.getpixel((4, 4))
    bands = [b.point(lambda v, k=k: max(0, min(255, round((v - k) * gain + 14)))) for b, k in zip(im.split(), g)]
    return Image.merge("RGB", bands)


def barcode():
    """Luki Massa: the archive's 85 files side by side, each as wide as the units it holds, read off the plate"""
    plate = proj("13-v3-structure.jpg")
    strip = plate.crop((200, 358, 1335, 359))  # up to the traced path (blue), which then falls clear of the columns
    ink, blue, grey, gap = (14, 14, 16), (26, 26, 255), (85, 85, 94), (213, 214, 219)
    near = lambda c: min((ink, blue, grey, gap), key=lambda k: sum((a - b) ** 2 for a, b in zip(c, k)))
    row = Image.new("RGB", strip.size)
    for x in range(strip.width):
        row.putpixel((x, 0), near(strip.getpixel((x, 0))))
    return row.resize((W, H), Image.NEAREST)


def graph():
    """The Meme Ontology: the site's own figures as the nodes of a graph"""
    out = Image.new("RGB", (W, H), (14, 14, 16))
    at = {"troll": (1330, 330, 520), "megusta": (2060, 420, 470), "doge": (2080, 1150, 520), "pepe": (1390, 1130, 560),
          "wojak": (330, 1130, 470), "meme-man": (560, 330, 420)}
    links = [("troll", "megusta"), ("troll", "pepe"), ("megusta", "doge"), ("pepe", "doge"), ("wojak", "pepe"),
             ("meme-man", "troll"), ("meme-man", "wojak"), ("troll", "doge")]
    d = ImageDraw.Draw(out)
    for p, q in links:
        d.line([at[p][:2], at[q][:2]], fill=(120, 120, 255), width=7)
    for n, (x, y, w) in at.items():
        im = raw(f"12-{n}.webp").convert("RGBA")
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        out.paste(im, (x - im.width // 2, y - im.height // 2), im)
    return out


def mystery():
    """Rijksmuseum group hunt: a painting that appears one tile per stop, 3 by 3, hidden tiles in the app's purple (#cd5ef5) with its ink (#170f1e) for the lines,
    as in the rijkshunt look of December 2026.
    Johannes Vermeer, Woman Reading a Letter, c. 1663, Rijksmuseum, public domain (dl/vermeer.jpg, from Wikimedia Commons:
    File:Vermeer,_Johannes_-_Woman_reading_a_letter_-_ca._1662-1663.jpg)"""
    im = raw("dl/vermeer.jpg").convert("RGB")
    w = im.width
    top = round(im.height * 0.17)
    im = im.crop((0, top, w, top + round(w * H / W))).resize((W, H), Image.LANCZOS)
    found = {1, 2, 4, 5, 8}  # five of nine
    d = ImageDraw.Draw(im)
    for i in range(9):
        x, y = i % 3 * 800, i // 3 * 500
        if i not in found:
            d.rectangle([x, y, x + 800, y + 500], fill=(205, 94, 245))
    for x in (800, 1600):
        d.line([x, 0, x, H], fill=(23, 15, 30), width=16)
    for y in (500, 1000):
        d.line([0, y, W, y], fill=(23, 15, 30), width=16)
    return im


JOBS = {
    "18": lambda: cover(raw("18.png")),  # the wiring diagram: the project page's 3D model alone (shoot.js)
    "22": lambda: cover(raw("22.png")),
    "17": mystery,
    "13": barcode,
    "0": lambda: cover(raw("0.png")),
    "12": graph,
    "11": lambda: cover(raw("11-1.jpg"), 0.5, 0.3),
    "14": lambda: cover(proj("14-hl.jpg"), 0.5, 0.35),
    "10": lambda: cover(proj("10.jpg")),
    "5": lambda: cover(proj("5-card-v3.jpg")),
    "15": lambda: contain(lifted(raw("15.png").convert("RGB"), 4.4), (14, 14, 14), 1620, 0.68),
    "3": lambda: contain(raw("3.png"), raw("3.png").convert("RGB").getpixel((4, 4)), 1250, 0.5, 0.52),
    "1": lambda: contain(negative(raw("1.png")).filter(ImageFilter.MaxFilter(3)), (0, 0, 0), 1460, 0.7),
    "21": lambda: cover(raw("21.png")),
    "2": lambda: cover(negative(raw("2.png"))),
}
for k, f in JOBS.items():
    if ONLY and k not in ONLY:
        continue
    im = f()
    p = os.path.join(OUT, k + ".webp")
    im.save(p, "WEBP", quality=76, method=6)
    small = os.path.join(OUT, k + "-1600.webp")
    im.resize((1600, 1000), Image.LANCZOS).save(small, "WEBP", quality=74, method=6)
    print(k, im.size, os.path.getsize(p) // 1024, "KB, small", os.path.getsize(small) // 1024, "KB")
