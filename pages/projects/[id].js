import fs from "fs";
import path from "path";
import Seo from "../../components/Seo";
import Link from "next/link";
import portfolioData from "../../data/portfolio.json";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import CaseStudy from "../../components/CaseStudy";
import BigText from "../../components/BigText";
import Embed from "../../components/Embed";
import { TryIt, Clip } from "../../components/Prototype";
import LoopImage from "../../components/LoopImage";
import Deck from "../../components/Deck";
import PlateSections from "../../components/PlateSections";
import WiringBreakdown from "../../components/WiringBreakdown";
import { byDateDesc, withBase, projectStyle } from "../../utils";

// Template filler ("Introductory paragraph for…") is hidden until real copy is written.
const PLACEHOLDER = /^(Introductory paragraph|Middle explanatory section|Closing summary)/;
const realText = (text) => (text && !PLACEHOLDER.test(text) ? text : "");

// Local images are kept only if the file exists in /public; remote URLs pass through.
const imageExists = (src) => {
  if (!src) return false;
  if (/^https?:\/\//.test(src)) return true;
  return fs.existsSync(path.join(process.cwd(), "public", src));
};

// Sections shown on the site; projects in other categories (e.g. "Past Projects") are kept in the data but not published.
const ORDER = ["Research and Design", "Design", "Research", "Live Coding", "Work in Progress", "Archive"];

export async function getStaticPaths() {
  const paths = portfolioData.projects
    .filter((project) => ORDER.includes(project.category))
    .map((project) => ({ params: { id: project.id } }));
  return { paths, fallback: false };
}

// gallery entries are a path or { src, caption }
const plates = (list) =>
  (list || [])
    .map((item) => (typeof item === "string" ? { src: item, caption: "" } : { caption: "", ...item }))
    .filter((item) => imageExists(item.src));

export async function getStaticProps({ params }) {
  // the same order as the home page: finished work by its curated rank, then work in progress, then the archive
  const finished = portfolioData.projects.filter((p) => ORDER.includes(p.category) && !["Work in Progress", "Archive"].includes(p.category));
  const wip = portfolioData.projects.filter((p) => p.category === "Work in Progress").sort(byDateDesc);
  const archived = portfolioData.projects.filter((p) => p.category === "Archive").sort(byDateDesc);
  const projects = [...finished.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || byDateDesc(a, b)), ...wip, ...archived];
  const index = projects.findIndex((p) => p.id === params.id);
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  const highlight = [project.highlightImage, project.imageSrc].find(imageExists) || "";

  return {
    props: {
      project: {
        ...project,
        gridImages: plates(project.gridImages),
        // finished screens that lead the page, straight after the first picture; gridImages stay at the end
        screens: plates(project.screens),
        highlightCaption: project.highlightCaption || "",
        highlightAlt: project.highlightAlt || "",
        highlightImage: highlight,
        introText: realText(project.introText) || project.description,
        middleText: realText(project.middleText),
        conclusionText: realText(project.conclusionText),
      },
      next: { id: next.id, title: next.title },
    },
  };
}

// one picture across the page, opening full size
const Shot = ({ src, caption, title, n }) => (
  <figure className="pj-wide">
    <a href={withBase(src)} target="_blank" rel="noreferrer" aria-label={`Image ${n} full size (opens in a new tab)`}>
      <img src={withBase(src)} alt={caption ? "" : `${title}, image ${n}`} loading="lazy" />
    </a>
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);

// the one row every part of a project page is built from: its name on the left, the text on the right
const Row = ({ title, children }) => (
  <section className="pj-sec">
    <h2 className="pj-h2">{title}</h2>
    <div className="pj-body">{children}</div>
  </section>
);

