import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { withBase } from "../../utils";
import { ease, faceGeo, roundRect, useTex } from "./Props";

// Unobravo: the redesign's breathing exercise, Respiro 4-7-8, as a thing on the table. The Medita mark (two petals
// and a dot) in soft matte plastic: it fills for 4 seconds, holds for 7, empties for 8. The dot rests between the
// petals and rises and sinks with them. The phone lies in front of it on the same exercise, in step with it.
const IN = 4;
const HOLD = 7;
const OUT = 8;
const CYCLE = IN + HOLD + OUT;
const wave = (k) => 0.5 - 0.5 * Math.cos(Math.PI * k);
// how full the breath is, 0 to 1, at a moment of the cycle
const fill = (c) => (c < IN ? wave(c / IN) : c < IN + HOLD ? 1 : 1 - wave((c - IN - HOLD) / OUT));
// with motion off it stays half full, as the still on the phone
const START = IN / 2;

// the clip is the app's own screen at its own pace (6 s): in, hold, out. Here it runs at the object's pace: each
// stretch of the cycle plays its part of the clip, the hold waits on its frame. [cycle from, to, clip from, to]
const CLIP = "/images/objects/phone-breathe.mp4";
const STILL = "/images/objects/phone-breathe-poster.jpg";
const SYNC = [[0, 4, 0, 2.3], [4, 4.7, 2.3, 3.0], [4.7, 10.4, 3.0, 3.0], [10.4, 11, 3.0, 3.6], [11, 18.8, 3.6, 5.75], [18.8, 19, 5.75, 6.0]];
const clipAt = (c) => {
  const s = SYNC.find((q) => c < q[1]) || SYNC[SYNC.length - 1];
  return [s[2] + ((s[3] - s[2]) * (c - s[0])) / (s[1] - s[0]), (s[3] - s[2]) / (s[1] - s[0])];
};

// The clip on a texture that is read only when the scene is drawn; it plays while the room is awake or the thing is
// pointed at, and only at the speed the breath asks for. With motion off it is the still.
const useBreathClip = (live, hot, api) => {
  const still = useTex(STILL);
  const dom = useThree((s) => s.gl.domElement);
  const [tex, setTex] = useState(null);
  const ctl = useRef(null);
  const held = useRef(hot);
  useEffect(() => {
    held.current = hot;
    if (ctl.current) ctl.current.play();
  }, [hot]);
  useEffect(() => {
    if (!live) return undefined;
    const room = api.current;
    const v = document.createElement("video");
    Object.assign(v, { muted: true, playsInline: true, preload: "auto", loop: true, src: withBase(CLIP) });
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
    t.anisotropy = 4;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    let near = true;
    let rate = 1;
    const play = () => (near && rate > 0 && (held.current || room.busy) ? v.play().catch(() => {}) : v.pause());
    room.onBusy.add(play);
    ctl.current = {
      play,
      // called every frame with the moment of the cycle: the clip keeps its pace and catches up if it drifts
      steer: (c) => {
        if (v.readyState < 2) return;
        const [at, r] = clipAt(c);
        const d = v.duration || 6;
        const off = Math.abs(v.currentTime - at);
        if (Math.min(off, d - off) > 0.3 && !v.seeking) v.currentTime = at;
        if (r !== rate) {
          rate = r;
          if (r > 0) v.playbackRate = r;
          play();
        }
      },
    };
    v.addEventListener(
      "loadeddata",
      () => {
        setTex(t);
        room.kick();
      },
      { once: true }
    );
    const io = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      play();
    });
    io.observe(dom);
    return () => {
      ctl.current = null;
      room.onBusy.delete(play);
      io.disconnect();
      v.pause();
      v.removeAttribute("src");
      v.load();
      t.dispose();
      setTex(null);
    };
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  return [tex || still, ctl];
};

