import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { withBase } from "../../utils";
import { nameAt } from "./time";
import { Hit } from "./bake";

export const ease = (from, to, dt, k = 7) => from + (to - from) * Math.min(1, dt * k);
// loaded pictures stay in the loader's cache for the next visit; when the room goes, they let go of its graphics card,
// which would otherwise stay in memory through them
export const useTex = (src) => {
  const t = useLoader(THREE.TextureLoader, withBase(src));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  useEffect(() => () => t.dispose(), [t]);
  return t;
};
const BLUE = new THREE.Color("#1a1aff");
const canvasTex = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return [c.getContext("2d"), t];
};
export const roundRect = (w, h, r) => {
  const q = new THREE.Shape();
  const x = w / 2;
  const y = h / 2;
  q.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  q.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return q;
};
// a flat shape whose texture fills its own box
export const faceGeo = (shape, w, h) => {
  const geo = new THREE.ShapeGeometry(shape, 14);
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return geo;
};

// Teigetje & Woelrat: a thick scarf folded on itself, with the woven label that closes their site sewn on it
const YARN = ["#1a1aff", "#0e0e10", "#4b4fd6", "#8c8cff"];
export const Knit = ({ live, hot }) => {
  const lab = useRef();
  const invalidate = useThree((s) => s.invalidate);
  const knit = useMemo(() => {
    // one repeat of the stitches, in stripes of their colours
    const [x, t] = canvasTex(512, 1024);
    const sw = 32;
    const sh = 22;
    for (let r = 0; r * sh < 1024; r++) {
      const y = r * sh;
      const band = [0, 0, 0, 0, 2, 3, 3, 2, 0, 0, 1, 1][Math.floor((r / 47) * 12) % 12];
      x.fillStyle = "#07071a";
      x.fillRect(0, y, 512, sh);
      for (let c = 0; c * sw < 512; c++) {
        x.fillStyle = YARN[band];
        [-1, 1].forEach((k) => {
          x.beginPath();
          x.ellipse(c * sw + sw / 2 + k * 7, y + sh / 2, 6.4, 15, k * 0.5, 0, Math.PI * 2);
          x.fill();
        });
        x.strokeStyle = "rgba(255,255,255,0.14)";
        x.lineWidth = 2;
        [-1, 1].forEach((k) => {
          x.beginPath();
          x.moveTo(c * sw + sw / 2 + k * 3, y + sh + 1);
          x.lineTo(c * sw + sw / 2 + k * 11, y - 1);
          x.stroke();
        });
      }
    }
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  }, []);
  const [lx, label] = useMemo(() => canvasTex(720, 410), []);
  useEffect(() => {
    // the label's EB Garamond is a self-hosted subset of just these letters (@font-face in _document.js)
    let live = true;
    const paint = () => {
      lx.fillStyle = "#0b0b0c";
      lx.fillRect(0, 0, 720, 410);
      lx.fillStyle = "rgba(255,255,255,0.05)";
      for (let y = 0; y < 410; y += 6) lx.fillRect(0, y, 720, 2); // the weave
      lx.strokeStyle = "#fff";
      lx.lineWidth = 9;
      lx.strokeRect(36, 36, 648, 338);
      lx.fillStyle = "#0b0b0c";
      lx.fillRect(330, 20, 60, 34);
      lx.fillStyle = "#fff";
      lx.save();
      lx.translate(342, 8);
      lx.scale(0.3, 0.3);
      lx.fill(new Path2D(TULIP), "evenodd");
      lx.restore();
      lx.textAlign = "center";
      lx.font = '500 78px "EB Garamond", Georgia, serif';
      ["Knitted Art", "Teigetje & Woelrat®", "Amsterdam"].forEach((t, i) => lx.fillText(t, 360, 146 + i * 92, 610));
      label.needsUpdate = true;
      invalidate();
    };
    document.fonts.load('500 78px "EB Garamond"', "Knit").then(() => live && paint(), () => {});
    paint();
    return () => {
      live = false;
    };
  }, [lx, label, invalidate]);
  // one long strip of thick knit, folded back and forth on itself: five layers, so two fat folds face you, and the first end
  // comes out underneath with its fringe on the table
  const [cloth, fringe, sewn] = useMemo(() => {
    const W = 2.4;
    const T = 0.25; // how thick the knit is
    const STEP = 0.262; // from one layer to the next
    const R = STEP / 2;
    const y = (n) => T / 2 + 0.01 + n * STEP;
    // the strip seen from the side: z to the right (towards you), y up. The lower fold comes a little further forward
    const q = new THREE.Path();
    const LOW = 0.95;
    const HIGH = 0.79;
    const turn = (z, n, front) => q.lineTo(z, y(n)).absarc(z, y(n) + R, R, -Math.PI / 2, Math.PI / 2, !front);
    q.moveTo(1.14, y(0));
    turn(-0.86, 0, false);
    turn(LOW, 1, true);
    turn(-0.93, 2, false);
    turn(HIGH, 3, true);
    q.lineTo(-0.82, y(4));
    const L = q.getLength();
    const N = 260;
    const pts = q.getSpacedPoints(N);
    // the strip cut across: a long shape with round edges
    const ring = [];
    const h = T / 2;
    const A = 30;
    const C = 7;
    for (let i = 0; i <= C; i++) ring.push([-1, -Math.cos((i / C) * (Math.PI / 2)) * 1, Math.sin((i / C) * (Math.PI / 2))]);
    for (let i = 1; i < A; i++) ring.push([-1 + (2 * i) / A, 0, 1]);
    for (let i = 0; i <= C * 2; i++) ring.push([1, Math.sin((i / (C * 2)) * Math.PI), Math.cos((i / (C * 2)) * Math.PI)]);
    for (let i = 1; i < A; i++) ring.push([1 - (2 * i) / A, 0, -1]);
    for (let i = 0; i <= C; i++) ring.push([-1, -Math.sin((i / C) * (Math.PI / 2)), -Math.cos((i / C) * (Math.PI / 2))]);
    const M = ring.length;
    // the stitches run on round the edges: u follows the outline of the cut, and the outline holds a whole number
    // of repeats, so the stitches meet where it closes
    const per = [0];
    const at = ([a, round, side]) => [a * (W / 2 - h) + round * h, side * h];
    for (let j = 1; j < M; j++) {
      const [x0, y0] = at(ring[j - 1]);
      const [x1, y1] = at(ring[j]);
      per.push(per[j - 1] + Math.hypot(x1 - x0, y1 - y0));
    }
    const P = per[M - 1] + Math.hypot(at(ring[M - 1])[0] - at(ring[0])[0], at(ring[M - 1])[1] - at(ring[0])[1]);
    const reps = Math.round((P / W) * 2.2);
    const pos = new Float32Array((N + 1) * M * 3);
    const uv = new Float32Array((N + 1) * M * 2);
    // where two layers touch, the wool is in shadow: each edge is light along its middle and darker towards the
    // layers above and below it, so the folds read as separate thick rolls from the side
    const col = new Float32Array((N + 1) * M * 3);
    const idx = [];
    // no two layers lie quite alike: each is a little off to one side
    const aside = (k) => Math.sin(k * 15.5 + 1.2) * 0.075 + Math.sin(k * 41) * 0.014;
    for (let i = 0; i <= N; i++) {
      const k = i / N;
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(N, i + 1)];
      const l = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
      const nz = -(p1.y - p0.y) / l;
      const ny = (p1.x - p0.x) / l;
      const end = Math.min(1, Math.min(k, 1 - k) / 0.01);
      const t = Math.sqrt(1 - (1 - end) ** 2) * (1 + Math.sin(k * 31) * 0.04);
      const half = W / 2 - h + Math.sin(k * 17) * 0.02;
      for (let j = 0; j < M; j++) {
        const [a, round, side] = ring[j];
        const x = a * half + round * h + aside(k);
        // the wool gives: soft waves, fuller in the middle than at the edges
        const give = (Math.sin(x * 3.1 + k * 40) * 0.009 + Math.sin(x * 7.3 - k * 27) * 0.006) * (pts[i].y > 0.16 ? 1 : 0.4);
        const full = 1 + 0.1 * (1 - a * a);
        const off = side * h * t * full + give;
        const o = (i * M + j) * 3;
        pos[o] = x;
        pos[o + 1] = Math.max(0.004, pts[i].y + ny * off);
        pos[o + 2] = pts[i].x + nz * off;
        uv[(i * M + j) * 2] = (per[j] / P) * reps;
        const crease = round !== 0 ? 1 - 0.5 * Math.abs(side) ** 2.2 : 0.9;
        col[o] = crease;
        col[o + 1] = crease;
        col[o + 2] = crease;
        uv[(i * M + j) * 2 + 1] = 0.2 - (k * L) / 3.1;
        if (i < N && j < M - 1) {
          const c = i * M + j;
          idx.push(c, c + 1, c + M, c + 1, c + M + 1, c + M);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // the fringe: tufts of yarn knotted into the end, lying on the table
    const first = pts[0];
    const list = [];
    const F = 24;
    const rnd = (i) => Math.abs(Math.sin(i * 78.233 + 1.7) * 43758.5453) % 1;
    const YARNS = ["#1a1aff", "#1a1aff", "#8c8cff", "#0e0e10"].map((c) => new THREE.Color(c));
    for (let i = 0; i < F; i++) {
      const x = -W / 2 + 0.07 + (i / (F - 1)) * (W - 0.14) + aside(0);
      const c = YARNS[Math.floor(rnd(i) * 4)];
      const put = (m) => {
        const n = m.attributes.position.count;
        const col = new Float32Array(n * 3);
        for (let v = 0; v < n; v++) col.set([c.r, c.g, c.b], v * 3);
        m.setAttribute("color", new THREE.BufferAttribute(col, 3));
        list.push(m.toNonIndexed());
      };
      put(new THREE.SphereGeometry(0.046, 8, 6).scale(1, 1, 1.2).translate(x, first.y - 0.01, first.x + 0.02));
      for (let j = 0; j < 3; j++) {
        const a = rnd(i * 3 + j + 40) - 0.5;
        const len = 0.36 + rnd(i * 3 + j) * 0.07;
        const dx = (j - 1) * 0.03 + a * 0.05;
        const way = [[0, -0.01, 0.02], [dx * 0.5, -0.035, 0.1], [dx * 1.1, -0.1, 0.2], [dx * 1.7 + a * 0.04, -0.118, len + 0.02]].map(([u, v, w]) => new THREE.Vector3(x + u, first.y + v, first.x + w));
        put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(way), 7, 0.018, 5));
      }
    }
    const f = mergeGeometries(list);
    const r = R + h + 0.012;
    return [g, f, { y: y(3) + R + r * 0.8, z: HIGH + r * 0.62 }];
  }, []);
  useFrame((_, dt) => {
    // pointed at, the label lifts off the folds along its sewn edge
    lab.current.rotation.x = ease(lab.current.rotation.x, hot && live ? -0.85 : -0.4, dt, 6);
  });
  return (
    <>
      {/* the pointer finds the scarf by its box: its 45,000 stitched triangles are only drawn */}
      <mesh geometry={cloth} castShadow receiveShadow raycast={() => null}>
        <meshStandardMaterial map={knit} bumpMap={knit} bumpScale={2} roughness={1} vertexColors />
      </mesh>
      <Hit s={[2.57, 1.34, 2.44]} p={[0.02, 0.67, 0.01]} />
      <mesh geometry={fringe} castShadow raycast={() => null}>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <group ref={lab} position={[-0.04, sewn.y, sewn.z]} scale={0.74}>
        <mesh position={[0, -0.41, 0.012]} castShadow>
          <boxGeometry args={[1.5, 0.855, 0.02]} />
          <meshStandardMaterial color="#0b0b0c" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.41, 0.0235]}>
          <planeGeometry args={[1.5, 0.855]} />
          <meshStandardMaterial map={label} roughness={0.85} />
        </mesh>
        {[-0.66, -0.4, -0.13, 0.13, 0.4, 0.66].map((x) => (
          <mesh key={x} position={[x, -0.015, 0.03]}>
            <boxGeometry args={[0.1, 0.022, 0.012]} />
            <meshBasicMaterial color="#f4f4f7" />
          </mesh>
        ))}
      </group>
    </>
  );
};

