p = "components/CaseStudy/index.js"; s = open(p, encoding="utf-8").read()
i = s.index("        {overview.length > 0 && ("); j = s.index("        {context?.goals", i)
s = s[:i] + s[j:]; s = s.replace('["always", overview.length > 0 || context, "Context"', '["always", context, "Context"'); s = s.replace("    overview = [],\n", "")
open(p, "w", encoding="utf-8").write(s)
open("styles/pages.css", "a", encoding="utf-8").write('''
.pj-sec + .pj-wide { padding-top: var(--gap); }
.pj-body > details:not([open]) { grid-column: 5 / -1; }
@media (max-width: 899px) { .pj main .pj-body > p, .pj main .pj-sec > p { font-size: 20px; } .pj-sec > p { margin-top: 0; } }
''')
p = "design/objects/pages.py"; s = open(p).read()
i = s.index("P = ["); j = s.index("\n", i)
s = s[:i] + 'P = [f"projects/{i}/" for i in (0, 1, 2, 3, 5, 10, 11, 12, 13, 14, 15, 17, 18, 20, 21, 22)]' + s[j:]; s = s.replace("W = 225", "W = 115"); s = s.replace("H = int(W * 4.2)", "H = 1150")
open(p, "w").write(s)
