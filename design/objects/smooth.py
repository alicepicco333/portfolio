p = "components/Verbs/index.js"; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, a[:80]; s = s.replace(a, b)
rep("        n.style.color = c === word[i]", "        n.style.transform = c === word[i] ? \"\" : `scaleX(${Math.min(1, boxes[i][1] / (n.offsetWidth || 1))})`;\n        n.style.color = c === word[i]")
rep("    const measure = () => {\n", "    const measure = () => {\n      // digits are wider than letters: hold every letter's space so the word never shifts\n      if (word === \"counting\") {\n        if (clock > 0 && clock < 4.5) return;\n        slots.forEach((n) => {\n          n.style.width = \"\";\n        });\n        const em = parseFloat(getComputedStyle(line.current).fontSize);\n        const w = slots.map((n) => n.getBoundingClientRect().width / em);\n        slots.forEach((n, k) => {\n          n.style.width = `${w[k]}em`;\n        });\n      }\n")
open(p, "w", encoding="utf-8").write(s)
c = "styles/objects.css"; t = open(c, encoding="utf-8").read()
t = t.replace(".vb-slot { display: inline-block;", ".vb-slot { display: inline-flex; justify-content: center;"); t += ".vb-in { flex: none; transform-origin: 50% 82%; }\n"; open(c, "w", encoding="utf-8").write(t)
