import re
def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:90]); s = s.replace(a, b)
def save(): open(path, "w", encoding="utf-8").write(s)

load("pages/projects/[id].js")
i = s.index("export default function ProjectPage")
s = s[:i] + '''// the one row every part of a project page is built from: its name on the left, the text on the right
const Row = ({ title, children }) => (
  <section className="pj-sec">
    <h2 className="pj-h2">{title}</h2>
    <div className="pj-body">{children}</div>
  </section>
);

export default function ProjectPage({ project, next }) {
  const p = project;
  const meta = [
    ["When", p.dateLabel],
    ["Role", p.summary?.role],
    ["With", Array.isArray(p.collaborators) && p.collaborators.length ? p.collaborators.join(", ") : null],
    ["For", p.context],
    ["Tools", p.summary?.stack],
  ].filter(([, v]) => v);
  const notes = !p.caseStudy && [p.middleText, p.conclusionText].filter(Boolean);
  const plainGrid = !p.caseStudy && !["deck", "sections"].includes(p.gallery) && p.gridImages.length > 0;

  return (
    <div className={`pj min-h-screen bg-bone text-ink ${p.accent ? "project-theme" : ""}`} style={projectStyle(p.accent, p.accentHC)}>
      <Seo title={`${p.title} | Alice Picco`} description={p.description} path={`/projects/${p.id}/`} image={p.cardImage || p.imageSrc || undefined} type="article" />
      <Header />
      <main id="main-content" tabIndex={-1}>
        <div className="pj-top">
          <BigText as="h1" text={p.title} />
          <p className="pj-lead">{p.introText}</p>
          <div className="pj-go">
            {p.url && (
              <a href={p.url} target="_blank" rel="noreferrer">
                Visit the site ↗
              </a>
            )}
            {p.category === "Work in Progress" && <span>In progress</span>}
          </div>
        </div>

        {p.tryIt && <TryIt data={p.tryIt} title={p.title} first />}
        {!p.tryIt && p.highlightImage && (
          <figure className="pj-wide">
            <img src={withBase(p.highlightImage)} alt={p.highlightCaption || p.title} fetchpriority="high" />
            {p.highlightCaption && <figcaption>{p.highlightCaption}</figcaption>}
          </figure>
        )}

        {p.facts?.length > 0 && (
          <dl className="pj-facts" aria-label="Key facts">
            {p.facts.map(([value, label]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {p.summary?.brief && <Row title="The problem"><p>{p.summary.brief}</p></Row>}
        {p.summary?.method && <Row title="What I did"><p>{p.summary.method}</p></Row>}
        {p.summary?.outcome && <Row title="The result"><p>{p.summary.outcome}</p></Row>}
        {p.decisions?.length > 0 && (
          <Row title="Key decisions">
            <ol className="pj-list">
              {p.decisions.map((d) => (
                <li key={d.choice}>
                  <h3>{d.choice}</h3>
                  <p>
                    {d.why} {d.result}
                  </p>
                </li>
              ))}
            </ol>
          </Row>
        )}

        {p.embed && (
          <figure className="pj-wide">
            <div style={{ position: "relative", aspectRatio: p.embedAspect || "16 / 9" }}>
              <iframe src={p.embed} title={`${p.title}: ${p.embedTitle || "performance recording"}`} className="absolute inset-0 h-full w-full" loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen />
            </div>
            <figcaption>{p.embedCaption || "The full recording."}</figcaption>
          </figure>
        )}
        {p.video && <Clip data={p.video} title={p.title} />}
        {p.caseStudy && <CaseStudy data={p.caseStudy} showStats={false} />}

        {notes && notes.length > 0 && (
          <Row title="More about it">
            {notes.map((t) => (
              <p key={t.slice(0, 30)}>{t}</p>
            ))}
          </Row>
        )}
        {!p.caseStudy && p.gallery === "deck" && p.gridImages.length > 0 && <Deck images={p.gridImages} title={p.title} />}
        {!p.caseStudy && p.gallery === "sections" && p.gridImages.length > 0 && <PlateSections images={p.gridImages} title={p.title} />}
        {plainGrid &&
          p.gridImages.map(({ src, caption }, k) => (
            <figure key={src} className="pj-wide">
              <a href={withBase(src)} target="_blank" rel="noreferrer" aria-label={`Image ${k + 1} full size (opens in a new tab)`}>
                <img src={withBase(src)} alt={caption ? "" : `${p.title}, image ${k + 1}`} loading="lazy" />
              </a>
              {caption && <figcaption>{caption}</figcaption>}
            </figure>
          ))}

        <Row title="Details">
          <dl className="pj-meta">
            {meta.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {p.reworkNote && <p>{p.reworkNote}</p>}
        </Row>

        <Link href={`/projects/${next.id}`} className="pj-next">
          <span>Next project</span>
          <BigText as="span" text={next.title} />
        </Link>
      </main>
      <Footer />
    </div>
  );
}
'''
rep('import MethodStrip, { stepsOf } from "../../components/Method";\nimport ProjectGraph from "../../components/ProjectGraph";\n', 'import BigText from "../../components/BigText";\n')
rep("byDateDesc, categoryMeta, withBase", "byDateDesc, withBase"); rep('      number: String(index + 1).padStart(2, "0"),\n', "")
save()

