import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import dynamic from "next/dynamic";
import Seo from "../components/Seo";
import A11yControls from "../components/A11yControls";
import BigText from "../components/BigText";
import PhoneMockup from "../components/PhoneMockup";
import { labelOf, skillsOfProject } from "../components/Graph/data";
import portfolioData from "../data/portfolio.json";
import { withBase, useMotionOn, usePrefersReducedMotion } from "../utils";

// the 3D scene loads only in the browser; small screens and browsers without WebGL get the flat things
const Scene3D = dynamic(() => import("../components/Scene3D"), { ssr: false });
const canGL = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch (e) {
    return false;
  }
};

// Draft homepage: the projects as things on a surface (drag them, click to open), or as one sortable table.
const PHONE = "section medita breathe".split(" ").map((x) => `/images/projects/unobravo/motion-${x}.mp4`);
const O = "/images/objects/";
const img = (f, cls = "") => <img src={withBase(f)} alt="" draggable={false} className={cls} />;

// x, y: centre, in % of the stage; w: width in % of the stage
const THINGS = [
  { id: "18", x: 66, y: 72, w: 24, pic: "car" },
  { id: "20", x: 44, y: 42, w: 14, phone: true },
  { id: "0", x: 90, y: 40, w: 11, pic: "bronze" },
  { id: "12", x: 24, y: 72, w: 17, memes: true },
  { id: "11", x: 11, y: 36, w: 14, pic: "tag" },
  { id: "17", x: 59, y: 32, w: 11, pic: "rijks" },
  { id: "14", x: 76, y: 28, w: 17, pic: "screen" },
  { id: "22", x: 27, y: 30, w: 8, pic: "switch" },
];

const Body = ({ t, live }) => {
  if (t.phone) return <PhoneMockup clips={PHONE} playing={live} />;
  if (t.memes) return <div className="ob-memes">{["troll", "pepe", "gusta", "doge"].map((m) => <span key={m}>{img(`${O}meme-${m}.webp`)}</span>)}</div>;
  return img(`${O}flat-${t.pic}.webp`);
};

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
            href={`/projects/${t.id}`}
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
              <Body t={t} live={live} />
            </span>
            <span className="ob-label">
              {short(p)}
              {p.category === "Work in Progress" && <em>in progress</em>}
            </span>
          </Link>
        );
      })}
      <BigText className="ob-name" by="letter" text="alice picco" live={live} />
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
  ["skills", "What I did"],
  ["team", "Team"],
  ["status", "Status"],
];

const List = ({ projects, live }) => {
  const [sort, setSort] = useState(["year", -1]);
  const [only, setOnly] = useState("All");
  const [hot, setHot] = useState(null);
  const rows = useMemo(
    () =>
      projects
        .map((p) => ({
          p,
          id: p.id,
          year: p.date.slice(0, 4),
          title: short(p),
          skills: skillsOfProject(p.id).map((s) => labelOf(s.id)).slice(0, 3).join(", ") || (p.tags || []).slice(0, 3).join(", "),
          team: p.collaborators?.length ? `Team of ${p.collaborators.length + 1}` : "Solo",
          status: STATUS(p),
        }))
        .filter((r) => only === "All" || r.status === only)
        .sort((a, b) => sort[1] * (sort[0] === "year" ? a.p.date.localeCompare(b.p.date) : a[sort[0]].localeCompare(b[sort[0]]))),
    [projects, sort, only]
  );
  const on = rows.find((r) => r.id === hot)?.p;
  const still = on && (on.homeCard || on.cardWebp || on.cardImage || on.imageSrc);
  const shown = on && (on.id === "20" || still);
  const clip = on && live && on.video?.src;
  return (
    <div className={`ob-list ${shown ? "is-hot" : ""}`}>
      {shown && (
        <div className="ob-backdrop" aria-hidden="true">
          {on.id === "20" ? (
            <div className="ob-clip"><PhoneMockup clips={PHONE} playing={live} /></div>
          ) : clip ? (
            <div className="ob-clip"><video key={clip} src={withBase(clip)} autoPlay muted loop playsInline /></div>
          ) : (
            img(on.id === "14" && live ? "/images/projects/14-loop43.webp" : still)
          )}
        </div>
      )}
      <div className="ob-filter" role="group" aria-label="Show">
        {["All", "Finished", "In progress", "Earlier"].map((f) => (
          <button key={f} type="button" aria-pressed={only === f} onClick={() => setOnly(f)}>
            {f}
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
            <tr key={r.id} onMouseEnter={() => setHot(r.id)} className={hot === r.id ? "is-on" : ""}>
              <td className="c-year">{r.year}</td>
              <td className="c-title">
                <Link href={`/projects/${r.id}`} onFocus={() => setHot(r.id)} onBlur={() => setHot(null)}>
                  {r.title}
                </Link>
              </td>
              <td className="c-skills">{r.skills}</td>
              <td className="c-team">{r.team}</td>
              <td className="c-status">{r.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const Objects = () => {
  const [view, setView] = useState("objects");
  const motionSetting = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const live = motionSetting && !reduced;
  useEffect(() => {
    const read = () => setView(window.location.hash === "#list" ? "list" : "objects");
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  // null until the browser is known, so nothing flashes
  const [three, setThree] = useState(null);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 900px)");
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
    <div id="top" className={`ob-page is-${view} min-h-screen bg-bone text-ink ${live ? "ob-moves" : ""}`}>
      <Seo title="Alice Picco, HCI researcher & designer" description={portfolioData.about.lead} />
      <header className="br-head">
        <p>HCI researcher and designer, Amsterdam</p>
        <nav aria-label="Main">
          <button type="button" aria-pressed={view === "list"} onClick={() => pick(view === "list" ? "objects" : "list")}>
            {view === "list" ? "objects" : "list"}
          </button>
          <a href="#about">about</a>
          <Link href="/resume">cv</Link>
          <Link href="/contact">contact</Link>
        </nav>
      </header>
      <main id="main-content" tabIndex={-1} className={live ? "ob-live" : ""}>
        <h1 className="sr-only">Alice Picco, HCI researcher and designer</h1>
        <section id="work" aria-label="Work" className={`ob-work scroll-mt-16 is-${view}`}>
        {view === "list" ? <List projects={portfolioData.projects} live={live} /> : three === null ? (
          <div className="sc-stage" />
        ) : three ? (
          <Scene3D projects={portfolioData.projects} live={live} short={short} dark={dark} onFail={() => setThree(false)} />
        ) : (
          <Surface projects={portfolioData.projects} live={live} />
        )}
        </section>
        <section id="about" aria-label="About" className="br-about">
          <BigText className="br-big" text={portfolioData.about.lead} live={live} />
          <div className="br-cols">
            {portfolioData.about.paragraphs.map((t) => (
              <p key={t.slice(0, 20)}>{t}</p>
            ))}
          </div>
        </section>
        <section aria-label="How I work" className="br-how">
          {portfolioData.about.practice.map((p) => (
            <div key={p.title}>
              <BigText as="h2" by="letter" text={p.title} live={live} />
              <p>{p.items}</p>
            </div>
          ))}
        </section>
      </main>
      <footer className="br-foot">
        <Link href="/contact" className="br-huge">
          <BigText as="span" by="letter" text="contact" live={live} />
        </Link>
        <div>
          <A11yControls compact />
          <nav aria-label="Footer">
            <a href="#top">top</a>
            <a href="#about">about</a>
            <Link href="/resume">cv</Link>
            <Link href="/accessibility">accessibility</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default Objects;
