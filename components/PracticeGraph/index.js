import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { nodeOf, labelOf } from "../Graph/data";
import { useIsomorphicLayoutEffect } from "../../utils";
import { AT, LINKS, ORDER, STEPS, stepOf, sideOf, linked, dotR, placeLeaves, placeVerb, nextOnMap, CLEAN } from "./geometry";
import s from "./graph.module.css";

// The practices and the projects that hang off them, as in the first versions of the site, drawn in the restyle.
// Wide screens get the hand-placed map; phones the practices by step. Both are in the page and CSS shows one, so
// nothing waits for the page's code to measure the screen.
//   active: the open practice (the list lights its projects); hot: the project pointed at, here or in the list
// It holds no state the list needs, so it can stand alone as a view of its own.
//
// Keyboard: the practices are one Tab stop. Arrow keys move between them (on the map to the nearest one that way, in
// the phone column up and down), and the one reached opens. Enter or Space pins it and takes focus into its projects,
// which can be reached only while their practice is pinned; Escape goes back to the practice, and once more unpins it.
// A click pins a practice, and a second click unpins it.

// max: wide enough for the longest name on one line (Collective Decision Making in Shared Spaces, about 365px)
const LEAF = { font: '500 18px "Host Grotesk", sans-serif', max: 380, line: 22, padY: 4 };
const cx = (...c) => c.filter(Boolean).join(" ");
const SIDE = { right: s.right, left: s.left, above: s.above, below: s.below };

// a name broken into lines no wider than max, measured in the page's own font, so the box the layout reserves is the
// box the name takes
let ctx = null;
const linesOf = (text, max = LEAF.max) => {
  if (typeof document === "undefined") return [text];
  ctx = ctx || document.createElement("canvas").getContext("2d");
  ctx.font = LEAF.font;
  const out = [];
  let cur = "";
  text.split(" ").forEach((w) => {
    const t = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(t).width > max) {
      out.push(cur);
      cur = w;
    } else cur = t;
  });
  out.push(cur);
  // two lines: the break that makes them most even, so no short word is left hanging at the end of the first
  if (out.length === 2) {
    const words = text.split(" ");
    let best = null;
    for (let i = 1; i < words.length; i += 1) {
      const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
      const w = Math.max(...pair.map((t) => ctx.measureText(t).width));
      if (w <= max && (!best || w < best.w)) best = { pair, w };
    }
    if (best) return best.pair.map((t) => ({ t, w: ctx.measureText(t).width }));
  }
  return out.map((t) => ({ t, w: ctx.measureText(t).width }));
};

const rel = (r, o) => [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top];
const grow = (b, m) => [b[0] - m, b[1] - m, b[2] + m, b[3] + m];

