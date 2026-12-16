import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useMotionOn, usePrefersReducedMotion } from "../../utils";
import s from "./wiring.module.css";

// An exploded 3D view of a project's wiring, with the same parts and connections as HTML beside and under it
// (the list, the panel and the table work without WebGL, and for screen readers). The facts live in
// data/portfolio.json under the project's "wiring"; the 3D models in ./models.js. three.js loads only when
// the section comes near the viewport.
const Stage = dynamic(() => import("./Stage"), {
  ssr: false,
  loading: () => <p className={s.wait}>Loading the 3D model</p>,
});

const keyOf = (c) => `${c.from}>${c.to}`;
const split = (ref) => [ref.slice(0, ref.indexOf(".")), ref.slice(ref.indexOf(".") + 1)];
const ROLE_CLASS = { power: s.rPower, ground: s.rGround, signal: s.rSignal, serial: s.rSerial, motor: s.rMotor };

const canGL = () => {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch (e) {
    return false;
  }
};

const Swatch = ({ role }) => <span className={`${s.sw} ${ROLE_CLASS[role] || ""}`} aria-hidden="true" />;

export default function WiringBreakdown({ data }) {
  const motionSetting = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const motionOK = motionSetting && !reduced;
  const root = useRef(null);
  const control = useRef(null);
  const [near, setNear] = useState(false);
  const [gl, setGl] = useState(null);
  const [failed, setFailed] = useState(false);
  const [dark, setDark] = useState(false);
  const [selected, setSelected] = useState(null);
  const [hover, setHover] = useState(null);
  const [pinHover, setPinHover] = useState(null);
  const [pinFixed, setPinFixed] = useState(null);
  const [step, setStep] = useState(null);
  const [run, setRun] = useState(0);
  const [exploded, setExploded] = useState(true);
  const detailRef = useRef(null);
  const headRef = useRef(null);
  const [more, setMore] = useState(false);

  const parts = useMemo(() => Object.fromEntries(data.parts.map((p) => [p.id, p])), [data.parts]);
  const pinLabel = (ref) => {
    const [id, pin] = split(ref);
    return parts[id]?.pins.find(([k]) => k === pin)?.[1] ?? pin;
  };

  // load the 3D view a screen before the section comes into view, so it is prepared by then; check WebGL once
  useEffect(() => {
    setGl(canGL());
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  // the theme: the 3D colours follow it
  useEffect(() => {
    const html = document.documentElement;
    const read = () => setDark(html.dataset.theme === "dark");
    read();
    const ob = new MutationObserver(read);
    ob.observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    return () => ob.disconnect();
  }, []);

  const pick = (id) => {
    setStep(null);
    setPinHover(null);
    setPinFixed(null);
    setSelected((cur) => (cur === id ? null : id));
  };
  const go = (i) => {
    if (i < 0 || i >= data.path.length) return;
    setStep(i);
    setRun((r) => r + 1);
    setPinHover(null);
    setPinFixed(null);
    setSelected(data.path[i].parts[0]);
  };
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" || !root.current.contains(document.activeElement)) return;
      setSelected(null);
      setStep(null);
      setPinFixed(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const turnKeys = (e) => {
    const k = { ArrowLeft: ["turn", -0.25], ArrowRight: ["turn", 0.25], ArrowUp: ["tilt", 0.12], ArrowDown: ["tilt", -0.12] }[e.key];
    if (!k || !control.current) return;
    e.preventDefault();
    control.current[k[0]](k[1]);
  };

  const part = selected ? parts[selected] : null;
  const rows = useMemo(() => {
    if (!part) return [];
    return part.pins.flatMap(([pin, label]) =>
      data.connections
        .filter((c) => c.from === `${part.id}.${pin}` || c.to === `${part.id}.${pin}`)
        .map((c) => {
          const out = c.from === `${part.id}.${pin}`;
          const other = out ? c.to : c.from;
          return { c, id: keyOf(c), label, out, other: parts[split(other)[0]], otherPin: pinLabel(other) };
        })
    );
  }, [part, data.connections]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownWire = pinHover || pinFixed;
  const show3D = near && gl && !failed;
  const groups = Object.keys(data.groups);
  const noGl = gl === false || failed;
  // the side panel scrolls on its own on wide screens: a fade at the bottom says there is more
  const checkMore = () => {
    const el = detailRef.current;
    if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
  };
  useEffect(() => {
    const el = detailRef.current;
    if (!el) return undefined;
    el.scrollTop = 0;
    checkMore();
    const ro = new ResizeObserver(checkMore);
    ro.observe(el);
    return () => ro.disconnect();
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps
  // after picking from the list, the part's name and description come on screen (a small scroll, only if needed)
  const reveal = () =>
    requestAnimationFrame(() => {
      const el = headRef.current;
      if (!el) return;
      const over = el.getBoundingClientRect().bottom - window.innerHeight + 16;
      if (over > 0) window.scrollBy({ top: over, behavior: motionOK ? "smooth" : "auto" });
    });
  const carries = (c) => (c.carries && c.carries !== data.roles[c.role] ? c.carries : "");

  return (
    <section ref={root} aria-labelledby="wiring-title" className={`flex flex-col gap-6 px-4 py-16 tablet:px-10 laptop:py-[88px] ${s.wb}`}>
      <div className="pj-sec is-head">
        <h2 id="wiring-title" className="pj-h2">
          {data.title || "Wiring"}
        </h2>
        {data.intro && <p className="max-w-[720px] text-[19px] leading-relaxed">{data.intro}</p>}
      </div>

      <div className={`${s.grid} ${noGl ? s.gridNoGl : ""}`}>
        <div className={s.stageCol}>
          <div
            className={`${s.stage} ${noGl ? s.noGl : ""}`}
            tabIndex={show3D ? 0 : -1}
            role="group"
            aria-label="3D model of the wiring. Arrow keys turn it. Pick a part with the buttons beside it."
            onKeyDown={turnKeys}
          >
            {show3D && (
              <Stage
                data={data}
                selected={selected}
                hover={hover}
                step={step}
                run={run}
                exploded={exploded}
                pinHover={shownWire}
                motionOK={motionOK}
                dark={dark}
                onPick={pick}
                onHover={setHover}
                control={control}
                onFail={() => setFailed(true)}
              />
            )}
            {noGl && <p className={s.wait}>This view needs WebGL. Every part and wire is also in the parts list and the table.</p>}
          </div>
          {!noGl && (
            <div className={s.tools}>
              <button type="button" className={s.btn} onClick={() => setExploded((v) => !v)} disabled={!show3D}>
                {exploded ? "Put together" : "Take apart"}
              </button>
              <button type="button" className={`${s.btn} ${s.icon}`} onClick={() => control.current?.turn(-0.4)} disabled={!show3D} aria-label="Turn left">
                ↺
              </button>
              <button type="button" className={`${s.btn} ${s.icon}`} onClick={() => control.current?.turn(0.4)} disabled={!show3D} aria-label="Turn right">
                ↻
              </button>
              <button type="button" className={s.btn} onClick={() => control.current?.reset()} disabled={!show3D} aria-label="Reset the view">
                Reset
              </button>
              {show3D && <span className={s.hint}>Drag to turn</span>}
            </div>
          )}
          <ul className={s.legend} aria-label="Wire colours">
            {Object.entries(data.roles).map(([k, v]) => (
              <li key={k}>
                <Swatch role={k} />
                {v}
              </li>
            ))}
          </ul>
          <div className={s.path}>
            <div className={s.pathHead}>
              <h3 className={s.plabel}>Signal path</h3>
              <div className={s.pathNav}>
                <button type="button" className={s.btn} onClick={() => go(step - 1)} disabled={step == null || step === 0}>
                  ← Back
                </button>
                <button type="button" className={s.btn} onClick={() => go(step == null ? 0 : step + 1)} disabled={step === data.path.length - 1}>
                  {step == null ? "Start" : "Next"} →
                </button>
              </div>
            </div>
            <p className={s.stepText} aria-live="polite">
              {step != null ? data.path[step].text : `${data.path.length} steps, from a squeeze in the glove to the wheels.`}
            </p>
            <ol className={s.steps}>
              {data.path.map((st, i) => (
                <li key={st.title}>
                  <button type="button" aria-current={step === i ? "step" : undefined} onClick={() => go(i)}>
                    <span className={s.stepNo}>{String(i + 1).padStart(2, "0")}</span>
                    <span className={s.stepTitle}>{st.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className={s.side}>
          <div className={s.sideInner}>
            <div className={s.picker} role="group" aria-label="Parts">
              {groups.map((g) => (
                <div key={g} className={s.pgroup}>
                  <p className={s.plabel}>{data.groups[g]}</p>
                  <ul className={s.chips}>
                    {data.parts
                      .filter((p) => p.group === g)
                      .map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            className={s.chip}
                            aria-pressed={selected === p.id}
                            aria-controls="wiring-panel"
                            aria-label={p.name}
                            onClick={() => {
                              const opening = selected !== p.id;
                              pick(p.id);
                              if (opening) reveal();
                            }}
                            onMouseEnter={() => setHover(p.id)}
                            onMouseLeave={() => setHover(null)}
                          >
                            {p.short}
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>

            <div id="wiring-panel" ref={detailRef} className={s.detail} data-more={more || undefined} onScroll={checkMore}>
              {part ? (
                <>
                  <div ref={headRef}>
                    <p className={s.kicker}>{data.groups[part.group]}</p>
                    <h3 className={s.name}>{part.name}</h3>
                    <p className={s.does}>{part.does}</p>
                  </div>
                  {part.values.length > 0 && (
                    <dl className={s.values}>
                      {part.values.map(([k, v]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <h4 className={s.kicker}>
                    {rows.length} {rows.length === 1 ? "connection" : "connections"}
                  </h4>
                  <ul className={s.pins}>
                    {rows.map((r) => (
                      <li key={r.id + r.label}>
                        <button
                          type="button"
                          aria-pressed={pinFixed === r.id}
                          onClick={() => setPinFixed((v) => (v === r.id ? null : r.id))}
                          onMouseEnter={() => setPinHover(r.id)}
                          onMouseLeave={() => setPinHover(null)}
                          onFocus={() => setPinHover(r.id)}
                          onBlur={() => setPinHover(null)}
                        >
                          <Swatch role={r.c.role} />
                          <span className={s.pinLine}>
                            <code>{r.label}</code> <span aria-hidden="true">{r.out ? "→" : "←"}</span>
                            <span className="sr-only">{r.out ? "to" : "from"}</span> {r.other.short} <code>{r.otherPin}</code>
                            {r.c.radio && " (radio)"}
                          </span>
                          <span className={s.pinNote}>
                            <span className="sr-only">. </span>
                            {data.roles[r.c.role]}
                            {carries(r.c) && `: ${carries(r.c)}`}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className={s.empty}>
                  {data.parts.length} parts, {data.connections.length} connections. Pick a part to see its pins and what it does.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <details className={s.all} open={noGl || undefined}>
        <summary>
          All {data.connections.length} connections, as a table
        </summary>
        <div className={s.tableWrap}>
          <table className={s.table} role="table" aria-label="Every connection">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">From</th>
                <th scope="col" role="columnheader">To</th>
                <th scope="col" role="columnheader">Wire</th>
                <th scope="col" role="columnheader">Carries</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {data.connections.map((c) => {
                const [a] = split(c.from);
                const [b] = split(c.to);
                const on = selected && (a === selected || b === selected);
                return (
                  <tr key={keyOf(c)} role="row" className={on ? s.on : undefined}>
                    <td role="cell">
                      {parts[a].name} <code>{pinLabel(c.from)}</code>
                    </td>
                    <td role="cell">
                      {parts[b].name} <code>{pinLabel(c.to)}</code>
                    </td>
                    <td role="cell">
                      <Swatch role={c.role} />
                      {data.roles[c.role]}
                      {c.radio && ", radio"}
                    </td>
                    <td role="cell">{carries(c)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {data.note && <p className={s.note}>{data.note}</p>}
      </details>
      <p className="sr-only" aria-live="polite">
        {part ? `${part.name}: ${rows.length} connections.` : ""}
      </p>
    </section>
  );
}
