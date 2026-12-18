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
    """rijkshunt: the mystery painting as the app draws it (player board, December 2026): a white card with an ink outline
    on the team purple, nine rounded tiles in the painting's proportions, four found, the last one ringed in yellow
    inside an ink outline. No words. A close-up: the card is drawn large and cut by the frame, the newest tile at the right
    of centre (under the team and status columns), so it reads as a detail of the game and never as a grey panel behind
    the titles once the list's shade is over it. The app's white card and pale tiles turned a flat mid-grey under the
    shade, so here the card and the hidden tiles are a lighter step of the team purple.
    Johannes Vermeer, Woman Reading a Letter, c. 1663, Rijksmuseum, public domain (dl/vermeer.jpg, from Wikimedia Commons:
    File:Vermeer,_Johannes_-_Woman_reading_a_letter_-_ca._1662-1663.jpg)"""
    PURPLE, INK, PALE, YELLOW = (205, 94, 245), (23, 15, 30), (220, 142, 248), (255, 224, 61)  # team purple #CD5EF5 (the app's tokens.css)
    s = 4.6  # the app's 2x pixels to these: a close-up
    pad, gap, th = round(18 * s), round(10 * s), round(155 * s)
    paint = raw("dl/vermeer.jpg").convert("RGB")
    tw = round(th * paint.width / paint.height)
    cw, ch = 2 * pad + 3 * tw + 2 * gap, 2 * pad + 3 * th + 2 * gap
    paint = paint.resize((3 * tw + 2 * gap, 3 * th + 2 * gap), Image.LANCZOS)
    im = Image.new("RGB", (W, H), PURPLE)
    d = ImageDraw.Draw(im)
    # the newest tile (the middle one) is centred at 70% across and halfway down
    x0, y0 = round(W * 0.70 - pad - tw - gap - tw / 2), round(H / 2 - pad - th - gap - th / 2)
    d.rounded_rectangle([x0, y0, x0 + cw, y0 + ch], radius=round(24 * s), fill=PURPLE, outline=INK, width=round(4 * s))
    found, last = {1, 3, 4, 7}, 4
    for i in range(9):
        cx, cy = i % 3 * (tw + gap), i // 3 * (th + gap)
        x, y = x0 + pad + cx, y0 + pad + cy
        r = round(10 * s)
        if i not in found:
            d.rounded_rectangle([x, y, x + tw, y + th], radius=r, fill=PALE)
            continue
        if i == last:
            o, yl = round(4 * s), round(6 * s)
            d.rounded_rectangle([x - o, y - o, x + tw + o, y + th + o], radius=r + o, fill=INK)
            d.rounded_rectangle([x, y, x + tw, y + th], radius=r, fill=YELLOW)
            x, y, w, h, r = x + yl, y + yl, tw - 2 * yl, th - 2 * yl, max(r - yl, 4)
            tile = paint.crop((cx + yl, cy + yl, cx + tw - yl, cy + th - yl))
        else:
            w, h = tw, th
            tile = paint.crop((cx, cy, cx + tw, cy + th))
        mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=r, fill=255)
        im.paste(tile, (x, y), mask)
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