// The Medita mark, traced from the app (phone-medita-poster.jpg). The left petal, in petal heights from the middle of
// the mark's base; the right petal is its mirror. Each leans out, full at the top, and the two cross at the base.
const PETAL = [
  [0.2845, 0.4876], [0.2986, 0.4463], [0.3086, 0.4022], [0.3133, 0.356], [0.3119, 0.3085], [0.3034, 0.2609], [0.2876, 0.2149], [0.2643, 0.1717],
  [0.2343, 0.1327], [0.1986, 0.0987], [0.1585, 0.0698], [0.1154, 0.046], [0.0702, 0.027], [0.0234, 0.0128], [-0.0243, 0.0035], [-0.0726, 0],
  [-0.1206, 0.0031], [-0.1673, 0.0135], [-0.2114, 0.0311], [-0.2518, 0.0553], [-0.2875, 0.0848], [-0.3183, 0.1178], [-0.3444, 0.1527], [-0.3664, 0.1881],
  [-0.3852, 0.223], [-0.4016, 0.257], [-0.4164, 0.29], [-0.43, 0.3222], [-0.4429, 0.3541], [-0.455, 0.3862], [-0.4663, 0.4188], [-0.4766, 0.4525],
  [-0.4857, 0.4876], [-0.4935, 0.5243], [-0.5, 0.5631], [-0.5054, 0.6043], [-0.5094, 0.6486], [-0.5114, 0.6965], [-0.5099, 0.7477], [-0.5029, 0.8013],
  [-0.488, 0.855], [-0.4634, 0.9053], [-0.4282, 0.948], [-0.3835, 0.9794], [-0.3316, 0.9969], [-0.276, 1], [-0.2206, 0.9902], [-0.1682, 0.9708],
  [-0.1206, 0.9458], [-0.0781, 0.9189], [-0.0401, 0.8925], [-0.0054, 0.8675], [0.0268, 0.8434], [0.0567, 0.8193], [0.0842, 0.7942], [0.1092, 0.7676],
  [0.1316, 0.7398], [0.1518, 0.7112], [0.1709, 0.6824], [0.1896, 0.6534], [0.2087, 0.624], [0.2284, 0.5935], [0.2482, 0.561], [0.2673, 0.5258],
];
// the dot: its centre above the base and its radius, in the same units
const DOT_AT = 1.3875;
const DOT_R = 0.0878;
// the mark's tones: coral left, tan right, the overlap where they cross, the dot in the app's brighter orange
const CORAL = "#e59570";
const TAN = "#dcb093";
const LENS = "#d2724a";
const DOT = "#de6b3e";

const MH = 1.16; // the petals' height on the table
const DEEP = 0.34; // the piece's depth
const ROUND = 0.055; // its round edge
// breathing in it grows across and up from its base, and the dot lifts by its own width: at full breath the mark is
// whole, with the dot where the app has it
const GROW = 0.045;
const SWELL = 0.06;
const LIFT = DOT_R * 2;

// where a ray from o leaves a closed outline
const reach = (poly, o, dx, dy) => {
  let far = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const den = dx * ey - dy * ex;
    if (Math.abs(den) > 1e-12) {
      const ax = a[0] - o[0];
      const ay = a[1] - o[1];
      const t = (ax * ey - ay * ex) / den;
      const u = (ax * dy - ay * dx) / den;
      if (u >= 0 && u <= 1 && t > far) far = t;
    }
  }
  return far;
};

