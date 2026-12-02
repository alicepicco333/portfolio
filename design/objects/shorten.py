import json, re
P = "data/portfolio.json"; raw = open(P, encoding="utf-8").read(); d = json.loads(raw)
print("round trip", json.dumps(d, indent=2, ensure_ascii=False).strip() == raw.strip())
u = next(p for p in d["projects"] if p["id"] == "20"); g = next(p for p in d["projects"] if p["id"] == "18")
print(g["facts"], g.get("shows"), g.get("middleText"), g.get("conclusionText"), [(x["section"], x["src"][-7:]) for x in g["gridImages"]], g["tryIt"], g["video"]["caption"], sep="\n")
print([f["caption"] for f in u["caseStudy"]["flows"]], [k for k in u["caseStudy"]["beforeAfterPairs"]])
u["caseStudy"]["show"] = ["flows", "pairs", "motion", "prototype", "results"]
u["caseStudy"]["showFlows"] = [0, 3, 6]
u["caseStudy"]["showMotion"] = [1, 2, 3]
g["introText"] = "Junior is a small robot that goes into danger so a person does not have to. You steer it with a glove, one open hand and your voice. We designed it for a science-fiction story: a salvage worker on the planet Proxima b, with full hands and hazards they cannot see. Then we built it, as an Arduino car and as a 3D rover you can try here."
g["facts"] = [["0.38 s", "to react to a fixed command such as “stop”"], ["27 / 30", "hard squeezes were recognized"], ["63 vs 64%", "of gestures were read, with and without a work glove"], ["Offline", "everything runs on one laptop"]]
g["summary"]["brief"] = "A worker in a sealed suit and thick gloves has to check dangerous places. Their hands are busy and their radio is taken, so buttons and screens do not work."
g["summary"]["method"] = "We built a prototype every week, from a car steered by gestures to the 3D rover. We tested the squeeze and the gestures with three people, and measured how fast Junior reacts."
g["summary"]["outcome"] = "Two working parts: an Arduino car that follows two hands and spoken commands, and a 3D Junior that runs the whole system with one hand."
g["decisions"] = [
    {"choice": "One rover and one glove, instead of a whole suit.", "why": "Our teachers said a whole suit might be too much. A rover also keeps the worker away from the danger."},
    {"choice": "“Stop” never waits for the AI.", "why": "Going through the language model took about 2.3 seconds, too slow in an emergency. Fixed rules handle “stop”, and the AI can only suggest which spot to check."},
    {"choice": "Junior speaks in the cloned voices of the crew.", "why": "The worker could hear a warning in a teammate’s voice. The risk is that a trusted voice makes people trust the robot too much."},
]
g["tryIt"]["title"] = "Try it"; g["tryIt"]["intro"] = "Drive Junior with your keyboard or by touch. You can also use your hand and voice, if you allow the camera and microphone. Click a glowing patch to send Junior there."
g["video"]["caption"] = "The real car, filmed from above while it follows spoken commands."
g["middleText"] = "Squeezing the glove stops Junior every time the camera switches, and a work glove barely changed how well gestures were read. We still need to test it with people who wear gloves at work, build a wireless glove, and decide how to ask people for permission to clone their voice."; g["conclusionText"] = ""
g["showSlides"] = ["18-p08.jpg", "18-p12.jpg", "18-p13.jpg"]
open(P, "w", encoding="utf-8", newline="\n").write(json.dumps(d, indent=2, ensure_ascii=False) + "\n")

def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:80]); s = s.replace(a, b)
def save(): open(path, "w", encoding="utf-8").write(s)
load("pages/projects/[id].js")
rep('<Row title="What I did"><p>', '<Row title={p.collaborators?.length ? "What we did" : "What I did"}><p>')
rep('<PlateSections images={p.gridImages} title={p.title} />}', '''(
          <>
            {p.showSlides && p.gridImages.filter((im) => p.showSlides.some((n) => im.src.endsWith(n))).map((im) => (
              <figure key={im.src} className="pj-wide pj-slide">
                <a href={withBase(im.src)} target="_blank" rel="noreferrer" aria-label="Slide full size (opens in a new tab)">
                  <img src={withBase(im.src)} alt="" loading="lazy" />
                </a>
                <figcaption>{im.caption}</figcaption>
              </figure>
            ))}
            <details className="pj-more">
              <summary>Show all {p.gridImages.length} slides</summary>
              <PlateSections images={p.gridImages} title={p.title} />
            </details>
          </>
        )}'''); save()
load("components/CaseStudy/index.js")
rep("  const [view, setViewState]", "  const view0 = data.show;\n  const [view, setViewState]")
rep("{flows.map((f) => (", "{flows.filter((_, i) => !data.showFlows || data.showFlows.includes(i)).map((f) => (")
rep("{motion.map((m) => (", "{motion.filter((_, i) => !data.showMotion || data.showMotion.includes(i)).map((m) => (")
rep('motion.length === 4 ? "laptop:grid-cols-4"', 'motion.length === 4 && !data.showMotion ? "laptop:grid-cols-4"')
i = s.index("  return (\n    <div>\n      {showStats")
s = s[:i] + '''  // a short version first, with everything else one click away
  if (view0) {
    const rest = order.filter((k) => !view0.includes(k));
    return (
      <div>
        {view0.filter((k) => blocks[k][1]).map(renderBlock)}
        <details className="pj-more">
          <summary>Show the full research and design system</summary>
          {rest.map(renderBlock)}
        </details>
      </div>
    );
  }

''' + s[i:]
i = s.index("        <Lead>\n          Motion makes"); j = s.index("</Lead>", i) + 7
s = s[:i] + "        <Lead>Calm motion: figures sway slowly, the breathing circle guides you, and finishing a section makes a petal bloom.</Lead>" + s[j:]
save()
open("styles/pages.css", "a", encoding="utf-8").write('''
.pj-more { padding: var(--gap) 0 0; }
.pj-more > summary { margin: 0 var(--pad); width: max-content; max-width: 100%; min-height: 48px; cursor: pointer; font-size: clamp(22px, 1.75vw, 28px); font-weight: 600; text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 2px; }
.pj-more > summary:hover { color: rgb(var(--olive)); }
.pj-slide:first-of-type { padding-top: var(--gap); }
''')
