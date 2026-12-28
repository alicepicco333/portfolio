import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// The screen runs Hydra for real. What is written on the screen is the code that is running. The patches start from the
// ones projected in the 5PIC3 set; `a.fft` is a made-up signal, so no microphone is asked for. Changes are slow and
// the old picture fades into the new one: nothing flashes.
const PATCHES = [
  `noise(4,.08,()=>a.fft[1])
.diff(osc(3,.05,1).shift(.2))
.thresh(.35,.03)
.color(.2,.85,.1)
.add(solid(.1,.1,1))
.blend(o0,.8)
.out()`,
  `voronoi(6,.25,()=>a.fft[1]*4)
.diff(noise(3,.08))
.modulate(noise(2,.1),.25)
.color(.5,.75,1.6)
.add(solid(.08,.08,.5))
.blend(o0,.8)
.out()`,
  `osc(9,.04,1.2)
.modulate(noise(3,.07),
  ()=>.2+a.fft[3]*.4)
.diff(voronoi(4,.1))
.color(.7,.6,1.5)
.blend(o0,.8)
.out()`,
];
const EACH = 14; // seconds per patch
const W = 960; // the code on top, drawn once per patch
const H = 720;
// the moving picture: about what the screen takes up on the page. It is copied from one graphics context to the other for
// every frame, which is the dearest thing in the scene (in Firefox above all), so it is small and runs at 30 at most
const PW = 480;
const PH = 360;

const write = (x, code) => {
  x.clearRect(0, 0, W, H);
  x.font = '500 46px ui-monospace, "JetBrains Mono", Consolas, monospace';
  x.textBaseline = "middle";
  code.split("\n").forEach((l, i) => {
    const y = 66 + i * 66;
    x.fillStyle = "rgba(14,14,16,0.82)";
    x.fillRect(32, y - 32, x.measureText(l).width + 28, 64);
    x.fillStyle = "#fff";
    x.fillText(l, 46, y + 2);
  });
};

// gives the moving picture and the code on top of it, as two textures
export const useHydra = (live, hot, api) => {
  const invalidate = useThree((s) => s.invalidate);
  const [tex, setTex] = useState(null);
  const h = useRef(null);
  useEffect(() => {
    let gone = false;
    const canvas = Object.assign(document.createElement("canvas"), { width: PW, height: PH });
    // each part in its own task, so no single one holds a frame up: the script, the second graphics context, the first
    // program, and the steps that fill the feedback buffer
    const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const start = async () => {
      const { default: Hydra } = await import("hydra-synth");
      await frame();
      // Meyda (inside hydra-synth) keeps a few errors made when it loads; reading their stack lets go of the page
      // that loaded it, which otherwise stays in memory after the room is left
      Object.values(window.Meyda?._errors || {}).forEach((e) => e?.stack);
      if (gone) return;
      const hy = new Hydra({ canvas, width: PW, height: PH, precision: "highp", detectAudio: false, makeGlobal: false, autoLoop: false, enableStreamCapture: false });
      await frame();
      if (gone) return;
      const s = hy.synth;
      const a = { fft: [0, 0, 0, 0, 0, 0, 0, 0] };
      const names = ["osc", "noise", "voronoi", "solid", "o0"];
      const overlay = Object.assign(document.createElement("canvas"), { width: W, height: H });
      const x = overlay.getContext("2d");
      const make = (c) => {
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      };
      const pic = make(canvas);
      pic.generateMipmaps = false;
      pic.minFilter = THREE.LinearFilter;
      const code = make(overlay);
      const play = (n) => {
        // eslint-disable-next-line no-new-func
        new Function(...names, "a", PATCHES[n])(...names.map((k) => s[k]), a);
        write(x, PATCHES[n]);
        code.needsUpdate = true;
      };
      const step = (dt, energy = 0) => {
        const t = s.time;
        a.fft = a.fft.map((_, i) => (0.5 + 0.5 * Math.sin(t * (0.35 + i * 0.07) + i * 1.7)) * (0.35 + energy * 0.65));
        hy.tick(dt * 1000);
        pic.needsUpdate = true;
      };
      play(0);
      step(0.1);
      for (let i = 1; i < 40; i++) {
        if (i % 6 === 0) {
          await frame();
          if (gone) return;
        }
        step(0.1);
      }
      h.current = { hy, pic, code, play, step, n: 0, t: 0, energy: 0 };
      setTex({ pic, code });
      // a few frames, so the screen shows up even if the room is already at rest
      if (api.current.kick) api.current.kick();
      else invalidate();
    };
    // after the opening, so it does not hold the page up
    let timer = 0;
    api.current.opened.then(() => {
      if (!gone) timer = setTimeout(() => (window.requestIdleCallback || setTimeout)(() => start().catch(() => {}), { timeout: 1500 }), 900);
    });
    return () => {
      gone = true;
      clearTimeout(timer);
      const c = h.current;
      h.current = null;
      if (!c) return;
      c.pic.dispose();
      c.code.dispose();
      c.hy.regl.destroy();
    };
  }, [invalidate, api]);
  const rest = useRef(0);
  useFrame((_, dt) => {
    const c = h.current;
    // it runs while the screen is pointed at or something happens in the room; at rest it holds its last picture
    if (!c || !live || !(hot || api.current.busy)) return;
    rest.current += dt;
    if (rest.current < 0.032) return;
    const d = Math.min(rest.current, 0.1);
    rest.current = 0;
    c.energy += ((hot ? 1 : 0) - c.energy) * Math.min(1, d * 2);
    c.t += d;
    if (c.t > EACH) {
      c.t = 0;
      c.n = (c.n + 1) % PATCHES.length;
      c.play(c.n);
    }
    c.step(d, c.energy);
  });
  return tex;
};
