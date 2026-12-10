import re, os, shutil
def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:80]); s = s.replace(a, b)
def cut(a, b, new=""):
    global s
    i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]
def save(): open(path, "w", encoding="utf-8").write(s)
load("components/BigText/index.js")
rep('import React, { useEffect, useRef, useState } from "react";', 'import React, { useEffect, useRef, useState } from "react";\nimport { useMotionOn, usePrefersReducedMotion } from "../../utils";')
rep('by = "word", live, className', 'by = "word", className'); rep("  const el = useRef(null);", "  const el = useRef(null);\n  const motionSetting = useMotionOn();\n  const reduced = usePrefersReducedMotion();\n  const live = motionSetting && !reduced;"); save()
load("pages/objects.js")
s = s.replace(" live={live} />", " />") if False else re.sub(r"(<BigText[^>]*?) live=\{live\}", r"\1", s)
cut('      <header className="br-head">', '      <main id', '      <Header view={view} pick={pick} />\n')
i = s.index('      <footer className="br-foot">'); j = s.index("</footer>", i) + 9; s = s[:i] + "      <Footer />" + s[j:]
rep('import A11yControls from "../components/A11yControls";', 'import Header from "../components/Header";\nimport Footer from "../components/Footer";')
rep('${live ? "ob-moves" : ""}`}', '`}') if '${live ? "ob-moves" : ""}`}' in s else None
rep("// Draft homepage: the", "// The homepage: the"); path = "pages/index.js"; save(); os.remove("pages/objects.js")
open("pages/objects.js", "w").write('// the address used while this page was a draft\nexport { default } from "./index";\n')
open("pages/_app.js", "w").write('''import "../styles/globals.css";
import "../styles/objects.css";
import "../styles/pages.css";
import { useMotionOn, usePrefersReducedMotion } from "../utils";

const App = ({ Component, pageProps }) => {
  const motionSetting = useMotionOn();
  const reduced = usePrefersReducedMotion();
  return (
    <div className={`br-page ${motionSetting && !reduced ? "ob-moves" : ""}`}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Component {...pageProps} />
    </div>
  );
};

export default App;
''')
load("styles/objects.css"); rep(".ob-page { --pad:", ".br-page { --pad:"); s = s.replace(".ob-moves .br-head", ".ob-moves .br-head"); save()
load("pages/projects/[id].js")
rep('href={archived ? "/#archive" : "/#work"}', 'href="/#list"'); rep('{archived ? "← Archive" : "← Selected work"}', '← All work'); rep('  const archived = project.category === "Archive";\n', "")
rep('            <span className="fu-meta pt-4 text-fieldgrey">{number}</span>\n', ""); save()
load("pages/404.js"); rep('"/#work"', '"/"'); rep('"/#contact"', '"/contact"'); rep("This page is not on the map.", "This page is not on the table."); save()
load("pages/accessibility.js"); rep("in the navigation bar of every page (in the menu on phones)", "at the bottom of every page"); rep("the map&rsquo;s entrance, the glow, card transitions and the looping previews", "the moving text, the moving objects and the looping videos"); save()
for f in ("design/objects/look.py", "design/objects/check3d.py"):
    load(f); s = s.replace("portfolio/objects/", "portfolio/"); save()
