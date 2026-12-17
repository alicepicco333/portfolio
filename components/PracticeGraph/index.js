import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { nodeOf, labelOf } from "../Graph/data";
import { useIsomorphicLayoutEffect } from "../../utils";
import { AT, LINKS, ORDER, STEPS, stepOf, linked, dotR, placeLeaves, colCentres, arcD } from "./geometry";
import s from "./graph.module.css";

// The practices and the projects that hang off them, as in the first versions of the site, drawn in the restyle.
// Wide screens get the hand-placed map; phones a column by step with the links as arcs. Both are in the page and CSS
// shows one, so nothing waits for the page's code to measure the screen.
//   active: the open practice (the list lights its projects); hot: the project pointed at, here or in the list
// It holds no state the list needs, so it can stand alone as a view of its own.

const LEAF = { font: '500 18px "Host Grotesk", sans-serif', max: 250, line: 22, padY: 4 };
const cx = (...c) => c.filter(Boolean).join(" ");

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
  const col = useRef(null);
  const [arcsAt, setArcsAt] = useState(colCentres);

  const workOf = (id) => nodeOf(id).work.map((pid) => projects.find((p) => p.id === pid)).filter(Boolean);
  const near = active ? linked(active) : new Set();
  const hotIn = (id) => hot && nodeOf(id).work.includes(hot);
  const step = active ? stepOf(active).id : null;

  // pointing: a practice opens at once from rest; moving on to another waits a moment, so passing over one on the way
  // to a project does not switch the map. Leaving the graph goes back to the practice that was picked, if any.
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
  const pick = (id) => {
    pin.current = pin.current === id ? null : id;
    setPinned(pin.current);
    onActive(pin.current);
  };
  const focusOut = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    onActive(pin.current);
  };
  const keys = (e) => {
    if (e.key !== "Escape") return;
    pin.current = null;
    setPinned(null);
    onActive(null);
    onHot(null);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // the map's field and the phone column: the projects and the arcs are placed again when either changes size
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      const [f, c] = [field.current, col.current];
      setSize(`${f.offsetWidth}x${f.offsetHeight}:${c.offsetWidth}x${c.offsetHeight}`);
    });
    ro.observe(field.current);
    ro.observe(col.current);
    return () => ro.disconnect();
  }, []);

  // Where a practice's projects go, from the boxes on screen. Worked out once per practice and size, ahead of time in
  // idle moments after the list is drawn, so pointing at a practice opens it at once.
  const cache = useRef(new Map());
  const leavesFor = (id) => {
    const f = field.current;
    const key = `${id}|${size}`;
    if (cache.current.has(key)) return cache.current.get(key);
    const o = f.getBoundingClientRect();
    const at = (n) => [(AT[n][0] / 100) * o.width, (AT[n][1] / 100) * o.height];
    const box = (k, m, mx = m) => {
      const b = rel(els.current[k].getBoundingClientRect(), o);
      return [b[0] - mx, b[1] - m, b[2] + mx, b[3] + m];
    };
    // what no name may cover, with m px of air over and under it and three times that to the sides, so a project's
    // name never reads as the end of a practice's name on the same line
    const boxesAt = (m) => [...ORDER.flatMap((n) => [box(`d-${n}`, m, 3 * m), box(`l-${n}`, m, 3 * m)]), box(`v-${id}`, m, 3 * m)];
    // what no line should run through: the other points, every name, the open practice's step
    const lineBoxes = [...ORDER.flatMap((n) => (n === id ? [] : [box(`d-${n}`, 3)])), ...ORDER.map((n) => box(`l-${n}`, -3)), box(`v-${id}`, 2)];
    const links = LINKS.map((l) => ({ seg: [...at(l.a), ...at(l.b)], near: l.a === id || l.b === id }));
    const bounds = grow(rel(f.parentElement.getBoundingClientRect(), o), -2);
    const itemsAt = (max) =>
      workOf(id).map((p) => {
        const lines = linesOf(short(p), max);
        return { id: p.id, lines, w: Math.max(...lines.map((l) => l.w)) + 2, h: lines.length * LEAF.line + LEAF.padY * 2, line: LEAF.line, padY: LEAF.padY };
      });
    // the lines leave from the right end of the open name, or from the left of its point
    const c = at(id);
    const origins = { 1: [box(`l-${id}`, 0)[2], c[1]], [-1]: [box(`d-${id}`, 0)[0], c[1]] };
    // the first clear place wins: with air around the other names, then with less, then with long names in
    // narrower lines
    let best = null;
    for (const [m, max] of [[8, LEAF.max], [8, 200], [3, LEAF.max], [3, 200], [3, 160]]) {
      const b = placeLeaves({ origins, items: itemsAt(max), boxes: boxesAt(m), lineBoxes, links, bounds });
      if (!best || b.cost < best.cost) best = b;
      if (b.cost < 1e5) break;
    }
    const k = (l) => ({ ...l, x: l.x - c[0], y: l.y - c[1], top: l.top - c[1] });
    const out = { id, from: [best.from[0] - c[0], best.from[1] - c[1]], list: best.leaves.map(k) };
    cache.current.set(key, out);
    return out;
  };
  useIsomorphicLayoutEffect(() => {
    setLeaves(active && field.current?.offsetWidth ? leavesFor(active) : null);
  }, [active, size]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!field.current?.offsetWidth) return undefined;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 50));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const queue = [...ORDER];
    let handle;
    const next = () => {
      const id = queue.shift();
      if (!id) return;
      leavesFor(id);
      handle = idle(next);
    };
    handle = idle(next);
    return () => cancel(handle);
  }, [size]); // eslint-disable-line react-hooks/exhaustive-deps

  // the phone column: where each practice's point is, once the rows are laid out (an open practice pushes the rest down)
  useIsomorphicLayoutEffect(() => {
    const c = col.current;
    if (!c || !c.offsetWidth) return;
    const o = c.getBoundingClientRect();
    const at = {};
    ORDER.forEach((id) => {
      const r = els.current[`c-${id}`].getBoundingClientRect();
      at[id] = Math.round(r.top - o.top + r.height / 2);
    });
    setArcsAt({ at, height: Math.round(o.height) });
  }, [active, size]);

  const leafProps = (p) => ({
    href: `/projects/${p.id}`,
    onPointerEnter: (e) => e.pointerType !== "touch" && onHot(p.id),
    onPointerLeave: (e) => e.pointerType !== "touch" && onHot(null),
    onFocus: () => onHot(p.id),
    onBlur: () => onHot(null),
  });
  // pre: "pg" in the map, "pc" in the phone column, so the two never share an id
  const practiceProps = (id, pre) => ({
    type: "button",
    "aria-expanded": active === id,
    "aria-controls": active === id ? `${pre}-${id}` : undefined,
    onFocus: () => {
      clearTimeout(timer.current);
      onActive(id);
    },
    onClick: () => pick(id),
  });
  const count = (id) => <span className="sr-only">{`, ${nodeOf(id).work.length} ${nodeOf(id).work.length === 1 ? "project" : "projects"}`}</span>;
  const shown = leaves && leaves.id === active ? leaves : null;

  return (
    <section className={cx(s.graph, active && s.isOpen)} aria-labelledby="pg-title" onKeyDown={keys} onBlur={focusOut}>
      <h2 id="pg-title" className="sr-only">
        Practices
      </h2>

      {/* ——— wide screens: the map ——— */}
      <div className={s.map} onPointerLeave={leaveAll}>
        <div className={s.field} ref={field}>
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
          {/* the step an open practice belongs to, over its name (at rest a step word over one practice read as that
              practice's name, so the steps are named only here and in the phone column) */}
          {ORDER.map((id) => (
            <span
              key={id}
              ref={(el) => (els.current[`v-${id}`] = el)}
              className={cx(s.verb, active === id && s.isShown)}
              style={{ left: `${AT[id][0]}%`, top: `${AT[id][1]}%`, "--r": `${dotR(id)}px` }}
              aria-hidden="true"
            >
              {stepOf(id).label.toLowerCase()}
            </span>
          ))}
          {ORDER.map((id) => {
            const open = active === id;
            return (
              <div
                key={id}
                className={cx(s.node, open && s.isActive, near.has(id) && s.isNear, pinned === id && s.isPinned, hotIn(id) && s.isHotOf)}
                style={{ left: `${AT[id][0]}%`, top: `${AT[id][1]}%`, "--r": `${dotR(id)}px` }}
              >
                <button {...practiceProps(id, "pg")} className={s.practice} onPointerEnter={(e) => enter(e, id)} onPointerLeave={leaveNode}>
                  <span className={s.dot} ref={(el) => (els.current[`d-${id}`] = el)} aria-hidden="true" />
                  <span className={s.label} ref={(el) => (els.current[`l-${id}`] = el)}>
                    {labelOf(id)}
                  </span>
                  {count(id)}
                </button>
                {open && shown && (
                  <>
                    <svg className={s.wires} aria-hidden="true">
                      {shown.list.map((l, i) => (
                        <line key={l.id} x1={shown.from[0]} y1={shown.from[1]} x2={l.x} y2={l.y} style={{ "--len": `${Math.ceil(Math.hypot(l.x - shown.from[0], l.y - shown.from[1]))}px`, "--i": i }} />
                      ))}
                    </svg>
                    <ul id={`pg-${id}`} className={s.leaves} aria-label={`Projects: ${labelOf(id)}`}>
                      {shown.list.map((l, i) => (
                        <li key={l.id} className={cx(s.leaf, l.dir < 0 && s.toLeft, hot === l.id && s.isHot)} style={{ left: l.x, top: l.top, "--i": i }}>
                          <Link {...leafProps({ id: l.id })}>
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

      {/* ——— phones: one column by step, the links as arcs beside the points ——— */}
      <div className={s.col} ref={col}>
        <svg className={s.arcs} style={{ height: arcsAt.height }} aria-hidden="true">
          {LINKS.map((l) => (
            <path key={l.key} className={cx(s.link, active && (l.a === active || l.b === active) && s.isNear)} d={arcD(arcsAt.at[l.a], arcsAt.at[l.b])} />
          ))}
        </svg>
        {STEPS.map((c) => (
          <div key={c.id} className={s.step} role="group" aria-labelledby={`pg-step-${c.id}`}>
            <span id={`pg-step-${c.id}`} className={cx(s.stepName, step === c.id && s.isStep)}>
              {c.label.toLowerCase()}
            </span>
            <ul className={s.rows}>
              {c.skills.map((id) => (
                <li key={id} className={cx(s.row, active === id && s.isActive, near.has(id) && s.isNear, hotIn(id) && s.isHotOf)} style={{ "--r": `${dotR(id)}px` }}>
                  <button {...practiceProps(id, "pc")} className={s.practice} ref={(el) => (els.current[`c-${id}`] = el)}>
                    <span className={s.dot} aria-hidden="true" />
                    <span className={s.label}>{labelOf(id)}</span>
                    {count(id)}
                  </button>
                  {active === id && (
                    <ul id={`pc-${id}`} className={s.colLeaves} aria-label={`Projects: ${labelOf(id)}`}>
                      {workOf(id).map((p, i) => (
                        <li key={p.id} className={s.leaf} style={{ "--i": i }}>
                          <Link {...leafProps(p)}>
                            <span className={s.mark} aria-hidden="true" />
                            <span className={s.name}>{short(p)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