const TULIP =
  "M60 154C92 154 112 130 111 94C110 66 106 44 99 24C93 36 86 44 77 49C73 36 68 22 60 8C52 22 47 36 43 49C34 44 27 36 21 24C14 44 10 66 9 94C8 130 28 154 60 154ZM63 140C70 118 74 84 76 55C85 84 81 118 63 140ZM57 140C50 118 46 84 44 55C35 84 39 118 57 140Z";

// The three phones on the table, each with a recording of its app in use, the app's own press states and screen changes
// included. The clips play while the room is awake and one round longer (Pace), or while the phone is pointed at, and stop
// off screen; with motion off a
// phone shows its still, the clip's first frame.
// The clips wait until the table has arrived and settled, then come one at a time: their download and their first
// frames on the graphics card would otherwise fall into the opening and make it stutter. Until then the phone shows its
// still, which is the clip's first frame.
const LATER = 1700; // ms after the opening
const EACH_CLIP = 700;
const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 1));
const useLoop = (src, live, hot, api, slot = 0) => {
  const dom = useThree((s) => s.gl.domElement);
  const [tex, setTex] = useState(null);
  const held = useRef(hot);
  const ctl = useRef(null);
  useEffect(() => {
    held.current = hot;
    if (ctl.current) ctl.current();
  }, [hot]);
  useEffect(() => {
    if (!live) return undefined;
    const room = api.current;
    let stop = () => {};
    let gone = false;
    let timer = 0;
    const begin = () => {
      if (gone) return;
      const v = document.createElement("video");
      Object.assign(v, { muted: true, playsInline: true, preload: "auto", loop: true, src: withBase(src) });
      // read only when the scene is drawn, and sent to the graphics card only when the frame has changed
      const t = new THREE.Texture(v);
      let shown = -1;
      t.isVideoTexture = true;
      t.update = () => {
        if (v.readyState >= 2 && v.currentTime !== shown) {
          shown = v.currentTime;
          t.needsUpdate = true;
        }
      };
      t.colorSpace = THREE.SRGBColorSpace;
      // the smaller copies keep its lines whole at a low angle
      t.anisotropy = 8;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      let near = true;
      const play = () => (near && (held.current || room.busy || room.round) ? v.play().catch(() => {}) : v.pause());
      room.onBusy.add(play);
      ctl.current = play;
      v.addEventListener(
        "loadeddata",
        () => {
          setTex(t);
          room.kick();
          play();
        },
        { once: true }
      );
      const io = new IntersectionObserver(([e]) => {
        near = e.isIntersecting;
        play();
      });
      io.observe(dom);
      stop = () => {
        ctl.current = null;
        room.onBusy.delete(play);
        io.disconnect();
        v.pause();
        v.removeAttribute("src");
        v.load();
        t.dispose();
      };
    };
    room.opened.then(() => {
      if (!gone) timer = setTimeout(() => idle(begin), LATER + slot * EACH_CLIP);
    });
    return () => {
      gone = true;
      clearTimeout(timer);
      stop();
      setTex(null);
    };
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  return tex;
};
// One shape and one size for all of them: they stand here at PHONE_S, so no phone is bigger than another.
export const PHONE_S = 0.84;
const PHONE_H = 2.75;
const PHONE_W = (PHONE_H * 390) / 844;
const PHONE_FACE = 0.062; // how far the screen sits in front of the middle of the body
const PHONE_BACK = 0.085; // and the back behind it
// standing: a little turned to the middle of the table, and more when it is pointed at.
// lying: on its back, the screen up and its foot towards you; pointed at, its top end lifts to show the screen
const AppPhone = ({ clip: src, still: first, turn = 0, lying = false, slot = 0, live, hot, api }) => {
  const still = useTex(first);
  const clip = useLoop(src, live, hot, api, slot);
  const g = useRef();
  const [body, face] = useMemo(
    () => [
      new THREE.ExtrudeGeometry(roundRect(PHONE_W + 0.1, PHONE_H + 0.1, 0.22), { depth: 0.09, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.06),
      faceGeo(roundRect(PHONE_W, PHONE_H, 0.18), PHONE_W, PHONE_H),
    ],
    []
  );
  useEffect(() => () => [body, face].forEach((x) => x.dispose()), [body, face]);
  useFrame((_, dt) => {
    const on = hot && live;
    if (lying) {
      // it turns on its foot, so the near edge stays on the table
      const up = ease(g.current.userData.up || 0, on ? 0.03 : 0, dt, 5);
      g.current.userData.up = up;
      const half = PHONE_H / 2 + 0.075;
      g.current.rotation.x = -Math.PI / 2 + up;
      g.current.position.set(0, PHONE_BACK * Math.cos(up) + half * Math.sin(up), half * (1 - Math.cos(up)));
    } else g.current.rotation.y = ease(g.current.rotation.y, on ? turn * 2.5 : turn, dt);
  });
  return (
    <group rotation={[0, lying ? turn : 0, 0]}>
      <group ref={g} position={lying ? [0, PHONE_BACK, 0] : [0, PHONE_H / 2 + 0.08, 0]} rotation={lying ? [-Math.PI / 2, 0, 0] : [-0.1, turn, 0]}>
        <mesh geometry={body} castShadow receiveShadow={lying}>
          <meshStandardMaterial color="#26252b" roughness={0.32} metalness={0.5} />
        </mesh>
        <mesh geometry={face} position={[0, 0, PHONE_FACE]}>
          <meshBasicMaterial key={clip ? clip.uuid : 0} map={clip || still} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};
// Rijksmuseum: rijkshunt, the group's app: join, pick a colour, the hint, phone down, found, the quiz, points, a tile
export const HaltePhone = (p) => <AppPhone {...p} clip="/videos/17-phone-loop.mp4" still="/images/objects/rijkshunt-phone-poster.webp" turn={-0.12} slot={0} />;
// de Voertaal: the sentence of the day, nouns sorted into de and het, a question built in its slots; it lies on the table
export const VoertaalPhone = (p) => <AppPhone {...p} clip="/videos/23-phone-loop.mp4" still="/images/objects/voertaal-phone-poster.webp" turn={0.45} lying slot={2} />;
// Unobravo: the breathing exercise, a question, a booking, the meditation tab; no faces (design/unobravo/film.js)
export const UnobravoPhone = (p) => <AppPhone {...p} clip="/videos/20-phone-loop.mp4" still="/images/objects/unobravo-phone-poster.webp" turn={0.12} slot={1} />;

// Collective Decision Making in Shared Spaces: one lamp and five switches, no two alike. Each is somebody's say: the lamp
// gives as much light as there are switches on. They follow the light, so the slider under the scene moves them too.
export const VOTES = ["lever", "dial", "button", "slide", "rocker"];
const PLATE_W = 2.2;
const PLATE_H = 1.62;
const round = (r, h, n = 36) => new THREE.CylinderGeometry(r, r, h, n).rotateX(Math.PI / 2);
const block = (w, h, r, depth, bevel = 0.02) => new THREE.ExtrudeGeometry(roundRect(w, h, r), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 });
const Metal = () => <meshStandardMaterial color="#d9dbe3" roughness={0.28} metalness={0.35} />;
const Ink = () => <meshStandardMaterial color="#0e0e10" roughness={0.6} />;
export const Switch = ({ live, hot, api }) => {
  const el = useRef({});
  const led = useRef();
  const on = useRef([1, 1, 1, 1, 1]); // how far each switch is on, 0 to 1
  const geo = useMemo(
    () => ({
      plate: block(PLATE_W, PLATE_H, 0.1, 0.06, 0.025),
      rockerHole: block(0.74, 1.2, 0.08, 0.02, 0),
      rocker: block(0.64, 1.1, 0.07, 0.05, 0.022),
      collar: round(0.15, 0.06),
      ball: new THREE.SphereGeometry(0.075, 20, 14),
      stick: new THREE.CylinderGeometry(0.062, 0.036, 0.36, 18).translate(0, 0.18, 0).rotateX(Math.PI / 2),
      dial: round(0.235, 0.17, 44),
      mark: new THREE.BoxGeometry(0.045, 0.2, 0.02).translate(0, 0.11, 0.092),
      well: round(0.235, 0.02),
      button: round(0.17, 0.14),
      track: block(0.1, 0.56, 0.05, 0.02, 0),
      cap: block(0.3, 0.15, 0.04, 0.09, 0.016),
      screw: round(0.034, 0.02, 16),
    }),
    []
  );
  // a fine brushed grain on the plate
  const grain = useMemo(() => {
    const [x, t] = canvasTex(440, 324);
    x.fillStyle = "#fff";
    x.fillRect(0, 0, 440, 324);
    for (let y = 0; y < 324; y++) {
      x.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "40,42,52"},${0.03 + Math.random() * 0.06})`;
      x.fillRect(0, y, 440, 1);
    }
    // the plate's own coordinates run in its units, from its middle
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / PLATE_W, 1 / PLATE_H);
    t.needsUpdate = true;
    return t;
  }, []);
  const dark = useMemo(() => new THREE.Color("#0d0d8a"), []);
  const glow = useMemo(() => new THREE.Color("#c9ccff"), []);
  useFrame((state, dt) => {
    const d = live ? dt : 1;
    const e = el.current;
    const time = state.clock.elapsedTime;
    VOTES.forEach((_, i) => {
      on.current[i] = ease(on.current[i], api.current.night > (i + 0.5) / VOTES.length ? 0 : 1, d, 15);
    });
    // pointed at, they hesitate, each in its own time
    const [lever, dial, button, slide, rocker] = on.current.map((v, i) => {
      const doubt = hot && live ? (0.5 + 0.5 * Math.sin(time * (2.1 + i * 0.5) + i * 1.9)) * 0.22 : 0;
      return (v * 2 - 1) * (1 - doubt);
    });
    e.lever.rotation.x = -lever * 0.5;
    e.dial.rotation.z = 0.7 - dial * 1.7;
    e.button.position.z = 0.135 - button * 0.035;
    e.slide.position.y = slide * 0.2;
    e.rocker.rotation.x = rocker * 0.085;
    // a small night light on the rocker, so the switches can be found in the dark
    led.current.color.lerpColors(dark, glow, Math.min(1, Math.max(0, (api.current.nightNow - 0.4) * 2.5)));
  });
  const part = (name) => (o) => {
    el.current[name] = o;
  };
  return (
    <group position={[0, 2.0, 0]}>
      <mesh geometry={geo.plate} castShadow receiveShadow>
        <meshStandardMaterial map={grain} color="#cdd0d8" roughness={0.38} metalness={0.25} />
      </mesh>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => (
        <mesh key={`${x}${y}`} geometry={geo.screw} position={[x * 1.0, y * 0.71, 0.09]}>
          <Ink />
        </mesh>
      ))}
      {/* the rocker */}
      <group position={[-0.58, 0, 0.08]}>
        <mesh geometry={geo.rockerHole}>
          <Ink />
        </mesh>
        <group ref={part("rocker")} position={[0, 0, 0.045]}>
          <mesh geometry={geo.rocker} castShadow>
            <meshStandardMaterial color="#1a1aff" roughness={0.42} />
          </mesh>
          <mesh position={[0, -0.42, 0.098]}>
            <circleGeometry args={[0.03, 20]} />
            <meshBasicMaterial ref={led} color="#3a3a44" toneMapped={false} />
          </mesh>
        </group>
      </group>
      {/* the lever */}
      <group position={[0.12, 0.34, 0.1]}>
        <mesh geometry={geo.collar} castShadow>
          <Ink />
        </mesh>
        <group ref={part("lever")} position={[0, 0, 0.02]}>
          <mesh geometry={geo.stick} castShadow>
            <Metal />
          </mesh>
          <mesh geometry={geo.ball} position={[0, 0, 0.37]} castShadow>
            <Metal />
          </mesh>
        </group>
      </group>
      {/* the dial */}
      <group ref={part("dial")} position={[0.72, 0.34, 0.16]}>
        <mesh geometry={geo.dial} castShadow>
          <Ink />
        </mesh>
        <mesh geometry={geo.mark}>
          <meshStandardMaterial color="#f4f4f7" roughness={0.5} />
        </mesh>
      </group>
      {/* the push button */}
      <group position={[0.12, -0.36, 0]}>
        <mesh geometry={geo.well} position={[0, 0, 0.09]}>
          <Ink />
        </mesh>
        <mesh ref={part("button")} geometry={geo.button} castShadow>
          <meshStandardMaterial color="#8c8cff" roughness={0.4} />
        </mesh>
      </group>
      {/* the slide */}
      <group position={[0.72, -0.36, 0.08]}>
        <mesh geometry={geo.track}>
          <Ink />
        </mesh>
        <mesh ref={part("slide")} geometry={geo.cap} position={[0, 0, 0.02]} castShadow>
          <meshStandardMaterial color="#f4f4f7" roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
};

// The Meme Ontology: Doge, printed from Know Your Meme (design/objects/meme_print.py) and taped to the wall next to the
// switch. Three strips of black gaffer tape, the tape of gigs and projector set-ups, hold it; the fourth corner has come
// loose and curls off the wall, further when pointed at. It hangs just in front of the name painted on the wall (its place
// is in index.js), so the paint never shows through, and low enough that the tape stays clear of the black letters.
const PRINT_W = 1.35;
const PRINT_H = PRINT_W / Math.SQRT2; // A-paper
const PRINT_Y = 0.66;
const LOOSE = 0.45; // how far in from the loose corner the paper has left the wall
const TAPE = [
  [-1, 1, 0.5],
  [1, 1, -0.44],
  [-1, -1, -0.8],
];
// k is how tightly the loose corner rolls: the part past the fold bends round a circle of radius 1/k
const curl = (geo, flat, k) => {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = flat[i * 3];
    const y = flat[i * 3 + 1];
    const z = flat[i * 3 + 2];
    const s = LOOSE - (PRINT_W / 2 - x + (y + PRINT_H / 2)) / Math.SQRT2;
    if (s <= 0) p.setXYZ(i, x, y, z);
    else {
      const back = (s - Math.sin(s * k) / k) / Math.SQRT2;
      p.setXYZ(i, x - back, y + back, z + (1 - Math.cos(s * k)) / k);
    }
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
};
export const MemePrint = ({ live, hot }) => {
  const print = useTex("/images/objects/meme-print.webp");
  const roll = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  const [paper, flat, tape, tapeTex, under] = useMemo(() => {
    const g = new THREE.PlaneGeometry(PRINT_W, PRINT_H, 24, 17);
    const p = g.attributes.position;
    // held at three corners, the sheet stands a little off the wall in the middle
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.008 * (1 - (p.getX(i) / (PRINT_W / 2)) ** 2) * (1 - (p.getY(i) / (PRINT_H / 2)) ** 2));
    const f = Float32Array.from(p.array);
    curl(g, f, 0.9);
    // gaffer tape, torn by hand at both ends, a little crooked: matte black cloth with its threads just showing
    const [x, t] = canvasTex(128, 40);
    x.fillStyle = "#232327";
    x.beginPath();
    x.moveTo(6, 0);
    for (let y = 0; y <= 40; y += 5) x.lineTo(y % 10 ? 2 : 8, y);
    for (let y = 40; y >= 0; y -= 5) x.lineTo(y % 10 ? 126 : 120, y);
    x.fill();
    x.clip();
    x.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 1; i < 128; i += 3) x.fillRect(i, 0, 1, 40);
    for (let j = 1; j < 40; j += 3) x.fillRect(0, j, 128, 1);
    const strips = TAPE.map(([sx, sy, a], i) =>
      new THREE.PlaneGeometry(0.38 + i * 0.03, 0.12)
        .rotateZ(a)
        .translate(sx * (PRINT_W / 2 - 0.045), sy * (PRINT_H / 2 - 0.035), 0.004)
    );
    // the shadow the sheet leaves on the wall where it lies close to it, deeper under the loose corner, which stands off
    // the wall (the sheet casts none of its own: a cast shadow drew a line where the wall meets the floor)
    const [c, u] = canvasTex(64, 48);
    const img = c.createImageData(64, 48);
    const edge = (v, n, m) => Math.min(1, Math.max(0, Math.min(v, n - 1 - v) / m));
    for (let j = 0; j < 48; j++)
      for (let i = 0; i < 64; i++) {
        const a = edge(i, 64, 7) * edge(j, 48, 7);
        const near = Math.max(0, 1 - Math.hypot(i - 52, j - 37) / 12) ** 2;
        img.data[(j * 64 + i) * 4 + 3] = Math.round(255 * Math.min(1, 0.66 * a * a * (3 - 2 * a) + 0.5 * near));
      }
    c.putImageData(img, 0, 0);
    return [g, f, mergeGeometries(strips), t, u];
  }, []);
  useEffect(() => () => [paper, tape, tapeTex, under].forEach((x) => x.dispose()), [paper, tape, tapeTex, under]);
  useFrame((_, dt) => {
    const to = hot && live ? 1 : 0;
    const was = roll.current;
    roll.current = Math.abs(to - was) < 0.002 ? to : ease(was, to, live ? dt : 1, 6);
    if (roll.current !== was) {
      curl(paper, flat, 0.9 + roll.current * 2.1);
      invalidate();
    }
  });
  return (
    <group position={[0, PRINT_Y, 0]} rotation={[0, 0, -0.035]}>
      <mesh position={[0.02, -0.03, -0.008]} raycast={() => null}>
        <planeGeometry args={[PRINT_W + 0.2, PRINT_H + 0.2]} />
        <meshBasicMaterial map={under} color="#0e0e10" transparent opacity={0.45} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={paper} receiveShadow raycast={() => null}>
        <meshStandardMaterial map={print} roughness={0.85} />
      </mesh>
      {/* the back of the sheet, white, seen where it curls */}
      <mesh geometry={paper} raycast={() => null}>
        <meshStandardMaterial color="#ebebe8" roughness={0.9} side={THREE.BackSide} />
      </mesh>
      <mesh geometry={tape} raycast={() => null}>
        <meshStandardMaterial map={tapeTex} roughness={0.95} alphaTest={0.5} />
      </mesh>
      <Hit s={[PRINT_W, PRINT_H, 0.12]} p={[0, 0, 0.04]} />
    </group>
  );
};

// Archivio Luki Massa: an archive folder; point at it and it opens on the records
export const Folder = ({ live, hot }) => {
  const map = useTex("/images/objects/record.webp");
  const cover = useRef();
  const sheets = useRef();
  const [ctx, tex] = useMemo(() => canvasTex(900, 640), []);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const paint = () => {
      ctx.fillStyle = "#b9b1a0";
      ctx.fillRect(0, 0, 900, 640);
      ctx.fillStyle = "#f4f3ee";
      ctx.fillRect(120, 150, 660, 300);
      ctx.strokeStyle = "#0e0e10";
      ctx.lineWidth = 3;
      ctx.strokeRect(120, 150, 660, 300);
      ctx.fillStyle = "#0e0e10";
      ctx.font = '700 60px "Inter Tight", sans-serif';
      ctx.fillText("Archivio", 155, 235);
      ctx.fillText("Associazione Luki Massa", 155, 300, 590);
      ctx.fillStyle = "#1a1aff";
      ctx.font = '500 42px "JetBrains Mono", monospace';
      ctx.fillText("1976-2015", 155, 400);
      ctx.fillText("9,882 scans", 480, 400);
      tex.needsUpdate = true;
      invalidate();
    };
    paint();
    document.fonts.ready.then(paint);
  }, [ctx, tex, invalidate]);
  const W = 2.5;
  const D = 1.78;
  useFrame((_, dt) => {
    const o = hot ? 1 : 0;
    const d = live ? dt : 1;
    cover.current.rotation.x = ease(cover.current.rotation.x, 0.05 + o * -2.4 + (o ? 0 : -0.1), d, 5);
    sheets.current.children.forEach((c, i) => {
      c.position.x = ease(c.position.x, (i - 2.5) * (0.01 + o * 0.13), d, 5);
      c.rotation.y = ease(c.rotation.y, (i - 2.5) * (0.008 - o * 0.07), d, 5);
    });
  });
  const card = <meshStandardMaterial color="#b9b1a0" roughness={0.95} side={THREE.DoubleSide} />;
  return (
    <>
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.03, D]} />
        {card}
      </mesh>
      <group ref={sheets}>
        {Array.from({ length: 6 }, (_, i) => (
          <group key={i} position={[0, 0.05 + i * 0.022, 0.05]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[2.2, 0.012, 1.5]} />
              <meshStandardMaterial color={i === 3 ? "#1a1aff" : "#f4f3ee"} roughness={0.95} />
            </mesh>
            {i === 5 && (
              <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[2.16, 1.437]} />
                <meshStandardMaterial map={map} roughness={0.95} />
              </mesh>
            )}
          </group>
        ))}
      </group>
      <group ref={cover} position={[0, 0.2, -D / 2]} rotation={[-0.05, 0, 0]}>
        <mesh position={[0, 0.0, D / 2]} castShadow>
          <boxGeometry args={[W, 0.025, D]} />
          {card}
        </mesh>
        <mesh position={[0, 0.0145, D / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W, D]} />
          <meshStandardMaterial map={tex} roughness={0.95} />
        </mesh>
      </group>
      <mesh position={[W / 2 - 0.55, 0.06, D / 2 + 0.1]} castShadow>
        <boxGeometry args={[0.6, 0.03, 0.26]} />
        <meshStandardMaterial color="#1a1aff" roughness={0.9} />
      </mesh>
    </>
  );
};

// with the light off, a soft torch follows the pointer over the table
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);
export const Torch = ({ api, live }) => {
  const l = useRef();
  const hit = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ raycaster, camera, pointer }, dt) => {
    if (live) {
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(floor, hit)) {
        hit.set(Math.max(-6, Math.min(6, hit.x)), 2.3, Math.max(-3, Math.min(4, hit.z)) + 1);
        l.current.position.lerp(hit, Math.min(1, dt * 6));
      }
    }
    l.current.intensity = api.current.nightNow * 26;
  });
  return <pointLight ref={l} position={[0, 2.3, 2]} color="#e6e8ff" distance={8} decay={1.8} />;
};

// a ring of dust where a thing is put down
export const Dust = ({ api, live }) => {
  const m = useRef();
  const t = useRef(1);
  useFrame((_, dt) => {
    const d = api.current.dust;
    if (d && live) {
      m.current.position.set(d[0], 0.015, d[1]);
      t.current = 0;
      api.current.dust = null;
    }
    t.current = Math.min(1, t.current + dt * 2.2);
    const e = 1 - (1 - t.current) ** 3;
    m.current.scale.setScalar(0.5 + e * 1.4);
    m.current.material.opacity = (1 - t.current) * 0.5;
  });
  return (
    <mesh ref={m} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <ringGeometry args={[0.9, 1, 64]} />
      <meshBasicMaterial color="#1a1aff" transparent opacity={0} depthWrite={false} />
    </mesh>
  );
};

// the name on the wall: letters rise one by one, lean away from the pointer, and change with the light
const NAME = "alice picco";
const EM = 2.62;
const GAP = -0.045;
const NIGHTBLUE = new THREE.Color("#8c8cff");
const makeLetters = () => {
  const P = 360;
  const font = `600 ${P}px "Inter Tight", sans-serif`;
  const [m] = canvasTex(8, 8);
  m.font = font;
  let x = 0;
  const out = [...NAME].map((ch) => {
    const w = m.measureText(ch).width / P;
    const at = x + w / 2;
    x += w + GAP;
    if (ch === " ") return null;
    const [c, t] = canvasTex(Math.ceil((w + 0.2) * P), Math.ceil(1.3 * P));
    c.font = font;
    c.fillStyle = "#fff";
    c.fillText(ch, 0.1 * P, 0.95 * P);
    return { ch, t, w: (w + 0.2) * EM, at };
  });
  const k = 12.5 / ((x - GAP) * EM);
  return { k, list: out.filter(Boolean).map((l) => ({ ...l, x: (l.at - (x - GAP) / 2) * EM })) };
};
export const Name = ({ api, live }) => {
  const [set, setSet] = useState(makeLetters);
  const g = useRef();
  const t = useRef(9); // the page has already shown the name, so it does not rise again
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    document.fonts.load('600 360px "Inter Tight"').then(() => {
      setSet(makeLetters());
      // a few frames rather than one: the new letters are only there once React has put them in
      if (api.current.kick) api.current.kick();
      else invalidate();
    });
  }, [invalidate, api]);
  useFrame(({ pointer }, dt) => {
    t.current += Math.min(dt, 0.05);
    g.current.children.forEach((m, i) => {
      const b = Math.max(0, Math.min(1, (t.current - i * 0.07) / 0.8));
      const rise = (1 - (1 - b) ** 4 - 1) * 4;
      const dx = m.userData.x * set.k * 0.15 - pointer.x;
      const near = live ? Math.max(0, 1 - Math.abs(dx) / 0.28) * Math.max(0, Math.min(1, pointer.y * 1.6)) : 0;
      m.position.y = ease(m.position.y, (live ? rise : 0) + near * 0.16, live ? dt : 1, 10);
      m.rotation.z = ease(m.rotation.z, -Math.sign(dx) * near * 0.13, live ? dt : 1, 8);
      const ink = nameAt(api.current.nightNow);
      m.material.color.set(ink.from).lerp(NIGHTBLUE, ink.t);
    });
  });
  return (
    <group ref={g} position={[0, 2.3, -3.5]} scale={set.k}>
      {set.list.map((l, i) => (
        <mesh key={i} position={[l.x, 0, i * 0.002]} userData={{ x: l.x }} raycast={() => null}>
          <planeGeometry args={[l.w, 1.3 * EM]} />
          <meshBasicMaterial map={l.t} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};