export default function PracticeGraph({ projects, short, active, onActive, hot, onHot }) {
  const [pinned, setPinned] = useState(null);
  const pin = useRef(null);
  const timer = useRef(null);
  const field = useRef(null);
  const els = useRef({});
  const [leaves, setLeaves] = useState(null);
  const [size, setSize] = useState(null);
  // the practice that holds the map's one Tab stop
  const [cur, setCur] = useState(ORDER[0]);
  const intoLeaves = useRef(null);

  const workOf = (id) => nodeOf(id).work.map((pid) => projects.find((p) => p.id === pid)).filter(Boolean);
  const near = active ? linked(active) : new Set();
  const hotIn = (id) => hot && nodeOf(id).work.includes(hot);
  const step = active ? stepOf(active).id : null;
  const onMap = () => Boolean(field.current?.offsetWidth);
  const button = (id) => els.current[`${onMap() ? "b" : "c"}-${id}`];

  // pointing: a practice opens at once from rest; moving on to another waits a moment, so passing over one on the way
  // to a project does not switch the map. Leaving the graph goes back to the practice that was pinned, if any.
  const enter = (e, id) => {
    if (e.pointerType === "touch") return;
    clearTimeout(timer.current);
    if (!active || active === id) onActive(id);
    else timer.current = setTimeout(() => onActive(id), 120);
  };
  const leaveNode = () => clearTimeout(timer.current);
  const leaveAll = (e) => {
    if (e.pointerType === "touch") return;
    clearTimeout(timer.current);
    onActive(pin.current);
  };
  const setPin = (id) => {
    pin.current = id;
    setPinned(id);
    onActive(id);
  };
  const focusOut = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    onActive(pin.current);
  };
  const practiceKeys = (e, id) => {
    // Enter or Space: pin it and go into its projects (Escape comes back, and once more unpins)
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      intoLeaves.current = id;
      if (pin.current === id) {
        const list = document.getElementById(`${onMap() ? "pg" : "pc"}-${id}`);
        list?.querySelector("a")?.focus();
        intoLeaves.current = null;
      } else setPin(id);
      return;
    }
    let next = null;
    if (e.key === "Home") next = ORDER[0];
    else if (e.key === "End") next = ORDER[ORDER.length - 1];
    else if (e.key.startsWith("Arrow")) {
      if (onMap()) next = nextOnMap(id, e.key, field.current.offsetWidth, field.current.offsetHeight);
      else {
        const i = ORDER.indexOf(id) + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1);
        next = ORDER[Math.max(0, Math.min(ORDER.length - 1, i))];
      }
    }
    if (!next) return;
    e.preventDefault();
    button(next)?.focus();
  };
  const leafKeys = (e, id) => {
    const list = [...e.currentTarget.closest("ul").querySelectorAll("a")];
    const i = list.indexOf(e.currentTarget);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      list[Math.max(0, Math.min(list.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onHot(null);
      button(id)?.focus();
    }
  };
  const sectionKeys = (e) => {
    if (e.key !== "Escape") return;
    setPin(null);
    onHot(null);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // the map's field and the phone column: the projects are placed again when either changes size
  const col = useRef(null);
  useEffect(() => {
    const ro = new ResizeObserver(() => setSize(`${field.current.offsetWidth}x${field.current.offsetHeight}:${col.current.offsetWidth}`));
    ro.observe(field.current);
    ro.observe(col.current);
    return () => ro.disconnect();
  }, []);

  // Phones: an open practice's projects go under the line its name is on, hanging from its point. Where that line
  // ends is read from the page with the projects not yet in, then they go in, before the screen is drawn.
  const [colAt, setColAt] = useState(null);
  useIsomorphicLayoutEffect(() => {
    if (!active || onMap()) return;
    if (colAt && colAt.id === active && colAt.size === size) return;
    const li = els.current[`c-${active}`]?.parentElement;
    if (!li) return;
    const line = [...li.parentElement.children].filter((e) => e.offsetTop === li.offsetTop);
    setColAt({ id: active, size, after: line[line.length - 1].dataset.id, x: li.offsetLeft - li.parentElement.offsetLeft });
  }, [active, size, colAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Where a practice's projects go, from the boxes on screen. Worked out once per practice and size, ahead of time in
  // idle moments after the list is drawn, so pointing at a practice opens it at once. The search pauses after each try
  // (a generator), so the work ahead of time fits in the idle moments and never holds up the page.
  const cache = useRef(new Map());
  function* search(id) {
    const f = field.current;
    const key = `${id}|${size}`;
    const o = f.getBoundingClientRect();
    const at = (n) => [(AT[n][0] / 100) * o.width, (AT[n][1] / 100) * o.height];
    const box = (k, m, mx = m) => {
      const b = rel(els.current[k].getBoundingClientRect(), o);
      return [b[0] - mx, b[1] - m, b[2] + mx, b[3] + m];
    };
    const links = LINKS.map((l) => ({ seg: [...at(l.a), ...at(l.b)], near: l.a === id || l.b === id }));
    const bounds = grow(rel(f.parentElement.getBoundingClientRect(), o), -2);
    // the step's word: over or under the name, where no link runs through it
    const c = at(id);
    const dot = box(`d-${id}`, 0);
    const label = box(`l-${id}`, 0);
    const v = els.current[`v-${id}`];
    const verb = placeVerb({
      w: v.offsetWidth,
      h: v.offsetHeight,
      label,
      above: Math.min(dot[1], label[1]),
      below: Math.max(dot[3], label[3]),
      side: sideOf(id),
      boxes: ORDER.flatMap((n) => [box(`d-${n}`, 4), ...(n === id ? [] : [box(`l-${n}`, 4)])]),
      links: links.map((k) => k.seg),
      bounds,
    });
    // what no name may cover, with m px of air over and under it and three times that to the sides, so a project's
    // name never reads as the end of a practice's name on the same line
    const boxesAt = (m) => [...ORDER.flatMap((n) => [box(`d-${n}`, m, 3 * m), box(`l-${n}`, m, 3 * m)]), grow(verb, m)];
    // what no line should run through: the other points, every name, the open practice's own tag whole (a line under
    // its corner would seem to start from the tag), its step
    const lineBoxes = [...ORDER.flatMap((n) => (n === id ? [] : [box(`d-${n}`, 3), box(`l-${n}`, -3)])), box(`l-${id}`, 2), grow(verb, 2)];
    const itemsAt = (max) =>
      workOf(id).map((p) => {
        const lines = linesOf(short(p), max);
        return { id: p.id, lines, w: Math.max(...lines.map((l) => l.w)) + 2, h: lines.length * LEAF.line + LEAF.padY * 2, line: LEAF.line, padY: LEAF.padY };
      });
    // the lines leave from the outer end of the open name when it stands on that side, or from the point's rim, so a
    // column can also stand over or under the name
    const side = sideOf(id);
    const origins = [
      { dir: 1, at: [dot[2], c[1]], min: side === "right" ? 16 : 40 },
      { dir: -1, at: [dot[0], c[1]], min: side === "left" ? 16 : 40 },
    ];
    if (side === "right") origins.push({ dir: 1, at: [label[2], c[1]], min: 40 });
    if (side === "left") origins.push({ dir: -1, at: [label[0], c[1]], min: 40 });
    // the first clear place wins: one column, with air around the other names, then with less, then with long names
    // in narrower lines; then the same in two columns. Failing all, the least bad.
    const tries = [[8, LEAF.max], [8, 250], [3, LEAF.max], [3, 200]];
    // splits: how many names the first column holds (0: one column)
    const n = nodeOf(id).work.length;
    const splits = [0, ...Array.from({ length: n - 1 }, (_, i) => i + 1)];
    let best = null;
    search: for (const split of splits) {
      for (const [m, max] of tries) {
        const b = placeLeaves({ origins, items: itemsAt(max), boxes: boxesAt(m), lineBoxes, links, bounds, split });
        if (!best || b.cost < best.cost) best = b;
        if (b.cost < CLEAN) break search;
        yield;
      }
    }
    const k = (l) => ({ ...l, x: l.x - c[0], y: l.y - c[1], top: l.top - c[1], from: [l.from[0] - c[0], l.from[1] - c[1]] });
    const out = { id, list: best.leaves.map(k), verb: [verb[0] - c[0], verb[1] - c[1]] };
    cache.current.set(key, out);
    return out;
  }
  // now: from the cache, or the whole search at once
  const leavesFor = (id) => {
    const hit = cache.current.get(`${id}|${size}`);
    if (hit) return hit;
    const job = search(id);
    let r = job.next();
    while (!r.done) r = job.next();
    return r.value;
  };
  useIsomorphicLayoutEffect(() => {
    setLeaves(active && onMap() ? leavesFor(active) : null);
  }, [active, size]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!onMap()) return undefined;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 50));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const queue = [...ORDER];
    let job = null;
    let handle;
    // one try at a time, for as long as the idle moment lasts
    const next = (deadline) => {
      for (;;) {
        if (!job) {
          const id = queue.shift();
          if (!id) return;
          if (cache.current.has(`${id}|${size}`)) continue;
          job = search(id);
        }
        if (job.next().done) job = null;
        if (!deadline || deadline.timeRemaining() < 15) break;
      }
      handle = idle(next);
    };
    handle = idle(next);
    return () => cancel(handle);
  }, [size]); // eslint-disable-line react-hooks/exhaustive-deps

  // Enter on a practice: once its projects are drawn, focus goes to the first
  useEffect(() => {
    const id = intoLeaves.current;
    if (!id || pinned !== id) return;
    const list = document.getElementById(`${onMap() ? "pg" : "pc"}-${id}`);
    if (!list) return;
    intoLeaves.current = null;
    list.querySelector("a")?.focus();
  }, [pinned, leaves]); // eslint-disable-line react-hooks/exhaustive-deps

  const leafProps = (p, owner) => ({
    href: `/projects/${p.id}`,
    tabIndex: pinned === owner ? 0 : -1,
    onPointerEnter: (e) => e.pointerType !== "touch" && onHot(p.id),
    onPointerLeave: (e) => e.pointerType !== "touch" && onHot(null),
    onFocus: () => onHot(p.id),
    onBlur: () => onHot(null),
    onKeyDown: (e) => leafKeys(e, owner),
  });
  // pre: "pg" in the map, "pc" in the phone column, so the two never share an id
  const practiceProps = (id, pre) => ({
    type: "button",
    tabIndex: cur === id ? 0 : -1,
    "aria-expanded": active === id,
    "aria-controls": active === id ? `${pre}-${id}` : undefined,
    onFocus: () => {
      clearTimeout(timer.current);
      setCur(id);
      onActive(id);
    },
    onClick: () => setPin(pin.current === id ? null : id),
    onKeyDown: (e) => practiceKeys(e, id),
  });
  const n = (id) => nodeOf(id).work.length;
  const name = (id) => (
    <>
      {labelOf(id)}
      <span className={s.count} aria-hidden="true">
        {n(id)}
      </span>
      <span className="sr-only">{`, ${n(id)} ${n(id) === 1 ? "project" : "projects"}`}</span>
    </>
  );
  const shown = leaves && leaves.id === active ? leaves : null;

  return (
    <section className={cx(s.graph, active && s.isOpen)} aria-labelledby="pg-title" onKeyDown={sectionKeys} onBlur={focusOut}>
      <h2 id="pg-title" className="sr-only">
        Practices
      </h2>

      {/* ——— wide screens: the map ——— */}
      <div className={s.map} onPointerLeave={leaveAll}>
        <div className={s.field} ref={field} role="toolbar" aria-labelledby="pg-title">
          <svg className={s.links} aria-hidden="true">
            {LINKS.map((l) => (
              <line
                key={l.key}
                className={cx(s.link, active && (l.a === active || l.b === active) && s.isNear)}
                x1={`${AT[l.a][0]}%`}
                y1={`${AT[l.a][1]}%`}
                x2={`${AT[l.b][0]}%`}
                y2={`${AT[l.b][1]}%`}
              />
            ))}
          </svg>
          {ORDER.map((id) => {
            const open = active === id;
            return (
              <div
                key={id}
                className={cx(s.node, SIDE[sideOf(id)], open && s.isActive, near.has(id) && s.isNear, pinned === id && s.isPinned, hotIn(id) && s.isHotOf)}
                style={{ left: `${AT[id][0]}%`, top: `${AT[id][1]}%`, "--r": `${dotR(id)}px` }}
              >
                {/* the step an open practice belongs to, by its name (at rest a step word by one practice read as that
                    practice's name, so the steps are named only here and in the phone column) */}
                <span
                  ref={(el) => (els.current[`v-${id}`] = el)}
                  className={cx(s.verb, open && s.isShown)}
                  style={open && shown ? { left: shown.verb[0], top: shown.verb[1] } : undefined}
                  aria-hidden="true"
                >
                  {stepOf(id).label.toLowerCase()}
                </span>
                <button {...practiceProps(id, "pg")} ref={(el) => (els.current[`b-${id}`] = el)} className={s.practice} onPointerEnter={(e) => enter(e, id)} onPointerLeave={leaveNode}>
                  <span className={s.dot} ref={(el) => (els.current[`d-${id}`] = el)} aria-hidden="true" />
                  <span className={s.label} ref={(el) => (els.current[`l-${id}`] = el)}>
                    {name(id)}
                  </span>
                </button>
                {open && shown && (
                  <>
                    <svg className={s.wires} aria-hidden="true">
                      {shown.list.map((l, i) => (
                        <line key={l.id} x1={l.from[0]} y1={l.from[1]} x2={l.x} y2={l.y} style={{ "--len": `${Math.ceil(Math.hypot(l.x - l.from[0], l.y - l.from[1]))}px`, "--i": i }} />
                      ))}
                    </svg>
                    <ul id={`pg-${id}`} className={s.leaves} aria-label={`Projects: ${labelOf(id)}`}>
                      {shown.list.map((l, i) => (
                        <li key={l.id} className={cx(s.leaf, l.dir < 0 && s.toLeft, hot === l.id && s.isHot)} style={{ left: l.x, top: l.top, "--i": i }}>
                          <Link {...leafProps({ id: l.id }, id)}>
                            <span className={s.mark} aria-hidden="true" />
                            <span className={s.name}>
                              {l.lines.map((ln, k) => (
                                <React.Fragment key={k}>
                                  {k > 0 && <br />}
                                  {ln.t}
                                </React.Fragment>
                              ))}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ——— phones: the practices by step, side by side where they fit; an open one's projects under its line ——— */}
      <div className={s.col} ref={col} role="toolbar" aria-orientation="vertical" aria-labelledby="pg-title">
        {STEPS.map((c) => {
          const open = c.skills.includes(active) ? active : null;
          return (
            <div key={c.id} className={s.step} role="group" aria-labelledby={`pg-step-${c.id}`}>
              <span id={`pg-step-${c.id}`} className={cx(s.stepName, step === c.id && s.isStep)}>
                {c.label.toLowerCase()}
              </span>
              <div>
                <ul className={s.rows}>
                  {c.skills.map((id) => (
                    <React.Fragment key={id}>
                      <li data-id={id} className={cx(s.row, active === id && s.isActive, near.has(id) && s.isNear, hotIn(id) && s.isHotOf)} style={{ "--r": `${dotR(id)}px` }}>
                        <button {...practiceProps(id, "pc")} className={s.practice} ref={(el) => (els.current[`c-${id}`] = el)}>
                          <span className={s.dot} aria-hidden="true" />
                          <span className={s.label}>{name(id)}</span>
                        </button>
                      </li>
                      {open && colAt && colAt.id === open && colAt.size === size && colAt.after === id && (
                        <li role="none" className={s.colOpen}>
                          <ul id={`pc-${open}`} className={s.colLeaves} style={{ marginLeft: colAt.x + dotR(open) - 0.75 }} aria-label={`Projects: ${labelOf(open)}`}>
                            {workOf(open).map((p, i) => (
                              <li key={p.id} className={s.leaf} style={{ "--i": i }}>
                                <Link {...leafProps(p, open)}>
                                  <span className={s.mark} aria-hidden="true" />
                                  <span className={s.name}>{short(p)}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </li>
                      )}
                    </React.Fragment>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
