def edit(p, *pairs):
    s = open(p, encoding="utf-8").read()
    for a, b in pairs:
        assert a in s, (p, a); s = s.replace(a, b)
    open(p, "w", encoding="utf-8").write(s)
edit("components/Scene3D/index.js", ("        HCI researcher and designer, Amsterdam.\n        <br />\n", ""),
     ("r: -0.25, s: 0.8, foot", "r: -0.25, s: 0.8, foot"), ('id: "0", p: [5.0, -0.6]', 'id: "0", p: [4.75, -0.6]'), ("foot: [0, 0.15], B: Wall", "foot: [0, 0.05], B: Wall"), ('id: "18", p: [2.6, 1.35]', 'id: "18", p: [2.5, 1.6]'))
edit("pages/objects.js", ('<a href="#top">alice picco</a>\n        <nav aria-label="Main">', '<p>HCI researcher and designer, Amsterdam</p>\n        <nav aria-label="Main">'))
open("styles/objects.css", "a", encoding="utf-8").write('''
.br-head p { margin: 0; font-size: 22px; font-weight: 500; }
@media (max-width: 899px) { .br-head p { display: none; } .ob-say { order: -3; margin: 24px 0 0; } .ob-name { padding-top: 16px; } }
''')
