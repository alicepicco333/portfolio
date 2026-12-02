def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:90]); s = s.replace(a, b)
def save(): open(path, "w", encoding="utf-8").write(s)
load("components/Scene3D/index.js")
rep("      until.current = performance.now() + 1400;", "      until.current = Math.max(until.current, performance.now() + 1400);\n      if (timer) {\n        clearTimeout(timer);\n        timer = 0;\n        raf = requestAnimationFrame(tick);\n      }")
rep("    const wake = () => {\n      until", "    let raf = 0;\n    let timer = 0;\n    let last = 0;\n    const wake = () => {\n      until")
rep("    let raf = 0;\n    let last = 0;\n    const tick = (now) => {\n      raf = requestAnimationFrame(tick);\n", "    const tick = (now) => {\n")
rep("      const gap = now - last;\n      if (gap < (busy ? 15 : 41)) return;", "      const gap = now - last;\n      // at rest a slow timer, so the browser is not woken for every screen refresh\n      if (busy) raf = requestAnimationFrame(tick);\n      else\n        timer = setTimeout(() => {\n          timer = 0;\n          raf = requestAnimationFrame(tick);\n        }, 45);\n      if (gap < (busy ? 13 : 30)) return;")
rep("      cancelAnimationFrame(raf);\n      ev.forEach((e) => window.removeEventListener(e, wake));", "      cancelAnimationFrame(raf);\n      clearTimeout(timer);\n      ev.forEach((e) => window.removeEventListener(e, wake));")
rep("    wake();\n    until.current += 2600; // the opening", "    until.current = performance.now() + 4000; // the opening")
rep("function tick" if "function tick" in s else "    const tick = (now) => {", "    const tick = (now) => {")
# tick is used by wake before it exists only at call time; the first call comes after it is defined
rep("born.current + Math.min(dt, 0.05) * 1.7", "born.current + Math.min(dt, 0.08) * 2"); rep("-0.25 - THINGS.indexOf(t) * 0.09", "-0.1 - THINGS.indexOf(t) * 0.07"); save()
load("components/Scene3D/Props.js"); rep("const t = useRef(live ? -0.2 : 9);", "const t = useRef(9); // the page has already shown the name, so it does not rise again"); rep("position={[l.x, live ? -4 : 0, i * 0.002]}", "position={[l.x, 0, i * 0.002]}"); save()
load("pages/index.js"); rep("{ timeout: 1500 }", "{ timeout: 500 }")
rep('const Scene3D = dynamic(() => import("../components/Scene3D"), { ssr: false });', 'const Scene3D = dynamic(() => import("../components/Scene3D"), { ssr: false, loading: () => <Wait /> });\nconst Wait = () => (\n  <div className="sc-stage sc-wait">\n    <p aria-hidden="true">alice picco</p>\n  </div>\n);')
rep('<div className="sc-stage sc-wait"><p aria-hidden="true">alice picco</p></div>', "<Wait />"); save()
load("components/Verbs/index.js")
rep("      if (now - last < 14 && seen) {\n        raf = requestAnimationFrame(frame);\n        return;\n      }\n", "")
rep("      if (seen && !document.hidden) raf = requestAnimationFrame(frame);", "      // slow drifting needs few frames; following the pointer, or a run in progress, needs all of them\n      const running = (word === \"ordering\" || word === \"counting\") && clock < LONG;\n      const done = (word === \"ordering\" || word === \"counting\") && clock >= LONG && px === null;\n      if (seen && !document.hidden && !done) {\n        if (running || over > 0.02) raf = requestAnimationFrame(frame);\n        else raf = -setTimeout(() => (raf = requestAnimationFrame(frame)), 28);\n      }")
rep("      if (!raf && seen) raf", "      if (raf < 0) {\n        clearTimeout(-raf);\n        raf = 0;\n      }\n      if (!raf && seen) raf"); rep("      cancelAnimationFrame(raf);", "      if (raf < 0) clearTimeout(-raf);\n      else cancelAnimationFrame(raf);")
rep("clock > LONG) t0 = -1;\n", "clock > LONG) t0 = -1;\n      run();\n") if "clock > LONG) t0 = -1;\n" in s else None
save()
load("design/objects/weigh.py")
i = s.index("        a = m(); d ="); j = s.index("    rest(\"at rest\")")
s = s[:i] + '''        a = m(); d = g.evaluate("[window.__d,window.__t||0]"); g.wait_for_timeout(4000); z = m(); e = g.evaluate("[window.__d,window.__t||0]")
        print("   ", tag, "draws/s", round((e[0] - d[0]) / 4), "busy % of slow cpu", round((z["TaskDuration"] - a["TaskDuration"]) / 4 * 100), "script %", round((z["ScriptDuration"] - a["ScriptDuration"]) / 4 * 100))
''' + s[j:]; save()