load("components/CaseStudy/index.js")
i = s.index("// On wide screens the left column"); j = s.index("// Long, optional detail")
s = s[:i] + '''// the same row as the rest of the project page: name on the left, text on the right, pictures full width
function Section({ id, title, children }) {
  return (
    <section id={id} className="pj-sec">
      <h2 className="pj-h2">{title}</h2>
      <div className="pj-body">{children}</div>
    </section>
  );
}

''' + s[j:]
rep('import MethodStrip, { verbOf } from "../Method";\n', "")
i = s.index("function PartHeader"); j = s.index("export default function CaseStudy")
s = s[:i] + '''function PartHeader({ title, text }) {
  return (
    <div className="pj-part">
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

''' + s[j:]
rep('"sticky top-[65px] z-20 border-b border-ink/15 bg-bone/95 px-4 py-3 backdrop-blur tablet:px-10"', '"pj-switch"')
rep('className={`grid gap-4 tablet:grid-cols-2 ${columns === 3 ? "laptop:grid-cols-3" : ""}`}', 'className="pj-cards"')
s = s.replace('className="flex flex-col gap-2 bg-paper p-5"', 'className="pj-card"').replace('className="bg-paper p-5"', 'className="pj-card"')
rep('className="grid gap-x-4 gap-y-8 tablet:grid-cols-2"', 'className="pj-shots"'); rep('f.wide ? "tablet:col-span-2" : ""', '""')
save()

for f in ("components/Prototype/index.js",):
    load(f); s = s.replace('className="grid gap-x-4 gap-y-4 laptop:grid-cols-4"', 'className="pj-sec is-head"').replace('className="fu-title text-phi1"', 'className="pj-h2"').replace("laptop:col-span-3", "").replace("max-w-[1440px]", ""); save()
load("components/PlateSections/index.js")
s = re.sub(r'\s*<span className="fu-meta text-fieldgrey">\{String\(k \+ 1\)[^\n]*', "", s); s = s.replace("fu-title text-phi1", "pj-h2").replace("max-w-[1400px]", ""); save()

