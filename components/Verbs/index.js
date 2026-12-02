import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { stepsOf } from "../Method";
import { useMotionOn, usePrefersReducedMotion } from "../../utils";

// The five steps of the work, each acting out its own meaning. Each letter keeps its place in the line (the outer
// span); only the inner one moves. The loop runs while a word is on screen; without motion the words are still.
const ORDER = [4, 7, 1, 6, 3, 0, 5, 2, 8];
const out = (v) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 4;

const Verb = ({ word, text, projects, live, short }) => {
  const row = useRef(null);
  const line = useRef(null);
  useEffect(() => {
    const el = row.current;
    const slots = [...line.current.children];
    const ins = slots.map((s) => s.firstChild);
    const reset = () =>
      ins.forEach((n, i) => {
        n.style.transform = "";
        n.style.color = "";
        n.firstChild.nodeValue = word[i];
      });
    reset();
    if (!live) return undefined;
    let raf = 0;
    let seen = false;
    let t0 = -1;
    let px = null;
    let over = 0;
    let last = 0;
    let boxes = [];
    const measure = () => {
      boxes = slots.map((s) => [s.offsetLeft, s.offsetWidth]);
    };
    const acts = {
      listening: (n, i, t) => {
        const near = px === null ? 0 : Math.max(0, 1 - Math.abs(px - boxes[i][0] - boxes[i][1] / 2) / 420);
        n.style.transform = `translateY(${Math.sin(t * 5.5 - i * 0.85) * (0.025 + near * 0.13 + over * 0.03)}em)`;
      },
      ordering: (n, i, t) => {
        // every letter starts in another letter's place and finds its own
        const from = ORDER.filter((k) => k < word.length)[i] ?? i;
        const k = out((t - 0.25 - i * 0.09) / 1.1);
        const dx = (boxes[from][0] - boxes[i][0]) * (1 - k);
        n.style.transform = `translate(${dx}px, ${Math.sin(k * Math.PI) * (i % 2 ? -0.35 : 0.22)}em) rotate(${(1 - k) * (i % 2 ? 14 : -18)}deg)`;
      },
      counting: (n, i, t) => {
        const done = t > 0.5 + i * 0.22;
        const c = done ? word[i] : String(Math.floor(t * 22 + i * 3) % 10);
        if (n.firstChild.nodeValue !== c) n.firstChild.nodeValue = c;
        n.style.color = done ? "" : "rgb(var(--olive))";
      },
      shaping: (n, i, t) => {
        const near = px === null ? 0 : Math.max(0, 1 - Math.abs(px - boxes[i][0] - boxes[i][1] / 2) / 300);
        const s = 1 + Math.sin(t * 1.6 + i * 0.7) * 0.05 + near * 0.5;
        n.style.transform = `scale(${1 + near * 0.04}, ${s})`;
      },
      playing: (n, i, t) => {
        const b = (t * (1 + over * 0.6) + i * 0.17) % 1.9;
        const hop = b < 0.6 ? Math.sin((b / 0.6) * Math.PI) : 0;
        n.style.transform = `translateY(${-hop * (0.13 + over * 0.2)}em) rotate(${hop * (i % 2 ? 9 : -9)}deg)`;
        n.style.color = over > 0.4 && hop > 0.2 ? "rgb(var(--olive))" : "";
      },
    };
    const act = acts[word];
    if (!act) return undefined;
    const frame = (now) => {
      raf = 0;
      if (t0 < 0) t0 = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      over += ((px === null ? 0 : 1) - over) * Math.min(1, dt * 6);
      ins.forEach((n, i) => act(n, i, (now - t0) / 1000));
      if (seen && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const run = () => {
      if (!raf && seen) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        const was = seen;
        seen = e.isIntersecting;
        if (seen && !was) {
          measure();
          t0 = -1;
          run();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(line.current);
    const move = (e) => {
      px = e.clientX - line.current.getBoundingClientRect().left;
    };
    const enter = () => {
      if (word === "ordering" || word === "counting") t0 = -1;
      measure();
    };
    const leave = () => {
      px = null;
    };
    const L = line.current;
    L.addEventListener("pointerenter", enter);
    L.addEventListener("pointermove", move);
    L.addEventListener("pointerleave", leave);
    window.addEventListener("resize", measure);
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      L.removeEventListener("pointerenter", enter);
      L.removeEventListener("pointermove", move);
      L.removeEventListener("pointerleave", leave);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", run);
      reset();
    };
  }, [live, word]);

  return (
    <div ref={row} className="vb">
      <h2>
        <span className="sr-only">{word}</span>
        <span className="vb-line" ref={line} aria-hidden="true">
          {[...word].map((c, i) => (
            <span key={i} className="vb-slot">
              <span className="vb-in">{c}</span>
            </span>
          ))}
        </span>
      </h2>
      <div className="vb-side">
        <p>{text}</p>
        <ul aria-label={`Projects: ${word}`}>
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/projects/${p.id}`}>{short(p)}</Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

const Verbs = ({ practice, projects, short }) => {
  const motionSetting = useMotionOn();
  const reduced = usePrefersReducedMotion();
  return (
    <section aria-label="How I work" className="vbs">
      {practice.map((p) => {
        const word = p.title.toLowerCase();
        return <Verb key={word} word={word} text={p.items} live={motionSetting && !reduced} short={short} projects={projects.filter((q) => q.category !== "Archive" && stepsOf(q.id).includes(word))} />;
      })}
    </section>
  );
};

export default Verbs;
