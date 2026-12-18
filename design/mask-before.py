"""Unobravo, "Before" screenshots: placeholders for names, photos and answers.
The pixels are replaced, not blurred. Run once on the uncovered files."""
from PIL import Image, ImageDraw
D = "public/images/projects/unobravo/before-after/before-"

def person(im, box, bg, fg, round_=True):
    """a plain head and shoulders in place of the photo"""
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0; s = 4
    p = Image.new("RGB", (w * s, h * s), bg); d = ImageDraw.Draw(p); c = w * s / 2
    r = min(w, h) * s * .2; hy = h * s * .4
    d.ellipse((c - r, hy - r, c + r, hy + r), fill=fg); d.ellipse((c - r * 2.1, hy + r * 1.25, c + r * 2.1, hy + r * 5.5), fill=fg)
    m = Image.new("L", p.size, 0); md = ImageDraw.Draw(m)
    md.ellipse((0, 0, w * s - 1, h * s - 1), fill=255) if round_ else md.rounded_rectangle((0, 0, w * s - 1, h * s - 1), 10 * s, fill=255)
    im.paste(p.resize((w, h), Image.LANCZOS), (x0, y0), m.resize((w, h), Image.LANCZOS))

def bars(im, rows, bar, at=None):
    """text replaced by plain bars (x0, y0, x1, y1); the ground is rebuilt row by row from the clean pixels beside it"""
    for x0, y0, x1, y1 in rows:
        s = 4; a, b = at if isinstance(at, tuple) else (x0 - 4, x1 + 5)
        if at != "none":
            for y in range(y0 - 3, y1 + 4):
                p, q = im.getpixel((a, y)), im.getpixel((b, y))
                for x in range(x0 - 2, x1 + 3):
                    t = min(1, max(0, (x - a) / (b - a))) if b != a else 0
                    im.putpixel((x, y), tuple(round(u + (v - u) * t) for u, v in zip(p, q)))
        h = min(9, y1 - y0); y = (y0 + y1 - h) // 2; m = Image.new("L", ((x1 - x0) * s, h * s), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), h * s / 2, fill=255)
        im.paste(bar, (x0, y), m.resize((x1 - x0, h), Image.LANCZOS))

def run(k, f):
    im = Image.open(D + k + ".jpg").convert("RGB"); f(im); im.save(D + k + ".jpg", quality=92, subsampling=0)

G, F = (214, 203, 196), (176, 163, 155)  # ground and figure of the covers

def proposals(im):
    person(im, (40, 118, 256, 349), (226, 219, 214), (186, 174, 167), False); bars(im, [(92, 300, 204, 312), (76, 322, 220, 331)], (240, 236, 233), "none")
def booking(im):
    person(im, (93, 49, 202, 158), G, F); bars(im, [(80, 170, 216, 188)], F)
def home(im):
    person(im, (23, 470, 79, 526), G, F); bars(im, [(89, 463, 188, 479)], F); bars(im, [(167, 224, 200, 237)], (214, 180, 163), (276, 276))
def chat(im):
    person(im, (254, 42, 280, 68), G, F); person(im, (33, 146, 87, 201), G, F)
    bars(im, [(104, 47, 186, 62)], F); bars(im, [(95, 145, 175, 159)], F)
    bars(im, [(79, 408, 222, 420), (79, 424, 178, 436), (79, 462, 206, 474), (79, 478, 240, 490), (79, 494, 152, 506), (79, 532, 218, 544), (79, 548, 112, 557)], (255, 196, 168), (74, 258))

def question(im):
    bars(im, [(46, 447, 264, 458), (46, 463, 98, 474)], (158, 199, 184), (43, 269))

for k, f in (("question", question), ("proposals", proposals), ("booking", booking), ("home", home), ("chat", chat)): run(k, f)
