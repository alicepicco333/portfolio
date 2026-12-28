"""The Meme Ontology on the homepage wall: a poster of the meme graph, printed with a plain white margin and taped over
the name. The same graph as the list picture (design/list-pictures/make.py): the six figures of the site's hero joined
by blue lines on near-black, recomposed for a 16:9 sheet (low enough to stay clear of the menu on short screens). Meme
Man keeps only his head: his suit and hands are a photo of a person. No words: the label names it.

    py design/objects/meme_poster.py <raw folder>

<raw folder> holds 12-*.webp from `node design/list-pictures/shoot.js <raw folder> 12` (the site's own cut-outs).
Writes public/images/objects/meme-poster.webp (1024 x 576).
"""
import os
import sys
from PIL import Image, ImageDraw

RAW = sys.argv[1]
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "images", "objects", "meme-poster.webp")
W, H = 1024, 576
M = 24  # the printer's white margin
PAPER, INK, LINE = (244, 244, 241), (14, 14, 16), (120, 120, 255)


def figure(name):
    im = Image.open(os.path.join(RAW, f"12-{name}.webp")).convert("RGBA")
    if name == "meme-man":
        # the head only, down to the neck, which fades out before the collar
        im = im.crop((60, 0, 250, 180))
        fade = Image.linear_gradient("L").rotate(180).resize(im.size).point(lambda v: 255 if v > 30 else v * 8)
        im.putalpha(Image.composite(im.getchannel("A"), Image.new("L", im.size, 0), fade))
    return im


# where each figure sits on the printed field (its centre and width), and who is linked to whom, as in the list picture
AT = {"meme-man": (215, 122, 135), "troll": (535, 116, 200), "megusta": (850, 140, 166), "wojak": (172, 368, 172),
      "pepe": (560, 395, 206), "doge": (852, 400, 188)}
LINKS = [("troll", "megusta"), ("troll", "pepe"), ("megusta", "doge"), ("pepe", "doge"), ("wojak", "pepe"),
         ("meme-man", "troll"), ("meme-man", "wojak"), ("troll", "doge")]

sheet = Image.new("RGB", (W, H), PAPER)
field = Image.new("RGB", (W - 2 * M, H - 2 * M), INK)
d = ImageDraw.Draw(field)
for p, q in LINKS:
    d.line([AT[p][:2], AT[q][:2]], fill=LINE, width=7)
for n, (x, y, w) in AT.items():
    im = figure(n)
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    field.paste(im, (x - im.width // 2, y - im.height // 2), im)
sheet.paste(field, (M, M))
sheet.save(OUT, "WEBP", quality=82, method=6)
print(OUT, os.path.getsize(OUT), "bytes")