// one piece: the outline of both petals together, extruded with a round edge, standing on a flat foot. A small
// picture of the three tones is laid on it straight through, so each petal's face and edge has its colour and the
// overlap is the darker lens
const useMark = () =>
  useMemo(() => {
    const L = PETAL.map(([x, y]) => [x * MH, y * MH]);
    const R = L.map(([x, y]) => [-x, y]).reverse();
    const o = [0, 0.45 * MH];
    const shape = new THREE.Shape();
    const N = 240;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      // a soft maximum: the notch between the petals is rounded just enough for the edge to follow it
      const r = (reach(L, o, dx, dy) ** 16 + reach(R, o, dx, dy) ** 16) ** (1 / 16);
      if (i) shape.lineTo(o[0] + dx * r, o[1] + dy * r);
      else shape.moveTo(o[0] + dx * r, o[1] + dy * r);
    }
    shape.closePath();
    const core = DEEP - 2 * ROUND;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: core, bevelEnabled: true, bevelThickness: ROUND, bevelSize: ROUND, bevelOffset: -ROUND, bevelSegments: 7, curveSegments: 1 }).translate(0, 0, -core / 2);
    // the foot: sunk a little and cut flat
    geo.computeBoundingBox();
    const sink = geo.boundingBox.min.y - 0.015;
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, p.getY(i) - sink));
    // the picture's frame, in the mark's own units
    const F = [-0.62 * MH, -0.06 * MH, 1.24 * MH, 1.14 * MH];
    const uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - F[0]) / F[2], (p.getY(i) + sink - F[1]) / F[3]);
    geo.computeVertexNormals();
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = Math.round((512 * F[3]) / F[2]);
    const x = c.getContext("2d");
    const path = (poly) => {
      const q = new Path2D();
      poly.forEach(([px, py], i) => q[i ? "lineTo" : "moveTo"](((px - F[0]) / F[2]) * c.width, (1 - (py - F[1]) / F[3]) * c.height));
      q.closePath();
      return q;
    };
    const left = path(L);
    const right = path(R);
    x.lineWidth = 14;
    x.lineJoin = "round";
    [[right, TAN], [left, CORAL]].forEach(([q, col]) => {
      x.fillStyle = col;
      x.strokeStyle = col;
      x.fill(q);
      x.stroke(q);
    });
    x.fillStyle = TAN;
    x.fill(right);
    x.save();
    x.clip(right);
    x.fillStyle = LENS;
    x.fill(left);
    x.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    // the dot: a thick coin with the same round edge, in the same plane
    const disc = new THREE.Shape(Array.from({ length: 48 }, (_, i) => new THREE.Vector2(Math.cos((i / 48) * Math.PI * 2) * DOT_R * MH, Math.sin((i / 48) * Math.PI * 2) * DOT_R * MH)));
    const coin = new THREE.ExtrudeGeometry(disc, { depth: DEEP * 0.4, bevelEnabled: true, bevelThickness: DOT_R * MH * 0.55, bevelSize: DOT_R * MH * 0.55, bevelOffset: -DOT_R * MH * 0.55, bevelSegments: 7, curveSegments: 40 }).translate(0, 0, -DEEP * 0.2);
    return { geo, tex, coin };
  }, []);

// matte. Under the night torch a light colour would burn to white: past full brightness it keeps its hue instead
const matte = (opts) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.86, ...opts });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight /= max(1.0, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)));\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "keep-hue";
  return m;
};

// the phone, put down flat in front of the mark
const PH_H = 1.05;
const PH_W = (PH_H * 720) / 1556;

export const Respiro = ({ live, hot, api }) => {
  const [clip, ctl] = useBreathClip(live, hot, api);
  const { geo, tex, coin } = useMark();
  const mats = useMemo(() => [matte({ map: tex }), matte({ color: DOT })], [tex]);
  const g = useRef();
  const body = useRef();
  const dot = useRef();
  const t = useRef(START);
  const [phone, screen] = useMemo(
    () => [
      new THREE.ExtrudeGeometry(roundRect(PH_W + 0.07, PH_H + 0.07, 0.15), { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.045),
      faceGeo(roundRect(PH_W, PH_H, 0.12), PH_W, PH_H),
    ],
    []
  );
  useEffect(
    () => () => {
      [geo, coin, tex, phone, screen, ...mats].forEach((x) => x.dispose());
    },
    [geo, coin, tex, mats, phone, screen]
  );
  useFrame((_, dt) => {
    if (live) t.current = (t.current + dt) % CYCLE;
    const c = live ? t.current : START;
    const k = fill(c);
    const sx = 1 + GROW * (2 * k - 1);
    body.current.scale.set(sx, sx, 1 + SWELL * (2 * k - 1));
    dot.current.position.y = (DOT_AT - LIFT * (1 - k)) * MH;
    // pointed at, it turns a little, to show it is a solid thing
    g.current.rotation.y = ease(g.current.rotation.y, hot && live ? 0.45 : 0, live ? dt : 1, 4);
    if (ctl.current) ctl.current.steer(c);
  });
  return (
    <group ref={g}>
      <group ref={body}>
        <mesh geometry={geo} material={mats[0]} castShadow receiveShadow />
        <mesh ref={dot} geometry={coin} material={mats[1]} position={[0, (DOT_AT - LIFT / 2) * MH, 0]} castShadow receiveShadow />
      </group>
      <group position={[0.1, 0.062, 0.84]} rotation={[-Math.PI / 2, 0, 0.22]}>
        <mesh geometry={phone} castShadow receiveShadow>
          <meshStandardMaterial color="#2b292e" roughness={0.32} metalness={0.5} />
        </mesh>
        <mesh geometry={screen} position={[0, 0, 0.047]}>
          <meshBasicMaterial key={clip.uuid} map={clip} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};