export default function ProjectPage({ project, next }) {
  const p = project;
  const meta = [
    ["Role", p.summary?.role],
    ["With", Array.isArray(p.collaborators) && p.collaborators.length ? p.collaborators.join(", ") : null],
    ["For", p.context],
    ["Tools", p.summary?.stack],
  ].filter(([, v]) => v);
  // the spec row under the lead: the facts a visitor looks for first, from the same data as the list
  const spec = [
    ["When", p.dateLabel],
    ["Team", p.teamLabel || (p.collaborators?.length ? `Team of ${p.collaborators.length + 1}` : "Solo")],
    ["Status", p.category === "Work in Progress" ? "In progress" : p.category === "Archive" ? "Earlier" : "Finished"],
    ["Type", ["Design", "Research", "Live Coding"].includes(p.category) ? p.category : null],
  ].filter(([, v]) => v);
  const notes = !p.caseStudy && [p.middleText, p.conclusionText].filter(Boolean);
  const plainGrid = !p.caseStudy && !["deck", "sections"].includes(p.gallery) && p.gridImages.length > 0;

  return (
    <div className={`pj min-h-screen bg-bone text-ink ${p.accent ? "project-theme" : ""}`} style={projectStyle(p.accent, p.accentHC)}>
      <Seo title={`${p.title} | Alice Picco`} description={p.description} path={`/projects/${p.id}/`} image={p.cardImage || p.imageSrc || undefined} imageAlt={p.cardImage || p.imageSrc ? `${p.title}: project cover` : undefined} type="article" />
      <Header />
      <main id="main-content" tabIndex={-1}>
        <div className="pj-top">
          <BigText as="h1" text={p.title} />
          <p className="pj-lead">{p.introText}</p>
          <dl className="pj-spec">
            {spec.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {p.url && (
            <div className="pj-go">
              <a href={p.url} target="_blank" rel="noreferrer">
                {/odysee\.com|vimeo\.com|youtube\.com|youtu\.be/.test(p.url) ? "Recording" : "Visit the site"} ↗
              </a>
            </div>
          )}
        </div>

        {p.tryIt && <TryIt data={p.tryIt} title={p.title} first />}
        {!p.tryIt && p.highlightImage && (
          <figure className="pj-wide">
            {p.highlightLoop ? (
              <LoopImage src={p.highlightImage} loop={p.highlightLoop} alt={p.highlightCaption || p.title} />
            ) : (
              <img src={withBase(p.highlightImage)} alt={p.highlightAlt || p.highlightCaption || p.title} fetchpriority="high" />
            )}
            {p.highlightCaption && (
              <figcaption>
                {p.highlightCaption}
                {p.highlightLoop?.note && <span className="pj-row-note"> {p.highlightLoop.note}</span>}
              </figcaption>
            )}
          </figure>
        )}

        {p.screens.map((im, k) => <Shot key={im.src} {...im} title={p.title} n={k + 1} />)}

        {p.summary?.brief && <Row title="The problem"><p>{p.summary.brief}</p></Row>}
        {p.summary?.method && <Row title={p.methodTitle || (p.collaborators?.length ? "What we did" : "What I did")}><p>{p.summary.method}</p></Row>}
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
        {p.wiring && <WiringBreakdown data={p.wiring} />}

        {p.embed && (
          <figure className="pj-wide">
            <Embed src={p.embed} title={`${p.title}: ${p.embedTitle || "performance recording"}`} aspect={p.embedAspect || "16 / 9"} poster={p.embedPoster} />
            <figcaption>{p.embedCaption || "The full recording."}</figcaption>
          </figure>
        )}
        {p.video && <Clip data={p.video} title={p.title} />}
        {p.caseStudy && <CaseStudy data={p.caseStudy} />}

        {notes && notes.length > 0 && (
          <Row title="More about it">
            {notes.map((t) => (
              <p key={t.slice(0, 30)}>{t}</p>
            ))}
          </Row>
        )}
        {!p.caseStudy && p.gallery === "deck" && p.gridImages.length > 0 && <Deck images={p.gridImages} title={p.title} />}
        {!p.caseStudy && p.gallery === "sections" && p.gridImages.length > 0 && (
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
        )}
        {plainGrid &&
          p.gridImages.map((im, k) => <Shot key={im.src} {...im} title={p.title} n={p.screens.length + k + 1} />)}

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
