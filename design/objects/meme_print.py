"""The Meme Ontology on the homepage: Doge printed from the browser, for the print taped to the wall.
Run from the repo root. The photo is the Know Your Meme thumbnail used in design/memo-proposals, without its caption."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC = "design/memo-proposals/assets/img/m-ironic-doge-memes.jpg"
OUT = "public/images/objects/meme-print.webp"
W, H = 512, 362  # A-paper, landscape
COMIC = "C:/Windows/Fonts/comic.ttf"
SANS = "C:/Windows/Fonts/arial.ttf"

photo = Image.open(SRC).convert("RGB").crop((66, 33, 420, 231))  # between the two caption lines
pw = W - 2 * 22
ph = round(pw * photo.height / photo.width)
photo = photo.resize((pw, ph), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
# an office printer: a little less contrast and saturation than the screen
photo = Image.blend(photo, Image.new("RGB", photo.size, (236, 232, 226)), 0.06)

paper = Image.new("RGB", (W, H), (246, 246, 243))
top = (H - ph) // 2
paper.paste(photo, (22, top))
d = ImageDraw.Draw(paper)

# the Doge words, in their colours, over the photo
def say(text, xy, size, rgb):
    d.text((22 + xy[0], top + xy[1]), text, font=ImageFont.truetype(COMIC, size), fill=rgb)

# scattered round the head the way Doge's words are, not one per corner; "wow" the loudest
say("wow", (104, 6), 50, (214, 32, 196))
say("very FRBR", (336, 8), 24, (40, 112, 255))
say("such ontology", (8, 104), 26, (28, 150, 44))
say("many triples", (246, 218), 29, (230, 60, 30))

# what the browser prints in the margins
small = ImageFont.truetype(SANS, 10)
d.text((22, top - 18), "Doge | Know Your Meme", font=small, fill=(120, 120, 124))
d.text((22, top + ph + 7), "https://knowyourmeme.com/memes/doge", font=small, fill=(120, 120, 124))
d.text((W - 22, top + ph + 7), "1/1", font=small, fill=(120, 120, 124), anchor="ra")

paper.save(OUT, quality=86, method=6)
print(OUT, paper.size)
