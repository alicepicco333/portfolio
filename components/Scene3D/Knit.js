import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Hit } from "./bake";

// Teigetje & Woelrat: a thick hand-knitted scarf folded on itself on the table, with the woven label that closes their
// site sewn on it. Nothing in it is exact, as in real knitwear: the folds round out and sag, the layers lie askew, one
// end slips out, the edges wave and roll, the rows wander, no two stitches are alike and the fringe lies in clumps.
// The shape is worked out once, when the scarf arrives. The stitches are drawn by its material, from a small chart
// of their colours, so they stay sharp close up and need no picture to download.

// (as in Props.js, which passes this file on: kept here so the two files do not import each other)
const ease = (from, to, dt, k = 7) => from + (to - from) * Math.min(1, dt * k);
const canvasTex = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return [c.getContext("2d"), t];
};
// the same "random" numbers at every visit
const rnd = (i) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// The yarn, all in one place: change these to re-dye the scarf, its stripes and its fringe together. Each colour is
// spun from three fibres of a slightly different shade and hue (see the chart), so no stitch is a flat colour. They are
// Teigetje & Woelrat's own knitwear colours, taken from their photographs: the soft lime of their rib turtlenecks, the
// black of their rib top (a charcoal), and a brick between their brick cloak and trousers
const YARN_COLOURS = {
  lime: "#9cb13a",
  charcoal: "#24282a",
  brick: "#84362a",
};
const YARN = [YARN_COLOURS.lime, YARN_COLOURS.charcoal, YARN_COLOURS.brick];
// the stripes, in 24ths of a repeat along the scarf, by their place in YARN: a lime ground, crossed by two black
// stripes with a narrower brick one between them
const BAND = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 1, 1, 1, 0];
const REPEAT = 2.43;
// where in the repeat the first end starts: in the lime, the colour of its fringe; and the label sits on lime, on the
// upper fold, clear of the black and brick
const PHASE = 0.2;

const W = 2.4; // the strip's width
const T = 0.16; // and thickness: a rib, knitted firmly
const h = T / 2;
const HALF = W / 2 - h;
const A = 44; // steps across each face
const C = 6; // steps round a quarter of an edge
const EDGE = 0.5; // how far the edge rounds out, against the thickness: a flat selvedge, not a tube
// the layers from the table up: the lower ones are pressed flatter by the ones above
const TH = [0.8, 0.85, 0.96, 1, 1.05];
const Y = [h * TH[0] + 0.006];
for (let n = 1; n < 5; n++) Y.push(Y[n - 1] + h * (TH[n - 1] + TH[n]) + 0.004);
// how far each fold rounds out beyond a half circle, and how much it sags
const BULGE = [0.09, 0.15, 0.08, 0.08];
const SAG = [0.1, 0.22, 0.1, 0.4];
// how much the edges roll: a rib hardly curls, so only a little, most on the top layer, which nothing holds down
const ROLL = [0.05, 0.04, 0.04, 0.05, 0.08];
// where the strip turns, seen from the side, for a place a across it (-1 to 1): no fold edge is straight or parallel
// to another, and the first end slips out further on one side
const turns = (a) => [
  1.13 + 0.08 * a + 0.025 * Math.sin(2.4 * a + 0.3), // the first end, out in front, with the fringe
  -0.86 + 0.03 * a + 0.012 * Math.sin(3.1 * a + 1), // the bottom fold, at the back
  0.85 - 0.05 * a + 0.018 * Math.sin(2.7 * a + 2.2), // the lower fold in front
  -0.93 + 0.035 * a + 0.012 * Math.sin(2.3 * a + 0.2),
  0.99 + 0.045 * a + 0.02 * Math.sin(3.3 * a + 0.9), // the upper fold in front, with the label, over the lower one
  -0.8 - 0.04 * a + 0.02 * Math.sin(2 * a), // the other end, on top at the back
];
// the strip from end to end: five layers joined by four folds, and how many steps each gets along the strip
const PIECES = [
  { n: 0, from: 0, to: 1, k: 28 },
  { n: 0, fold: 1, dir: -1, k: 18 },
  { n: 1, from: 1, to: 2, k: 20 },
  { n: 1, fold: 2, dir: 1, k: 18 },
  { n: 2, from: 2, to: 3, k: 20 },
  { n: 2, fold: 3, dir: -1, k: 18 },
  { n: 3, from: 3, to: 4, k: 20 },
  { n: 3, fold: 4, dir: 1, k: 18 },
  { n: 4, from: 4, to: 5, k: 18 },
];
const LABEL_FOLD = 7; // the upper front fold
const LABEL_AT = 0.62; // how far round it the label is sewn on
const LABEL_X = -0.06;
const LABEL_SCALE = 0.58;
const LABEL_W = 1.5 * LABEL_SCALE;
// how far the label leans out from the fold, at rest and pointed at: it starts at rest, so it is right without motion too
const LEAN = -0.12;
const LIFT = -0.92;

