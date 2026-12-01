import React, { useEffect, useRef } from "react";
import { usePrefersReducedMotion, useMotionOn } from "../../utils";

// A small live Hydra sketch for the About band: white shapes on Signal Blue, an oscillator bent by noise, with
// the pointer setting how far it bends. The code shown under it is the sketch that runs. It renders only while on screen,
// with the tab visible and motion on; otherwise it holds one still frame.
export const SKETCH = `solid(0.1, 0.1, 1)
  .layer(
    osc(12, 0.03, 0)
      .modulate(noise(2.5, 0.06),
        () => 0.15 + pointer * 0.35)
      .thresh(0.5, 0.03)
      .luma(0.5, 0.02)
  ).out()`;

const HydraPanel = ({ className = "" }) => {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const motionSetting = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const live = motionSetting && !reduced;

  useEffect(() => {
    const box = wrap.current;
    const cv = canvas.current;
    if (!box || !cv) return undefined;
    let hydra = null;
    let raf = 0;
    let alive = true;
    let inView = false;
    let last = 0;
    const ptr = { now: 0.3, target: 0.3 };

    const size = () => {
      const w = Math.min(600, Math.round(box.clientWidth * Math.min(window.devicePixelRatio || 1, 2)));
      if (!w) return;
      cv.width = w;
      cv.height = w;
      if (hydra) hydra.setResolution(w, w);
    };
    const frame = (now) => {
      raf = 0;
      if (!alive || !hydra) return;
      const dt = last ? Math.min(50, now - last) : 16;
      last = now;
      ptr.now += (ptr.target - ptr.now) * Math.min(1, dt / 250);
      hydra.tick(dt);
      if (live && inView && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && hydra && live && inView && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const still = () => {
      if (hydra) hydra.tick(16);
    };

    (async () => {
      if (typeof window !== "undefined" && !window.global) window.global = window;
      const mod = await import("hydra-synth");
      const Hydra = mod.default || mod;
      if (!alive) return;
      const w = Math.min(600, Math.round(box.clientWidth * Math.min(window.devicePixelRatio || 1, 2))) || 400;
      cv.width = w;
      cv.height = w;
      try {
        hydra = new Hydra({ canvas: cv, width: w, height: w, detectAudio: false, makeGlobal: false, autoLoop: false, enableStreamCapture: false });
      } catch (e) {
        return; // no WebGL: the panel keeps its blue ground
      }
      const s = hydra.synth;
      s.solid(0.1, 0.1, 1)
        .layer(
          s.osc(12, 0.03, 0)
            .modulate(s.noise(2.5, 0.06), () => 0.15 + ptr.now * 0.35)
            .thresh(0.5, 0.03)
            .luma(0.5, 0.02)
        )
        .out();
      // a still that already shows the bends, then the loop if allowed
      s.time = 7;
      still();
      start();
    })();

    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      start();
    });
    io.observe(box);
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    const onMove = (e) => {
      const r = box.getBoundingClientRect();
      ptr.target = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      if (!live) {
        ptr.now = ptr.target;
        still();
      }
    };
    box.addEventListener("pointermove", onMove);
    const ro = new ResizeObserver(() => {
      size();
      still();
    });
    ro.observe(box);

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      box.removeEventListener("pointermove", onMove);
      try {
        hydra?.regl?.destroy();
      } catch (e) {}
      hydra = null;
    };
  }, [live]);

  return (
    <figure className={`flex flex-col gap-3 ${className}`}>
      <div ref={wrap} className="relative aspect-square w-full border border-white/40 bg-[#1A1AFF]">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      </div>
      <figcaption className="flex flex-col gap-2">
        <span className="text-[14px] leading-snug">
          Live Hydra sketch. Move the pointer across it to change how far the shapes bend{live ? "." : "; with motion off it holds one frame."}
        </span>
        <pre className="overflow-x-auto font-mono text-[13px] leading-relaxed text-white/90">{SKETCH}</pre>
      </figcaption>
    </figure>
  );
};

export default HydraPanel;
