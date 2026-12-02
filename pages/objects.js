import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import dynamic from "next/dynamic";
import Seo from "../components/Seo";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import Header from "../components/Header";
import Footer from "../components/Footer";
import About from "../components/About";
import Journey from "../components/Journey";
import Archive from "../components/Archive";
import PhoneMockup from "../components/PhoneMockup";
import { labelOf, skillsOfProject } from "../components/Graph/data";
import portfolioData from "../data/portfolio.json";
import { withBase, byDateDesc, useMotionOn, usePrefersReducedMotion } from "../utils";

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
const PHONE = "splash section booked medita breathe call".split(" ").map((x) => `/images/projects/unobravo/motion-${x}.mp4`);
const O = "/images/objects/";
const img = (f, cls = "") => <img src={withBase(f)} alt="" draggable={false} className={cls} />;

// the rover turns to face the pointer: 36 views in one 9 x 4 sheet
const Rover = ({ live }) => {
  const el = useRef(null);
  useEffect(() => {
    if (!live) return undefined;
    const move = (e) => {
      const r = el.current.getBoundingClientRect();
      const a = Math.atan2(e.clientX - (r.left + r.width / 2), Math.max(60, e.clientY - (r.top + r.height / 2) + 260));
      const i = (Math.round((a / (Math.PI * 2)) * 36) + 36) % 36;
      el.current.style.backgroundPosition = `${((i % 9) / 8) * 100}% ${(Math.floor(i / 9) / 3) * 100}%`;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [live]);
  return <div ref={el} className="ob-rover" style={{ backgroundImage: `url(${withBase(`${O}rover.webp`)})` }} />;
};

// x, y: centre, in % of the stage; w: width in % of the stage
const THINGS = [
  { id: "11", x: 9.5, y: 27, w: 11, r: -4, kind: "tag" },
  { id: "12", x: 26, y: 23, w: 16, r: 0, kind: "memes" },
  { id: "13", x: 29, y: 60, w: 17, r: 3, kind: "record" },
  { id: "20", x: 46, y: 40, w: 14.5, r: 0, kind: "phone" },
  { id: "14", x: 64.5, y: 24, w: 18, r: 0, kind: "wall" },
  { id: "18", x: 66, y: 66, w: 26, r: 0, kind: "rover" },
  { id: "0", x: 89, y: 33, w: 8.5, r: 5, kind: "bronze" },
  { id: "17", x: 89, y: 80, w: 15, r: -3, kind: "poster" },
  { id: "22", x: 46, y: 89, w: 13, r: -1.5, kind: "card" },
];

const Body = ({ kind, project, live }) => {
  if (kind === "phone") return <PhoneMockup clips={PHONE} playing={live} />;
  if (kind === "rover") return <Rover live={live} />;
  if (kind === "tag")
    return (
      <div className="ob-tag">
        <i />
        {img(`${O}coat.webp`)}
      </div>
    );
  if (kind === "memes") return <div className="ob-memes">{["troll", "pepe", "gusta", "doge"].map((m) => <span key={m}>{img(`${O}meme-${m}.webp`)}</span>)}</div>;
  if (kind === "record")
    return (
      <div className="ob-flip">
        <div className="ob-front">{img(`${O}record.webp`)}</div>
        <div className="ob-back">
          <b>9,882</b>
          <span>scans of lesbian and feminist activism, 1976-2015</span>
        </div>
      </div>
    );
  if (kind === "wall") return <div className="ob-wall">{img(live ? "/images/projects/14-loop43.webp" : project.cardWebp)}</div>;
  if (kind === "bronze") return <div className="ob-bronze">{img(`${O}bronze.webp`)}</div>;
  if (kind === "poster") return <div className="ob-poster">{img(`${O}poster.webp`)}</div>;
  return (
    <div className="ob-card">
      <span>Collective Decisions in Shared Spaces</span>
      <i>MSc thesis, in progress</i>
    </div>
  );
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
            className={`ob-thing ob-k-${t.kind}`}
            style={{ "--x": `${x}%`, "--y": `${y}%`, "--w": `${t.w}cqw`, "--r": `${t.r}deg` }}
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
              <Body kind={t.kind} project={p} live={live} />
            </span>
            <span className="ob-label">{short(p)}</span>
          </Link>
        );
      })}
      <p className="ob-say">
        I&rsquo;m an HCI researcher and designer. These are things I made. <span>Drag them around, or open one.</span>
      </p>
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
  const all = useMemo(() => [...portfolioData.projects].sort(byDateDesc), []);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => clearTimeout(t);
  }, [view, three]);
  const pick = (v) => {
    setView(v);
    window.history.replaceState(window.history.state, "", v === "list" ? "#list" : window.location.pathname);
  };
  return (
    <div id="top" className="ob-page min-h-screen bg-bone text-ink">
      <Seo title="Alice Picco, HCI researcher & designer" description={portfolioData.about.lead} />
      <Header />
      <main id="main-content" tabIndex={-1} className={live ? "ob-live" : ""}>
        <h1 className="sr-only">Alice Picco, HCI researcher and designer</h1>
        <section id="work" aria-label="Work" className={`ob-work scroll-mt-16 is-${view}`}>
        <div className="ob-switch" role="group" aria-label="View the work as">
          {["objects", "list"].map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => pick(v)}>
              {v}
            </button>
          ))}
        </div>
        {view === "list" ? <List projects={portfolioData.projects} live={live} /> : three === null ? (
          <div className="sc-stage" />
        ) : three ? (
          <Scene3D projects={portfolioData.projects} live={live} short={short} dark={dark} onFail={() => setThree(false)} />
        ) : (
          <Surface projects={portfolioData.projects} live={live} />
        )}
        </section>
        <About />
        <Journey projects={all.filter((p) => p.category !== "Archive")} />
        <Archive projects={all.filter((p) => p.category === "Archive")} />
      </main>
      <Footer />
    </div>
  );
};

export default Objects;
