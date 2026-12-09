import json
def patch(p, pairs):
    s = open(p, encoding="utf-8").read()
    for a, b in pairs:
        assert a in s, (p, a[:80]); s = s.replace(a, b)
    open(p, "w", encoding="utf-8", newline="").write(s)

# our own sharp stills in front of the two hosted recordings
d = json.load(open("data/portfolio.json", encoding="utf-8"))
for p in d["projects"]:
    if p["id"] == "14": p["embedPoster"] = "/images/projects/14-g2.jpg"
    if p["id"] == "5": p["embedPoster"] = "/images/projects/5-hl.jpg"
open("data/portfolio.json", "w", encoding="utf-8", newline="\n").write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")

patch("pages/projects/[id].js", [
    ('import BigText from "../../components/BigText";', 'import BigText from "../../components/BigText";\nimport Embed from "../../components/Embed";'),
    ('''            <div style={{ position: "relative", aspectRatio: p.embedAspect || "16 / 9" }}>
              <iframe src={p.embed} title={`${p.title}: ${p.embedTitle || "performance recording"}`} className="absolute inset-0 h-full w-full" loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen />
            </div>''', '''            <Embed src={p.embed} title={`${p.title}: ${p.embedTitle || "performance recording"}`} aspect={p.embedAspect || "16 / 9"} poster={p.embedPoster} />'''),
])
s = open("pages/live-coding.js", encoding="utf-8").read()
i = s.index('                <div style={{ position: "relative", aspectRatio: p.aspect }}>')
j = s.index("                </div>", i) + len("                </div>")
s = s[:i] + '''                <Embed src={p.embed} title={`${p.title}: the recording`} aspect={p.aspect} poster={p.poster} />''' + s[j:]
open("pages/live-coding.js", "w", encoding="utf-8", newline="").write(s)
patch("pages/live-coding.js", [
    ('import BigText from "../components/BigText";', 'import BigText from "../components/BigText";\nimport Embed from "../components/Embed";'),
    ('      aspect: p.embedAspect || "16 / 9",', '      aspect: p.embedAspect || "16 / 9",\n      poster: p.embedPoster || null,'),
])
open("styles/pages.css", "a", encoding="utf-8").write('''
/* a hosted recording behind our own still and play button (components/Embed) */
.em { position: relative; width: 100%; background: #0e0e10; }
.em iframe, .em-play { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.em-play { display: block; padding: 0; cursor: pointer; background: #0e0e10; }
.em-play img { width: 100%; height: 100%; object-fit: cover; display: block; }
.em-btn { position: absolute; left: 50%; top: 50%; width: 104px; height: 104px; margin: -52px 0 0 -52px; display: grid; place-items: center; border-radius: 50%; background: #1a1aff; color: #fff; transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1); }
.em-btn svg { margin-left: 4px; }
.em-play:hover .em-btn { transform: scale(1.08); }
.em-play:focus-visible { outline: 3px solid #1a1aff; outline-offset: 4px; }
@media (max-width: 760px) { .em-btn { width: 76px; height: 76px; margin: -38px 0 0 -38px; } }
html[data-motion="off"] .em-btn { transition: none; }
@media (prefers-reduced-motion: reduce) { .em-btn { transition: none; } }
''')
