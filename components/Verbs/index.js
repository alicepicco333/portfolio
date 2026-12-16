import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { stepsOf } from "../Method";
import { useMotionOn, usePrefersReducedMotion } from "../../utils";

// The five steps of the work, each acting out its own meaning. Each letter keeps its place in the line (the outer
// span); only the inner one moves. A word acts once when it comes on screen and once more each time the pointer
// arrives on it, starting and ending at rest; it never loops. Without motion the words are still.
const ORDER = [4, 7, 1, 6, 3, 0, 5, 2, 8];
const glide = (v) => {
  const x = Math.max(0, Math.min(1, v));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
// how long each word's act lasts, in seconds
const LENGTH = { listening: 3.6, ordering: 4.5, counting: 2.4, shaping: 3.6, playing: 3.4 };

const Verb = ({ word, text, projects, live, short }) => {
  const row = useRef(null);
  const line = useRef(null);
  const tally = useRef(null);
  useEffect(() => {
    const el = row.current;
    const slots = [...line.current.querySelectorAll(".vb-slot")];
    const ins = slots.map((s) => s.firstChild);
    const reset = () => {
      if (tally.current) tally.current.textContent = "";
      ins.forEach((n, i) => {
        n.style.transform = "";
        n.style.color = "";
        n.style.opacity = "";
        n.firstChild.nodeValue = word[i];
      });
    };
    reset();
    if (!live) return undefined;
    let raf = 0;
    let seen = false;
    let t0 = -1;
    let px = null;
    let over = 0;
    let last = 0;
    let boxes = [];
    const LONG = LENGTH[word] || 3.6;
    // the act swells in and dies away, so it starts and ends with every letter at rest
    const swell = (t) => Math.min(glide(t / 0.6), glide((LONG - t) / 1.2));
    const measure = () => {
      boxes = slots.map((s) => [s.offsetLeft, s.offsetWidth]);
    };
    // how close the pointer is to a letter: a wide soft hill that follows the pointer with a delay
    let soft = 0;
    const near = (i, wide) => over * Math.exp(-(((soft - boxes[i][0] - boxes[i][1] / 2) / wide) ** 2));
    const acts = {
      listening: (n, i, t) => {
        n.style.transform = `translateY(${Math.sin(t * 1.7 - i * 0.6) * (0.018 + near(i, 260) * 0.06) * swell(t)}em)`;
      },
      ordering: (n, i, t) => {
        // out of order and back again, in one slow movement that starts and ends at rest
        const from = ORDER.filter((k) => k < word.length)[i] ?? i;
        const k = t < 1.4 ? glide(t / 1.4) : 1 - glide((t - 1.7 - i * 0.07) / 1.7);
        const dx = (boxes[from][0] - boxes[i][0]) * k;
        n.style.transform = `translate(${dx}px, ${k * (1 - k) * (i % 2 ? -0.9 : 0.9)}em)`;
      },
      counting: (n, i, t) => {
        // the letters are counted: each lights up in turn and the number beside the word goes up with it
        const c = (t - 0.2) * 5;
        const w = Math.exp(-(((c - i - 0.5) / 0.75) ** 2));
        n.style.color = w > 0.01 ? `color-mix(in srgb, rgb(var(--olive)) ${Math.round(w * 100)}%, currentColor)` : "";
        n.style.transform = `translateY(${-w * 0.05}em)`;
        if (i === 0 && tally.current) {
          const k = Math.max(0, Math.min(word.length, Math.ceil(c)));
          const v = k ? String(k) : "";
          if (tally.current.textContent !== v) tally.current.textContent = v;
        }
      },
      shaping: (n, i, t) => {
        n.style.transform = `scaleY(${1 + (Math.sin(t * 0.9 + i * 0.5) * 0.03 + near(i, 190) * 0.32) * swell(t)})`;
      },
      playing: (n, i, t) => {
        const s = swell(t);
        const a = (0.035 + near(i, 260) * 0.09) * s;
        n.style.transform = `translateY(${-a * (1 + Math.sin(t * 1.5 + i * 1.1))}em) rotate(${Math.sin(t * 1.2 + i * 0.9) * (1.5 + near(i, 260) * 4) * s}deg)`;
      },
    };
    const act = acts[word];
    if (!act) return undefined;
    // the letters back on their places once the act is over; the tally keeps its count
    const rest = () =>
      ins.forEach((n) => {
        n.style.transform = "";
        n.style.color = "";
      });
    const frame = (now) => {
      raf = 0;
      if (t0 < 0) t0 = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const here = px === null ? 0 : 1;
      if (here) soft += (px - soft) * (over < 0.02 ? 1 : 1 - Math.exp(-dt * 5));
      over += (here - over) * (1 - Math.exp(-dt * 3));
      const t = (now - t0) / 1000;
      if (t >= LONG) {
        rest();
        t0 = -1;
        return;
      }
      ins.forEach((n, i) => act(n, i, t));
      raf = requestAnimationFrame(frame);
    };
    // one act from the start; a call while an act is running changes nothing
    const play = () => {
      if (raf || !seen) return;
      t0 = -1;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      t0 = -1;
      rest();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        const was = seen;
        seen = e.isIntersecting;
        if (seen && !was) {
          measure();
          play();
        } else if (!seen && was) stop();
      },
      { threshold: 0.35 }
    );
    io.observe(line.current);
    const move = (e) => {
      px = e.clientX - line.current.getBoundingClientRect().left;
    };
    const enter = (e) => {
      move(e);
      play();
    };
    const leave = () => {
      px = null;
    };
    const L = line.current;
    L.addEventListener("pointerenter", enter);
    L.addEventListener("pointermove", move);
    L.addEventListener("pointerleave", leave);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      L.removeEventListener("pointerenter", enter);
      L.removeEventListener("pointermove", move);
      L.removeEventListener("pointerleave", leave);
      window.removeEventListener("resize", measure);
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
          {word === "counting" && <span className="vb-count" ref={tally} />}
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
          {word === "playing" && (
            <li>
              <Link href="/live-coding">All live coding</Link>
            </li>
          )}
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