load("styles/pages.css")
rep("  .br-page main .fu-band { background: none; color: inherit; --ink: inherit; }\n", "")
s += '''
/* ——— project pages: one row, one picture width, three text sizes ——— */
.pj { --pad: clamp(16px, 2.2vw, 32px); --gap: clamp(64px, 9vw, 150px); }
.pj main .pj-top { padding: 12vh var(--pad) clamp(40px, 5vw, 80px); }
.pj main .pj-lead, .pj main h1 + .pj-lead { margin: clamp(24px, 3vw, 48px) 0 0; font-size: clamp(24px, 2.5vw, 42px); line-height: 1.18; letter-spacing: -0.02em; max-width: 34em; }
.pj-go { display: flex; gap: 28px; margin-top: 28px; font-size: 22px; } .pj-go:empty { display: none; }
.pj-go a { text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 2px; } .pj-go a:hover { color: rgb(var(--olive)); }
.pj-wide { margin: 0 0 clamp(24px, 3vw, 48px); padding: 0 var(--pad); }
.pj-wide img { display: block; width: 100%; height: auto; }
.pj main figcaption, .pj main figcaption span { font-size: 18px; line-height: 1.4; color: rgb(var(--ink)); }
.pj-wide figcaption { margin-top: 12px; max-width: 44em; }
.pj-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 40px 32px; margin: 0; padding: var(--gap) var(--pad) 0; }
.pj-facts div { display: flex; flex-direction: column-reverse; justify-content: flex-end; gap: 10px; }
.pj-facts dd { margin: 0; font-size: clamp(44px, 5.4vw, 96px); line-height: 0.95; letter-spacing: -0.05em; font-weight: 600; color: rgb(var(--olive)); }
.pj-facts dt { font-size: 20px; line-height: 1.35; max-width: 16em; }
.pj main .pj-sec { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 28px 32px; padding: var(--gap) var(--pad) 0; scroll-margin-top: 24px; align-items: start; }
.pj main .pj-sec .pj-sec { padding: 0; grid-column: 1 / -1 !important; }
.pj main section:not(.pj-sec):has(> .pj-sec.is-head) { padding: var(--gap) 0 0; max-width: none; } .pj main .pj-sec.is-head { padding-top: 0; }
.pj main section:not(.pj-sec):has(> .pj-sec.is-head) > *:not(.pj-sec) { margin-inline: var(--pad); width: auto; max-width: none; }
.pj main .pj-h2 { grid-column: 1 / 5; margin: 0; font-size: clamp(32px, 3.2vw, 56px); line-height: 1; letter-spacing: -0.04em; font-weight: 600; }
.pj-sec > p { grid-column: 5 / -1; margin: 0; max-width: 34em; }
.pj-body { display: contents; }
.pj-body > * { grid-column: 5 / -1; min-width: 0; }
.pj-body > :is(figure, :has(img), :has(video), :has(iframe)) { grid-column: 1 / -1; }
.pj main .pj-body > p, .pj main .pj-sec > p { font-size: clamp(22px, 1.75vw, 28px); line-height: 1.38; max-width: 34em; margin: 0; border: 0; padding: 0; color: inherit; }
.pj main .pj-body p, .pj main .pj-body li span, .pj main .pj-body dd { color: rgb(var(--ink)); }
.pj-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 40px; }
.pj-list h3, .pj main .pj-body h3 { margin: 0 0 8px; font-size: clamp(22px, 1.75vw, 28px); line-height: 1.2; letter-spacing: -0.02em; font-weight: 600; max-width: 30em; }
.pj-list p, .pj main .pj-card p { font-size: 20px; line-height: 1.45; max-width: 38em; margin: 0; }
.pj-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px 32px; }
.pj main .pj-card, .pj main .pj-body .bg-paper { background: none; padding: 0; }
.pj-shots { display: grid; gap: 48px; } .pj main .pj-shots img { width: 100%; }
.pj-meta { margin: 0; display: grid; gap: 14px; } .pj-meta div { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 16px; font-size: 20px; line-height: 1.4; } .pj-meta dd { margin: 0; max-width: 36em; } .pj-meta dt { font-weight: 600; }
.pj-part { padding: calc(var(--gap) * 1.5) var(--pad) 0; } .pj main .pj-part h2 { margin: 0; font-size: clamp(46px, 9.4vw, 168px); line-height: 0.9; letter-spacing: -0.05em; font-weight: 600; } .pj-part p { margin: 24px 0 0; font-size: clamp(22px, 1.75vw, 28px); line-height: 1.35; max-width: 34em; }
.pj-switch { padding: var(--gap) var(--pad) 0; } .pj main .pj-switch [aria-pressed="false"] { text-decoration: none; }
.pj-next { display: block; padding: calc(var(--gap) * 1.6) var(--pad) 0; } .pj-next > span:first-child { font-size: 22px; } .pj-next .bt { display: block; margin-top: 10px; font-size: clamp(44px, 8vw, 140px); line-height: 0.92; letter-spacing: -0.05em; font-weight: 600; } .pj-next:hover { color: rgb(var(--olive)); }
.pj .br-foot { padding-top: 18vh; }
@media (max-width: 899px) {
  .pj main .pj-sec { display: block; } .pj main .pj-h2 { margin-bottom: 18px; } .pj-body > * { margin-top: 24px; } .pj-body > *:first-child { margin-top: 0; }
  .pj-cards { grid-template-columns: 1fr; } .pj-facts { grid-template-columns: 1fr 1fr; gap: 32px 20px; } .pj-facts dd { font-size: 40px; } .pj-facts dt { font-size: 18px; }
  .pj-meta div { grid-template-columns: 1fr; gap: 2px; }
}
'''
save()
