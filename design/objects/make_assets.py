"""Cut-outs for the objects homepage. Run from the repo root, with the repo's public/ served on :3011."""
import os, io, base64
from PIL import Image, ImageDraw, ImageFilter
from playwright.sync_api import sync_playwright
P = "public/images/projects/"; O = "public/images/objects/"
os.makedirs(O, exist_ok=True)

# Benin bronze: lavender scan on near-black; flood the ground from the corner
m = Image.open(P + "0-g4-v5.jpg").convert("RGB").crop((300, 205, 590, 790))
mask = Image.new("L", m.size, 255)
t = m.copy(); ImageDraw.floodfill(t, (2, 2), (255, 0, 255), thresh=42)
mask.putdata([0 if p == (255, 0, 255) else 255 for p in t.getdata()])
m.putalpha(mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7)))
m = m.crop(m.getchannel("A").point(lambda v: 255 if v > 90 else 0).getbbox()); m.save(O + "bronze.webp", quality=88)

# meme faces: drawings on the beige page
s = Image.open(P + "12-card-v4.jpg").convert("RGB"); print(s.size)
for name, box in {"troll": (20, 215, 172, 350), "gusta": (1030, 165, 1180, 312), "pepe": (122, 745, 302, 866), "doge": (960, 755, 1082, 866)}.items():
    c = s.crop(box); t = c.copy()
    for xy in [(1, 1), (c.width - 2, 1), (1, c.height // 2), (c.width - 2, c.height // 2), (c.width // 2, 1), (1, c.height - 2), (c.width - 2, c.height - 2)]:
        if t.getpixel(xy) != (255, 0, 255) and min(c.getpixel(xy)) > 225: ImageDraw.floodfill(t, xy, (255, 0, 255), thresh=34)
    k = Image.new("L", c.size); k.putdata([0 if p == (255, 0, 255) else 255 for p in t.getdata()])
    cx = [(x, y) for y in range(k.height // 2, k.height) for x in range(k.width // 2, k.width) if k.getpixel((x, y))][0]; ImageDraw.floodfill(k, cx, 128); k = k.point(lambda v: 255 if v == 128 else 0)
    # white sticker edge
    pad = 12; big = Image.new("L", (c.width + 2 * pad, c.height + 2 * pad)); big.paste(k, (pad, pad))
    edge = big.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1))
    out = Image.new("RGBA", big.size, (255, 255, 255, 0)); out.paste((255, 255, 255, 255), (0, 0), edge); out.paste(c, (pad, pad), k)
    out.save(O + f"meme-{name}.webp", quality=90)

# the coat, for the swing tag
Image.open(P + "11-v2-g1.jpg").convert("RGB").crop((725, 222, 1025, 621)).save(O + "coat.webp", quality=88)
Image.open(P + "17-g3.jpg").convert("RGB").save(O + "poster.webp", quality=84)
Image.open(P + "13-v3-code.jpg").convert("RGB").crop((36, 130, 1404, 1040)).save(O + "record.webp", quality=84)

# rover turntable: 36 views in one sheet (9 x 4)
HTML = """<!doctype html><body style="margin:0;background:transparent"><script type="importmap">{"imports":{"three":"/sim/junior/vendor/three.module.js"}}</script>
<script type="module">
import * as T from 'three'; import {GLTFLoader} from '/sim/junior/vendor/GLTFLoader.js'; import {MeshoptDecoder} from '/sim/junior/vendor/meshopt_decoder.js';
const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setSize(420,360);r.setClearColor(0,0);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.5;document.body.append(r.domElement);
const s=new T.Scene();s.add(new T.HemisphereLight(0xffffff,0x9a9aa6,3));const d=new T.DirectionalLight(0xffffff,3.5);d.position.set(3,5,4);s.add(d);
const l=new GLTFLoader();l.setMeshoptDecoder(MeshoptDecoder);
l.load('/sim/junior/assets/junior.glb',g=>{const o=g.scene;const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3());o.position.sub(c);const p=new T.Group();p.add(o);s.add(p);
const R=z.length()/2,cam=new T.PerspectiveCamera(26,420/360,.01,R*20);const D=R/Math.sin(13*Math.PI/180)*.93;cam.position.set(0,D*.36,D*.93);cam.lookAt(0,0,0);
window.shot=i=>{p.rotation.y=i/36*Math.PI*2;r.render(s,cam);return r.domElement.toDataURL('image/png')};window.ok=1},undefined,e=>{window.bad=String(e)});
</script>"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"), args=["--enable-unsafe-swiftshader"])
    g = b.new_page(); g.on("pageerror", lambda e: print("ERR", e))
    g.route("**/turn.html", lambda r: r.fulfill(body=HTML, content_type="text/html"))
    g.goto("http://127.0.0.1:3011/turn.html"); g.wait_for_function("window.ok||window.bad", timeout=60000); print(g.evaluate("window.bad"))
    sheet = Image.new("RGBA", (420 * 9, 360 * 4))
    for i in range(36):
        f = Image.open(io.BytesIO(base64.b64decode(g.evaluate(f"shot({i})").split(",")[1]))).convert("RGBA")
        sheet.paste(f, (i % 9 * 420, i // 9 * 360))
    sheet.save(O + "rover.webp", quality=80); b.close()

# check sheet
prev = Image.new("RGB", (1500, 760), (213, 214, 219)); x = 10
for f in sorted(os.listdir(O)):
    i = Image.open(O + f).convert("RGBA")
    if f == "rover.webp": i = i.crop((0, 0, 1260, 360))
    i.thumbnail((330, 330)); k = sorted(os.listdir(O)).index(f); prev.paste(i, (10 + k % 4 * 370, 10 + k // 4 * 250), i); print(f, os.path.getsize(O + f))
prev.save(".next/cut.png")
