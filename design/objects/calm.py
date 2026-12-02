p = "components/Scene3D/Props.js"; s = open(p, encoding="utf-8").read()
s = s.replace('800 400px "Inter Tight"', '600 400px "Inter Tight"').replace("`800 ${", "`600 ${"); open(p, "w", encoding="utf-8").write(s)
p = "pages/objects.js"; s = open(p, encoding="utf-8").read()
s = s.replace('["skills", "What I did"],', '["skills", "What I did"],'); open(p, "w", encoding="utf-8").write(s)
open("styles/objects.css", "a", encoding="utf-8").write('''
/* calmer: the same big type one weight lighter, names always on, the facts in the list */
.br-big, .br-how h2, .br-huge, .ob-name, .ob-list td.c-title { font-weight: 600; letter-spacing: -0.045em; }
.sc-labels li { opacity: 1; pointer-events: auto; }
.sc-labels a { font-weight: 500; }
.sc-stage .sc-labels a:not(.is-on) { background: none; }
.sc-say { font-size: 18px; }
.br-huge, .br-huge:hover { text-decoration: none !important; }
.ob-label em { letter-spacing: 0; margin-top: 10px; }
.ob-list td.c-title { font-size: clamp(34px, 4.1vw, 72px); line-height: 1.04; }
@media (min-width: 900px) { .ob-list .c-skills { display: table-cell; width: 25%; } .ob-list .c-title { width: 49%; } }
.ob-list td { font-size: 16px; padding-bottom: 14px; }
''')
p = "design/objects/look.py"; s = open(p).read(); s = s.replace("g.mouse.click(426, 420)", "g.mouse.click(448, 345)"); open(p, "w").write(s)