// The stitches, drawn by the scarf's material: a 2x2 rib, two knit columns standing out together and two purl columns
// sunk between them, the same on both faces. From afar only the rib shows; close up, the V's of the knit stitches on
// the ribs and the purl bumps in the troughs; very close, the twist of the yarn and its fibres. A stitch's colour is
// in the chart (one texel a stitch); the legs reach up into the row above, so the stripes meet in the zigzag of the
// stitches. Around the label's seam the knit gathers a little.
const KNIT = /* glsl */ `
uniform vec4 uSeam;
float kHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// the rib across four columns: a broad, flat-topped ridge over the knit pair (columns 0 and 1 of four), 1 on its crest,
// falling steeply into a narrow crease where the purl pair is almost closed, as in a rib at rest
float kRib(float x) {
  float d = abs(mod(x + 1.0, 4.0) - 2.0) / 1.75;
  return max(0.0, 1.0 - d * d * d * d);
}
// a leg of a knit stitch: a plump loop of yarn leaning out from the column's middle. p: from the middle (0) to the
// side (0.5) of the column, and up the row. fib: which of the yarn's fibres shows on this twist of it
float kLeg(vec2 p, float r, float ply, out float fib) {
  vec2 d = (p - vec2(0.23 + (r - 0.5) * 0.04, 0.5)) * vec2(1.0, 0.72);
  float t = dot(d, vec2(0.42, 0.91)) / 0.42;
  float w = dot(d, vec2(0.91, -0.42)) / (0.2 * (0.92 + 0.16 * r));
  fib = kHash(vec2(floor(t * 1.6 - w * 0.3 + r * 5.0), r * 91.7));
  return smoothstep(0.0, 1.0, 1.0 - t * t - w * w) * (1.0 - ply * 0.35 * (0.5 + 0.5 * sin((t * 1.5 - w * 0.25) * 6.2832)));
}
// the knit's height at a place (in stitches), with what it is made of there: whose row, which fibre, and how deep in
// its own stitch (sh: 0 between loops, 1 on top of one). v brings in the stitches, ply the twist of the yarn; rows,
// before the stitches show, the ridge of each row along the ribs
float kKnit(vec2 st, float v, float rows, float ply, out float row, out float fib, out float sh) {
  float rib = kRib(st.x);
  float c = floor(st.x);
  float x = abs(fract(st.x) - 0.5);
  float r0 = floor(st.y);
  float f0;
  float f1;
  float h0 = kLeg(vec2(x, st.y - r0), kHash(vec2(c, r0)), ply, f0);
  float h1 = kLeg(vec2(x, st.y - r0 + 1.0), kHash(vec2(c, r0 - 1.0)), ply, f1);
  row = h1 > h0 ? r0 - 1.0 : r0;
  fib = h1 > h0 ? f1 : f0;
  // purl: the tops of the loops lie across the column, every other row half a stitch over
  vec2 q = vec2(fract(st.x + 0.5 * mod(r0, 2.0)) - 0.5, fract(st.y) - 0.5) / vec2(0.5, 0.42);
  sh = mix(smoothstep(0.0, 1.0, 1.0 - dot(q, q)), max(h0, h1), rib);
  return rib + v * 0.35 * (sh - 0.6) + (1.0 - v) * rows * 0.1 * rib * cos(6.2832 * st.y);
}
float kPucker(vec2 st) {
  float d = st.y - uSeam.x - (st.x - uSeam.y) * uSeam.w;
  float along = smoothstep(uSeam.y - 4.4, uSeam.y + 1.8, st.x) * smoothstep(uSeam.z + 4.4, uSeam.z - 1.8, st.x);
  return sin((st.x - uSeam.y) * 1.07 + sin(st.x * 0.4) * 0.8) * along * smoothstep(-2.6, 0.9, d) * exp(-max(d, 0.0) * 0.23);
}
`;
const MAP = /* glsl */ `
vec2 kSz = vec2(textureSize(map, 0));
vec2 kSt = vMapUv * kSz;
vec2 kW = fwidth(kSt);
float kWm = max(kW.x, kW.y);
// what is big enough on the screen to show without glittering: the stitches from about 8 pixels a stitch, the twist
// and the fibres from about 15, the rows (as ridges along the ribs) from about 3 pixels a row. The rib, four stitches
// wide, shows from much further away
float kV = 1.0 - smoothstep(0.06, 0.13, kWm);
float kR = 1.0 - smoothstep(0.25, 0.45, kW.y);
float kPly = 1.0 - smoothstep(0.035, 0.07, kWm);
float kRow;
float kFib;
float kSh;
float kNo;
float kH = kKnit(kSt, kV, kR, kPly, kRow, kFib, kSh);
vec2 kG = vec2(kKnit(kSt + vec2(0.04, 0.0), kV, kR, kPly, kNo, kNo, kNo) - kH, kKnit(kSt + vec2(0.0, 0.04), kV, kR, kPly, kNo, kNo, kNo) - kH) / 0.04;
// (the rib runs along the scarf, so only its width across matters: it stays where the rows crowd together)
kG *= 1.0 - smoothstep(0.3, 0.9, kW.x);
float kP = kPucker(kSt);
kG += vec2(kPucker(kSt + vec2(0.1, 0.0)) - kP, kPucker(kSt + vec2(0.0, 0.1)) - kP) / 0.1 * 0.9;
// close up, a stitch is one colour, whole; from afar the stitches' colours run together
diffuseColor *= textureGrad(map, mix(kSt, vec2(floor(kSt.x), kRow) + 0.5, kV) / kSz, dFdx(vMapUv), dFdy(vMapUv));
// the purl troughs in shade, the gaps between the loops darker, the fibres each their own shade
diffuseColor.rgb *= mix(0.96, mix(0.8, 1.0, smoothstep(0.0, 0.3, kRib(kSt.x))), 1.0 - smoothstep(0.9, 2.2, kW.x));
// the rows as beads along the ribs, not lines across everything
diffuseColor.rgb *= 1.0 - (1.0 - kV) * kR * 0.12 * smoothstep(0.3, 0.9, kRib(kSt.x)) * (0.5 - 0.5 * cos(6.2832 * kSt.y));
diffuseColor.rgb *= mix(1.0, mix(0.8, 1.0, kSh), kV) * (1.0 + (kFib < 0.34 ? -0.11 : kFib > 0.67 ? 0.11 : 0.0) * (kV + kPly) * 0.5);
`;
const RELIEF = /* glsl */ `
{
  vec3 kq1 = dFdx(-vViewPosition);
  vec3 kq2 = dFdy(-vViewPosition);
  vec2 ks1 = dFdx(kSt);
  vec2 ks2 = dFdy(kSt);
  vec3 kr1 = cross(kq2, normal);
  vec3 kr2 = cross(normal, kq1);
  vec3 kT = kr1 * ks1.x + kr2 * ks2.x;
  vec3 kB = kr1 * ks1.y + kr2 * ks2.y;
  kT *= inversesqrt(max(dot(kT, kT), 1e-20));
  kB *= inversesqrt(max(dot(kB, kB), 1e-20));
  normal = normalize(normal - 0.45 * (kT * kG.x + kB * kG.y / 0.7));
}
`;
// wool is matte and fuzzy: the loose fibres catch the light at a slant, paler and greyer than the dyed yarn, and it
// hardly shines
const FUZZ = /* glsl */ `
#ifdef USE_SHEEN
material.sheenColor *= mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), 0.6) * 0.6 + 0.05;
#endif
`;
const wool = (knit) => {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 1, specularIntensity: 0.25, sheen: 0.6, sheenRoughness: 1, sheenColor: "#ffffff", vertexColors: true, map: knit.chart || null });
  m.onBeforeCompile = (s) => {
    let f = s.fragmentShader.replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>\n${FUZZ}`);
    if (knit.chart) {
      s.uniforms.uSeam = { value: knit.seam };
      f = f
        .replace("#include <common>", `#include <common>\n${KNIT}`)
        .replace("#include <map_fragment>", MAP)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${RELIEF}`);
    }
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => (knit.chart ? "knit" : "yarn");
  return m;
};

const build = () => {
  // where along the strip each step is: which piece, and how far into it
  const steps = [];
  PIECES.forEach((p, k) => {
    for (let q = 0; q < p.k; q++) steps.push({ p, t: q / p.k, k });
  });
  steps.push({ p: PIECES[PIECES.length - 1], t: 1, k: PIECES.length - 1 });
  const N = steps.length - 1;
  const S = N + 1;
  // the strip's middle line for every place across it, as it lies before it gives
  const base = [];
  const bends = [];
  for (let ia = 0; ia <= A; ia++) {
    const a = -1 + (2 * ia) / A;
    const E = turns(a);
    bends.push(E);
    const line = new Float32Array(S * 2);
    steps.forEach(({ p, t }, i) => {
      let z;
      let y;
      if (p.fold === undefined) {
        z = E[p.from] + (E[p.to] - E[p.from]) * t;
        y = Y[p.n];
      } else {
        const n = p.n;
        const Ry = (Y[n + 1] - Y[n]) / 2;
        const th = -Math.PI / 2 + Math.PI * t;
        const c = Math.cos(th);
        // and no fold is as full or sags as much at one side as at the other
        const give = 1 + 0.4 * Math.sin(2.1 * a + n * 1.7);
        z = E[p.fold] + p.dir * Ry * (1 + BULGE[n] * give) * c;
        y = (Y[n] + Y[n + 1]) / 2 + Ry * Math.sin(th) - SAG[n] * give * Ry * c * c;
      }
      line[i * 2] = z;
      line[i * 2 + 1] = y;
    });
    base.push(line);
  }
  // how far along the strip each step is, measured down its middle: the rows of stitches follow it
  const mid = base[A / 2];
  const along = new Float32Array(S);
  for (let i = 1; i < S; i++) along[i] = along[i - 1] + Math.hypot(mid[i * 2] - mid[i * 2 - 2], mid[i * 2 + 1] - mid[i * 2 - 1]);
  const L = along[N];
  const thick = steps.map(({ p, t }) => (p.fold === undefined ? TH[p.n] : TH[p.n] + (TH[p.n + 1] - TH[p.n]) * t));
  const roll = steps.map(({ p, t }) => (p.fold === undefined ? ROLL[p.n] : ROLL[p.n] + (ROLL[p.n + 1] - ROLL[p.n]) * t));
  // then it gives: the layers lie a little to one side or the other and at a slight angle each, their edges droop,
  // the wool is lumpy, the selvedges wave, and both ends curl up a little (a cast-on edge curls to the front)
  const line = []; // x, y, z, the z it had, and the normal of its side view (z, y)
  for (let ia = 0; ia <= A; ia++) {
    const a = -1 + (2 * ia) / A;
    const b = base[ia];
    const out = new Float32Array(S * 6);
    for (let i = 0; i < S; i++) {
      const s = along[i];
      const wave = a > 0 ? 0.022 * Math.sin(s * 4.3 + 0.5) + 0.011 * Math.sin(s * 11.7 + 2) : 0.02 * Math.sin(s * 3.9 + 2.4) + 0.012 * Math.sin(s * 10.1);
      let x = a * HALF + a * a * a * wave;
      let z = b[i * 2];
      let y = b[i * 2 + 1] + 0.015 * Math.max(0, 1 - s / 0.24) ** 2 + 0.015 * Math.max(0, 1 - (L - s) / 0.2) ** 2;
      const up = Math.max(0, y) / 1.1;
      const droop = Math.max(0, Math.abs(x) / 1.2 - 0.4) / 0.6;
      x += 0.065 * Math.sin(y * 7.9 + 0.6) * up;
      z += x * 0.05 * Math.sin(y * 10.3 + 1.3) + 0.02 * Math.sin(x * 2.3 + y * 6.1);
      y += -0.055 * up * droop * droop + up * (0.016 * Math.sin(1.9 * x + 2.6 * z + 0.4) + 0.01 * Math.sin(3.7 * x - 1.8 * z + 2.1));
      out.set([x, y, z, b[i * 2]], i * 6);
    }
    for (let i = 0; i < S; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(N, i + 1);
      const dz = out[i1 * 6 + 2] - out[i0 * 6 + 2];
      const dy = out[i1 * 6 + 1] - out[i0 * 6 + 1];
      const l = Math.hypot(dz, dy) || 1;
      out[i * 6 + 4] = dy / l;
      out[i * 6 + 5] = -dz / l;
    }
    line.push(out);
  }
  // the strip cut across: two faces with round edges. ring: [place across, round the edge, which face]
  const ring = [];
  for (let i = 0; i <= C; i++) ring.push([0, -Math.cos((i / C) * (Math.PI / 2)), Math.sin((i / C) * (Math.PI / 2))]);
  for (let i = 1; i < A; i++) ring.push([i, 0, 1]);
  for (let i = 0; i <= C * 2; i++) ring.push([A, Math.sin((i / (C * 2)) * Math.PI), Math.cos((i / (C * 2)) * Math.PI)]);
  for (let i = 1; i < A; i++) ring.push([A - i, 0, -1]);
  for (let i = 0; i <= C; i++) ring.push([0, -Math.sin((i / C) * (Math.PI / 2)), -Math.cos((i / C) * (Math.PI / 2))]);
  ring.forEach((r) => {
    if (Math.abs(r[1]) < 1e-9) r[1] = 0;
    if (Math.abs(r[2]) < 1e-9) r[2] = 0;
  });
  const M = ring.length;
  // the stitches run round the edges too: u follows the outline of the cut, in whole stitches
  const per = [0];
  const at = ([ia, round, side]) => [(-1 + (2 * ia) / A) * HALF + round * h * EDGE, side * h];
  for (let j = 1; j < M; j++) {
    const [x0, y0] = at(ring[j - 1]);
    const [x1, y1] = at(ring[j]);
    per.push(per[j - 1] + Math.hypot(x1 - x0, y1 - y0));
  }
  const P = per[M - 1];
  const COLS = Math.round(P / 0.048 / 4) * 4; // about 46 stitches across, in whole ribs of four
  const ROWS = Math.round(L / 0.034);
  const pos = new Float32Array(S * M * 3);
  const uv = new Float32Array(S * M * 2);
  // where layers touch, the wool is in shade: the edges between two layers, the undersides, the crease where a fold
  // sits on the layer below it
  const col = new Float32Array(S * M * 3);
  const idx = [];
  const crease = [2, 3, 4, 5]; // the turn sitting on each layer (by its place in turns)
  for (let i = 0; i < S; i++) {
    const { p, t } = steps[i];
    const s = along[i];
    const end = Math.min(1, Math.min(s, L - s) / 0.06);
    const te = Math.sqrt(1 - (1 - end) ** 2);
    const tension = (0.25 / COLS) * Math.sin(s * 3.7 + 1);
    for (let j = 0; j < M; j++) {
      const [ia, round, side] = ring[j];
      const a = -1 + (2 * ia) / A;
      const o = line[ia];
      const x0 = o[i * 6];
      const y0 = o[i * 6 + 1];
      const z0 = o[i * 6 + 2];
      const nz = o[i * 6 + 4];
      const ny = o[i * 6 + 5];
      // fuller in the middle, thinner at the selvedges
      const full = (1 + 0.12 * (1 - a * a)) * (1 - 0.3 * smooth(0.8, 1, Math.abs(a)));
      const give = 1 + 0.05 * Math.sin(s * 7.1 + a * 2.3) + 0.03 * Math.sin(s * 13.3 - a * 4.1);
      const curl = roll[i] * (round !== 0 ? 1 : smooth(0.75, 1, Math.abs(a)) ** 2);
      const off = side * h * thick[i] * te * full * give - curl * h * te;
      const v = (i * M + j) * 3;
      pos[v] = x0 + round * h * thick[i] * te * EDGE;
      pos[v + 1] = Math.max(0.004, y0 + ny * off);
      pos[v + 2] = z0 + nz * off;
      uv[(i * M + j) * 2] = per[j] / P + tension;
      uv[(i * M + j) * 2 + 1] = s / L + (0.4 / ROWS) * Math.sin(a * 2.6 + s * 1.3) + (0.25 / ROWS) * Math.sin(s * 2.1);
      // seen from the side, a dark crease between one layer and the next, so they can be counted: darkest where an
      // edge turns under, onto the layer below, lighter where it turns up (and not at all on top)
      const down = p.fold !== undefined ? 0.55 : (p.n % 2 === 0 ? side : -side) < 0 ? 0.72 : p.n === 4 ? 0.12 : 0.45;
      let ao = round !== 0 ? 1 - down * Math.abs(side) ** 4 : 1;
      if (round === 0) {
        if (p.fold === undefined) {
          const up = p.n % 2 === 0 ? side : -side;
          if (up < 0) ao = 0.7;
          else if (p.n < 4) {
            const E = bends[ia];
            const n1 = Math.min(p.n + 1, 3);
            const cz = E[crease[p.n]] + (p.n === 3 ? 0 : (p.n % 2 === 0 ? 1 : -1) * 0.35 * (Y[n1 + 1] - Y[n1]) * 0.5 * (1 + BULGE[n1]));
            ao = 1 - 0.38 * Math.exp(-(((o[i * 6 + 3] - cz) / 0.07) ** 2));
          }
        } else if (side * p.dir < 0) ao = 0.7;
        else ao = 1 - 0.3 * Math.max(0, Math.cos(Math.PI * t)) ** 2;
      }
      col[v] = ao;
      col[v + 1] = ao;
      col[v + 2] = ao;
      if (i < N && j < M - 1) {
        const c = i * M + j;
        idx.push(c, c + 1, c + M, c + 1, c + M + 1, c + M);
      }
    }
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  cloth.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  cloth.setAttribute("color", new THREE.BufferAttribute(col, 3));
  cloth.setIndex(idx);
  cloth.computeVertexNormals();
  // the outline closes where it starts: one normal for the two copies of that point
  const nrm = cloth.attributes.normal;
  for (let i = 0; i < S; i++) {
    const f = i * M;
    const l = f + M - 1;
    const v = new THREE.Vector3(nrm.getX(f) + nrm.getX(l), nrm.getY(f) + nrm.getY(l), nrm.getZ(f) + nrm.getZ(l)).normalize();
    nrm.setXYZ(f, v.x, v.y, v.z);
    nrm.setXYZ(l, v.x, v.y, v.z);
  }

  // the chart: one texel a stitch, in the colour of its yarn. The stripes keep their order, but each change of colour
  // falls on whole rows, a row sooner or later than a ruler would put it. The yarn is heathered: spun from three fibres,
  // one a little lighter and one a little darker, each a touch off in hue. Close up, the material shows them twist by
  // twist (kFib); here each stitch gets its own mix of them, so from afar the colour is mottled, not flat. And the dye
  // drifts slowly along the scarf
  const SRGB = THREE.SRGBColorSpace;
  const fibres = YARN.map((c) => {
    const hsl = new THREE.Color(c).getHSL({}, SRGB);
    const dl = 0.11 * Math.max(hsl.l, 0.35);
    return [
      [0, 0, 0],
      [0.012, -0.15, dl],
      [-0.014, -0.04, -dl],
    ].map(([dh, ds, d]) => new THREE.Color().setHSL(hsl.h + dh, Math.min(1, Math.max(0, hsl.s + ds)), hsl.l + d, SRGB));
  });
  // (mixed in sRGB, as stored: a stitch is close enough to its fibres for it not to matter, and it is quick)
  const sRGB = fibres.map((f) => f.map((c) => c.clone().convertLinearToSRGB().toArray().map((n) => n * 255)));
  const data = new Uint8Array(COLS * ROWS * 4);
  const bands = [];
  // (a quicker hash than rnd for the many stitches)
  const mix = (n) => {
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const colSin = Array.from({ length: COLS }, (_, c) => [Math.sin(c * 0.05), Math.cos(c * 0.05)]);
  for (let r = 0; r < ROWS; r++) {
    const q = (PHASE + ((r + 0.5) / ROWS) * L) / REPEAT;
    const NB = BAND.length;
    const slot = Math.floor(q * NB);
    const nudge = (rnd(slot * 3.7) - 0.5) * 0.5;
    const band = BAND[((Math.floor(q * NB + nudge) % NB) + NB) % NB];
    bands.push(band);
    const rs = Math.sin(r * 0.31);
    const rc = Math.cos(r * 0.31);
    for (let c = 0; c < COLS; c++) {
      const k = r * COLS + c;
      // where a new colour starts, the purl bumps of its first row still show the colour before it, here and there
      const blip = r > 0 && bands[r - 1] !== band && c % 4 >= 2 && mix(k * 2 + 9) < 0.5;
      const [f0, f1, f2] = sRGB[blip ? bands[r - 1] : band];
      const u = mix(k * 2) * 0.45;
      const w = mix(k * 2 + 1) * 0.45;
      const drift = 1 + 0.015 * (rs * colSin[c][1] + rc * colSin[c][0]);
      for (let q = 0; q < 3; q++) {
        const one = f0[q] + (f1[q] - f0[q]) * u;
        data[k * 4 + q] = Math.min(255, Math.round((one + (f2[q] - one) * w) * drift));
      }
      data[k * 4 + 3] = 255;
    }
  }
  const chart = new THREE.DataTexture(data, COLS, ROWS);
  chart.colorSpace = THREE.SRGBColorSpace;
  chart.wrapS = THREE.RepeatWrapping;
  chart.magFilter = THREE.LinearFilter;
  chart.minFilter = THREE.LinearMipmapLinearFilter;
  chart.generateMipmaps = true;
  chart.needsUpdate = true;

  // a point of the strip's middle line at step i, for a place a across it, between the computed places
  const mid3 = (i, a) => {
    const f = ((a + 1) / 2) * A;
    const i0 = Math.max(0, Math.min(A - 1, Math.floor(f)));
    const w = f - i0;
    const p = line[i0];
    const q = line[i0 + 1];
    return new THREE.Vector3(...[0, 1, 2].map((k) => p[i * 6 + k] * (1 - w) + q[i * 6 + k] * w));
  };

  // the fringe: tufts of the end's own yarn, knotted into the first end at even steps and bound with a turn of yarn,
  // falling over it to the table and lying there side by side, a little askew, as they fell. One has been pushed aside
  const endBand = bands[0];
  const parts = [];
  const paint = (g, c) => {
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) a.set([c.r, c.g, c.b], v * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    parts.push(g);
  };
  const TUFTS = 19;
  const UP = new THREE.Vector3(0, 1, 0);
  for (let g = 0; g < TUFTS; g++) {
    const r = (k) => rnd(g * 13 + k);
    const a = -0.93 + (1.86 * (g + 0.5 + (r(1) - 0.5) * 0.4)) / TUFTS;
    const root = mid3(0, a);
    const out = root.clone().sub(mid3(3, a)).normalize();
    const flat = new THREE.Vector3(out.x, 0, out.z).normalize();
    const yaw = (r(2) - 0.5) * 0.3 + a * 0.2 + (g === 13 ? 0.6 : 0);
    const len = 0.34 + r(6) * 0.14;
    const bend = (r(7) - 0.5) * 0.5;
    const twisted = r(8) < 0.3;
    const tones = fibres[endBand];
    const ground = 0.04;
    // the clump's middle line: out of the knit, down over the end, then along the table, bending as it lies
    const way = [root.clone().addScaledVector(out, -0.03), root.clone().addScaledVector(flat, 0.05).add(new THREE.Vector3(0, -0.012, 0))];
    let d = flat.clone().applyAxisAngle(UP, yaw * 0.5);
    let p = root.clone().addScaledVector(d, 0.14);
    p.y = ground + 0.025;
    way.push(p.clone());
    for (let k = 1; k <= 4; k++) {
      d = d.applyAxisAngle(UP, (yaw * 0.5) / 4 + bend / 4);
      p = p.clone().addScaledVector(d, len / 4);
      p.y = ground;
      way.push(p);
    }
    const spine = new THREE.CatmullRomCurve3(way);
    spine.arcLengthDivisions = 48;
    const spineAt = [];
    for (let q = 0; q <= 44; q++) {
      const t = q / 44;
      const tan = spine.getTangentAt(t);
      spineAt.push([spine.getPointAt(t), new THREE.Vector3(tan.z, 0, -tan.x).normalize()]);
    }
    const strands = 4 + Math.floor(r(10) * 3);
    for (let sI = 0; sI < strands; sI++) {
      const rad = 0.011 + r(20 + sI) * 0.003;
      const reach = 1 - r(30 + sI) * 0.16;
      const pts = [];
      for (let q = 0; q <= 11; q++) {
        const t = (q / 11) * reach;
        const [at, side] = spineAt[Math.round(t * 44)];
        const c = at.clone();
        // gathered at the binding, just out of the knit
        const tight = 0.3 + 0.7 * smooth(0.12, 0.35, t);
        const spread = smooth(0.72, 1, t);
        let ox;
        let oy = 0;
        if (twisted) {
          const ph = (sI / strands) * Math.PI * 2 + ((t * len) / 0.09) * Math.PI * 2;
          ox = Math.cos(ph) * 0.015 * tight + (sI - (strands - 1) / 2) * 0.012 * spread;
          oy = Math.sin(ph) * 0.015 * tight * (1 - spread);
        } else ox = (sI - (strands - 1) / 2) * 0.014 * tight * (1 + 0.6 * t * t) + (r(50 + sI) - 0.5) * 0.03 * spread;
        // yarn that has been knitted keeps its kinks
        ox += 0.008 * Math.sin(((t * len) / (0.07 + r(70 + sI) * 0.08)) * Math.PI * 2 + r(60 + sI) * 6.3) * (0.3 + t);
        const pt = c.addScaledVector(side, ox).add(new THREE.Vector3(0, oy, 0));
        pt.y = Math.max(pt.y, rad + 0.003);
        pts.push(pt);
      }
      const strand = new THREE.CatmullRomCurve3(pts);
      strand.arcLengthDivisions = 40;
      paint(new THREE.TubeGeometry(strand, 10, rad, 3, false), tones[Math.floor(r(40 + sI) * 3)]);
    }
    // the binding: a flat turn of yarn round the tuft's neck
    const [neck, across] = spineAt[7];
    const forth = spine.getTangentAt(7 / 44);
    const turn = new THREE.Matrix4().makeBasis(across, forth, across.clone().cross(forth)).setPosition(neck);
    paint(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 6, 1, true).scale(1.25, 1, 0.8).applyMatrix4(turn), tones[0]);
  }
  const fringe = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());

  // where the label is sewn on: the outside of the upper fold, a little off the knit, along the line the fold takes
  // under it (it is then turned a little more, by hand)
  const first = steps.findIndex((s) => s.k === LABEL_FOLD);
  const fi = first + LABEL_AT * PIECES[LABEL_FOLD].k;
  const i0 = Math.floor(fi);
  const w = fi - i0;
  const onFold = (x) => {
    const j = C + Math.round(((x / HALF + 1) / 2) * A);
    const get = (i) => {
      const v = i * M + j;
      return [new THREE.Vector3(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]), new THREE.Vector3(nrm.getX(v), nrm.getY(v), nrm.getZ(v))];
    };
    const [p0, n0] = get(i0);
    const [p1, n1] = get(i0 + 1);
    return { p: p0.lerp(p1, w).addScaledVector(n0.lerp(n1, w).normalize(), 0.022), j };
  };
  const centre = onFold(LABEL_X);
  const left = onFold(LABEL_X - LABEL_W / 2);
  const right = onFold(LABEL_X + LABEL_W / 2);
  const run = right.p.clone().sub(left.p);
  const seat = { p: centre.p, r: [0, -Math.atan2(run.z, run.x), Math.atan2(run.y, run.x) - 0.045] };
  const jA = centre.j;
  // the seam in stitches, for the gathers: its row, its first and last column and how it slants
  const sRow = (uv[(i0 * M + jA) * 2 + 1] * (1 - w) + uv[((i0 + 1) * M + jA) * 2 + 1] * w) * ROWS;
  const seam = new THREE.Vector4(sRow, (per[left.j] / P) * COLS, (per[right.j] / P) * COLS, -0.05);

  // the label is sewn on by hand at its two short ends, in dark thread: stitches over the edge, of a slightly
  // different length and not quite in line
  const sewn = mergeGeometries(
    [-1, 1].flatMap((e) =>
      [-0.1, -0.31, -0.52, -0.73].map((y, q) => {
        const k = q + (e > 0 ? 4 : 0);
        return new THREE.BoxGeometry(0.075 + rnd(k + 70) * 0.025, 0.02, 0.012)
          .rotateZ((rnd(k + 80) - 0.5) * 0.25)
          .translate(e * (0.735 + (rnd(k + 90) - 0.5) * 0.02), y + (rnd(k + 95) - 0.5) * 0.04, 0.03);
      })
    )
  );

  const knit = { chart, seam };
  return { cloth, fringe, sewn, seat, wool: wool(knit), yarn: wool({}), chart };
};

export const Knit = ({ live, hot }) => {
  const lab = useRef();
  const invalidate = useThree((s) => s.invalidate);
  const k = useMemo(build, []);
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
  useEffect(
    () => () => {
      [k.cloth, k.fringe, k.sewn, k.wool, k.yarn, k.chart, label].forEach((o) => o.dispose());
    },
    [k, label]
  );
  useFrame((_, dt) => {
    // pointed at, the label lifts off the folds along its sewn edge
    lab.current.rotation.x = ease(lab.current.rotation.x, hot && live ? LIFT : LEAN, dt, 6);
  });
  return (
    <>
      {/* the pointer finds the scarf by its box: its stitched triangles are only drawn */}
      <mesh geometry={k.cloth} material={k.wool} castShadow receiveShadow raycast={() => null} />
      <Hit s={[2.44, 0.84, 2.4]} p={[-0.01, 0.42, 0.08]} />
      <mesh geometry={k.fringe} material={k.yarn} castShadow raycast={() => null} />
      {/* sewn on a little crooked */}
      <group position={k.seat.p} rotation={k.seat.r}>
        <group ref={lab} scale={LABEL_SCALE} rotation-x={LEAN}>
          <mesh position={[0, -0.41, 0.012]} castShadow>
            <boxGeometry args={[1.5, 0.855, 0.02]} />
            <meshStandardMaterial color="#0b0b0c" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.41, 0.0235]}>
            <planeGeometry args={[1.5, 0.855]} />
            <meshStandardMaterial map={label} roughness={0.85} />
          </mesh>
          <mesh geometry={k.sewn}>
            <meshStandardMaterial color="#26262c" roughness={0.95} />
          </mesh>
        </group>
      </group>
    </>
  );
};

const TULIP =
  "M60 154C92 154 112 130 111 94C110 66 106 44 99 24C93 36 86 44 77 49C73 36 68 22 60 8C52 22 47 36 43 49C34 44 27 36 21 24C14 44 10 66 9 94C8 130 28 154 60 154ZM63 140C70 118 74 84 76 55C85 84 81 118 63 140ZM57 140C50 118 46 84 44 55C35 84 39 118 57 140Z";
