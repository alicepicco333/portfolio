import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import dynamic from "next/dynamic";
import Seo from "../components/Seo";
import Header from "../components/Header";
import Footer from "../components/Footer";
import BigText from "../components/BigText";
import Verbs from "../components/Verbs";
import PhoneMockup from "../components/PhoneMockup";
import PracticeGraph from "../components/PracticeGraph";
import { nodeOf } from "../components/Graph/data";
import portfolioData from "../data/portfolio.json";
import { withBase, useMotionOn, usePrefersReducedMotion, useIsomorphicLayoutEffect } from "../utils";
import { amsterdam, roomAt } from "../components/Scene3D/time";

// the 3D scene loads only in the browser; small screens and browsers without WebGL get the flat things
const load3D = () => import("../components/Scene3D");
const Scene3D = dynamic(load3D, { ssr: false, loading: () => <Wait /> });
const Wait = () => {
  // the room as it is at this hour in Amsterdam, so the scene does not arrive with a flash from light to dark
  const [room, setRoom] = useState(null);
  useEffect(() => setRoom(roomAt(document.documentElement.dataset.theme === "dark" ? 1 : amsterdam().night)), []);
  return (
    <div className="sc-stage sc-wait" style={room || undefined}>
      <p aria-hidden="true">alice picco</p>
    </div>
  );
};
const canGL = () => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext(); // only a test: give it back
    return !!gl;
  } catch (e) {
    return false;
  }
};

// The homepage: the projects as things on a surface (drag them, click to open), or as one sortable table.
const O = "/images/objects/";
const BREATHE = "/images/projects/unobravo/motion-breathe"; // dark all the way, so the list stays readable over it
const img = (f, cls = "") => <img src={withBase(f)} alt="" draggable={false} className={cls} />;

// x, y: centre, in % of the stage; w: width in % of the stage
const THINGS = [
  { id: "18", x: 70, y: 72, w: 24, pic: "car" },
  { id: "20", x: 42, y: 32, w: 11, pic: "unobravo" },
  { id: "17", x: 58, y: 32, w: 11, pic: "rijkshunt" },
  { id: "23", x: 50, y: 70, w: 18, pic: "voertaal" },
  { id: "0", x: 90, y: 40, w: 11, pic: "bronze" },
  { id: "12", x: 24, y: 72, w: 17, pic: "memes" },
  { id: "11", x: 11, y: 36, w: 14, pic: "tag" },
  { id: "14", x: 76, y: 28, w: 17, pic: "screen", name: "Live coding", to: "/live-coding" },
  { id: "22", x: 27, y: 30, w: 12, pic: "switch" },
];

const Body = ({ t }) => img(`${O}flat-${t.pic}.webp`);

const short = (p) => p.short || p.title.split(" live at ")[0].replace(" - @THEVOID", "");

const Surface = ({ projects, live }) => {
  const router = useRouter();
  const stage = useRef(null);
  const drag = useRef(null);
  const top = useRef(20);
  const [pos, setPos] = useState({});
  const moved = Object.keys(pos).length > 0;

  const down = (e, t) => {
    if (e.button !== 0 || window.matchMedia("(max-width: 899px)").matches) return;
    const box = stage.current.getBoundingClientRect();
    const [x, y] = pos[t.id] || [t.x, t.y];
    drag.current = { id: t.id, sx: e.clientX, sy: e.clientY, x, y, box, far: false, el: e.currentTarget };
    e.currentTarget.style.zIndex = ++top.current;
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.far && Math.hypot(dx, dy) < 6) return;
    if (!d.far) {
      d.far = true;
      d.el.setPointerCapture(e.pointerId);
    }
    const c = (v) => Math.max(3, Math.min(97, v));
    setPos((p) => ({ ...p, [d.id]: [c(d.x + (dx / d.box.width) * 100), c(d.y + (dy / d.box.height) * 100)] }));
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.far) d.el.dataset.dragged = "1";
  };
  const click = (e) => {
    // the click that ends a drag does not open the project
    if (e.currentTarget.dataset.dragged) {
      delete e.currentTarget.dataset.dragged;
      e.preventDefault();
    }
  };
  // arrow keys move the focused thing, so dragging has a keyboard way too
  const key = (e, t) => {
    const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!step) return;
    e.preventDefault();
    setPos((p) => {
      const [x, y] = p[t.id] || [t.x, t.y];
      const c = (v) => Math.max(3, Math.min(97, v));
      return { ...p, [t.id]: [c(x + step[0]), c(y + step[1])] };
    });
  };

  return (
    <div className="ob-stage" ref={stage}>
      {THINGS.map((t) => {
        const p = projects.find((q) => q.id === t.id);
        const [x, y] = pos[t.id] || [t.x, t.y];
        return (
          <Link
            key={t.id}
            href={t.to || `/projects/${t.id}`}
            className={`ob-thing ob-k-${t.pic || "other"}`}
            style={{ "--x": `${x}%`, "--y": `${y}%`, "--w": `${t.w}cqw`, "--r": "0deg" }}
            draggable={false}
            onPointerDown={(e) => down(e, t)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onClick={click}
            onKeyDown={(e) => key(e, t)}
            onFocus={() => router.prefetch(`/projects/${t.id}`)}
          >
            <span className="ob-body">
              <Body t={t} />
            </span>
            <span className="ob-label">
              {t.name || short(p)}
              {p.category === "Work in Progress" && <em>in progress</em>}
            </span>
          </Link>
        );
      })}
      <BigText className="ob-name" by="letter" text="alice picco" />
      <p className="ob-say">HCI researcher and designer, Amsterdam.</p>
      {moved && (
        <button type="button" className="ob-reset" onClick={() => setPos({})}>
          Put everything back
        </button>
      )}
    </div>
  );
};

const STATUS = (p) => (p.category === "Work in Progress" ? "In progress" : p.category === "Archive" ? "Earlier" : "Finished");
const COLS = [
  ["year", "Year"],
  ["title", "Title"],
  ["line", "What it is"],
  ["team", "Team"],
  ["status", "Status"],
];

// the picture behind the list: the graphic part of the project, full screen and without words (design/list-pictures).
// Unobravo has its phone instead, on the breathing screen: one big shape and hardly a word.
const behind = (id) => ({ srcSet: `${withBase(`/images/list/${id}-1600.webp`)} 1600w, ${withBase(`/images/list/${id}.webp`)} 2400w`, sizes: "100vw", src: withBase(`/images/list/${id}-1600.webp`) });

const List = ({ projects, live }) => {
  const [sort, setSort] = useState(["year", -1]);
  const [only, setOnly] = useState("All");
  const [hot, setHot] = useState(null);
  // the practice open in the graph over the list: its projects are lit in the rows
  const [practice, setPractice] = useState(null);
  const lit = practice ? new Set(nodeOf(practice).work) : null;
  const rows = useMemo(
    () =>
      projects
        .map((p) => ({
          p,
          id: p.id,
          year: p.date.slice(0, 4),
          title: short(p),
          line: p.line,
          team: p.teamLabel || (p.collaborators?.length ? `Team of ${p.collaborators.length + 1}` : "Solo"),
          status: STATUS(p),
        }))
        .filter((r) => only === "All" || r.status === only)
        .sort((a, b) => sort[1] * (sort[0] === "year" ? a.p.date.localeCompare(b.p.date) : a[sort[0]].localeCompare(b[sort[0]]))),
    [projects, sort, only]
  );
  // a project pointed at in the graph shows its picture even when the filter hides its row
  const on = projects.find((p) => p.id === hot);
  // the pictures are fetched one after another as soon as the list is open, so pointing at a row shows its picture at once
  useEffect(() => {
    if (!window.matchMedia("(hover: hover)").matches) return undefined;
    let gone = false;
    (async () => {
      for (const p of projects) {
        if (gone) return;
        if (p.id === "20") continue;
        const im = new Image();
        Object.assign(im, { sizes: "100vw", srcset: behind(p.id).srcSet, src: behind(p.id).src });
        await im.decode().catch(() => {});
      }
    })();
    return () => {
      gone = true;
    };
  }, [projects]);
  return (
    <div className={`ob-list ${on ? "is-hot" : ""} ${lit ? "is-lit" : ""}`}>
      {on && (
        <div className="ob-backdrop" aria-hidden="true">
          {on.id === "20" ? (
            <div className="ob-clip"><PhoneMockup clip={`${BREATHE}.mp4`} poster={`${BREATHE}-poster.webp`} playing={live} /></div>
          ) : (
            <img key={on.id} {...behind(on.id)} alt="" draggable={false} />
          )}
        </div>
      )}
      <PracticeGraph projects={projects} short={short} active={practice} onActive={setPractice} hot={hot} onHot={setHot} />
      <div className="ob-filter" role="group" aria-label="Show">
        {["All", "Finished", "In progress", "Earlier"].map((f) => (
          <button key={f} type="button" aria-pressed={only === f} onClick={() => setOnly(f)}>
            {f} <span className="ob-count">{projects.filter((p) => f === "All" || STATUS(p) === f).length}</span>
          </button>
        ))}
      </div>
      <table onMouseLeave={() => setHot(null)}>
        <thead>
          <tr>
            {COLS.map(([k, label]) => (
              <th key={k} scope="col" className={`c-${k}`} aria-sort={sort[0] === k ? (sort[1] > 0 ? "ascending" : "descending") : "none"}>
                <button type="button" onClick={() => setSort(([c, d]) => [k, c === k ? -d : 1])}>
                  {label}
                  <span aria-hidden="true">{sort[0] === k ? (sort[1] > 0 ? " ↑" : " ↓") : ""}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} onMouseEnter={() => setHot(r.id)} className={`${hot === r.id ? "is-on" : ""} ${lit?.has(r.id) ? "is-of" : ""}`}>
              <td className="c-year">{r.year}</td>
              <td className="c-title">
                <Link href={`/projects/${r.id}`} onFocus={() => setHot(r.id)} onBlur={() => setHot(null)}>
                  {r.title}
                </Link>
              </td>
              <td className="c-line">{r.line}</td>
              <td className="c-team">{r.team}</td>
              <td className="c-status">{r.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export async function getStaticProps() {
  const keep = ["id", "title", "short", "category", "date", "collaborators", "line", "teamLabel"];
  const projects = portfolioData.projects.map((p) => Object.fromEntries(keep.filter((k) => p[k] !== undefined).map((k) => [k, p[k]])));
  return { props: { projects, about: portfolioData.about } };
}

// The view the address asks for, marked on <html> by the page's first script while the static page is still being read,
// so /#list is drawn with the list's room from the first picture instead of the objects first and then a jump
const VIEW_FIRST = `document.documentElement.dataset.view=location.hash==="#list"?"list":"objects"`;

const Objects = ({ projects, about }) => {
  // null until the address is read, which happens before the first picture the page's code draws
  const [view, setView] = useState(null);
  const shown = view || "objects";
  const motionSetting = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const live = motionSetting && !reduced;
  useIsomorphicLayoutEffect(() => {
    const read = () => setView(window.location.hash === "#list" ? "list" : "objects");
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  useIsomorphicLayoutEffect(() => {
    if (view) document.documentElement.dataset.view = view;
  }, [view]);
  // the 3D room tints the page edge and the browser bar with the light of the hour; leaving the homepage
  // gives them back their theme colour
  useEffect(
    () => () => {
      const h = document.documentElement;
      h.style.removeProperty("background-color");
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", h.dataset.theme === "dark" ? "#0E0E10" : "#D5D6DB");
    },
    []
  );
  useEffect(
    () => () => {
      delete document.documentElement.dataset.view;
    },
    []
  );
  // null until the browser is known, so nothing flashes
  const [three, setThree] = useState(null);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 900px)");
    // the scene's code starts downloading at once, while the rest settles
    if (wide.matches && window.location.hash !== "#list") load3D();
    const gl = canGL();
    const read = () => setThree(gl && wide.matches);
    read();
    wide.addEventListener("change", read);
    const el = document.documentElement;
    const theme = () => setDark(el.dataset.theme === "dark");
    theme();
    const ob = new MutationObserver(theme);
    ob.observe(el, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      wide.removeEventListener("change", read);
      ob.disconnect();
    };
  }, []);
  const pick = (v) => {
    setView(v);
    window.history.replaceState(window.history.state, "", v === "list" ? "#list" : window.location.pathname);
  };
  return (
    <div id="top" className={`ob-page is-${shown} min-h-screen bg-bone text-ink `}>
      <script dangerouslySetInnerHTML={{ __html: VIEW_FIRST }} />
      <Seo title="Alice Picco, HCI researcher & designer" description={about.lead} />
      <Header view={shown} pick={pick} />
      <main id="main-content" tabIndex={-1} className={live ? "ob-live" : ""}>
        <h1 className="sr-only">Alice Picco, HCI researcher and designer</h1>
        <section id="work" aria-label="Work" className={`ob-work scroll-mt-16 is-${shown}`}>
        {view === "list" ? <List projects={projects} live={live} /> : three === null ? (
          <Wait />
        ) : three ? (
          <Scene3D projects={projects} live={live} short={short} dark={dark} onFail={() => setThree(false)} />
        ) : (
          <Surface projects={projects} live={live} />
        )}
        </section>
        <section id="about" aria-label="About" className="br-about">
          <BigText className="br-big" text={about.lead} />
          {about.paragraphs.length > 0 && (
            <div className="br-cols">
              {about.paragraphs.map((t) => (
                <p key={t.slice(0, 20)}>{t}</p>
              ))}
            </div>
          )}
        </section>
        <Verbs practice={about.practice} projects={projects} short={short} />
      </main>
      <Footer />
    </div>
  );
};

export default Objects;
