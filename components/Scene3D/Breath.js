import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { withBase } from "../../utils";
import { PHONE_BACK, PHONE_FACE, ease, phoneGeo, useTex } from "./Props";

// Unobravo: the redesign's breathing exercise, Respiro 4-7-8, as a thing on the table. The Medita mark (two petals
// and a dot) as thin matte plates: it fills for 4 seconds, holds for 7, empties for 8, and the dot above it lifts as
// it fills. It stands on the top edge of the phone, which lies on its back, the screen up and its foot towards you,
// on the same exercise and in step with it. The phone is the table's phone, the same size as rijkshunt's.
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
    // seen at a low angle: without the smaller copies its lines break up
    t.anisotropy = 8;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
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
// the mark's tones, as in the app: coral left, a paler sand right, the darker overlap where the left petal crosses
// the right one, and the dot in the app's brighter orange
const CORAL = "#f59a72";
const SAND = "#ebcdb6";
const LENS = "#d2683f";
const DOT = "#ec7243";

const MH = 1.2; // the petals' height: nearly as wide as the phone they stand on
// each petal is a thin plate cut to its own outline, the left one standing in front of the right with a gap
// between them, so both outlines show where they cross
const PLATE = 0.08;
const EDGE = 0.014;
const GAP = 0.07;
const Z = (PLATE + GAP) / 2;
// breathing in, the mark grows across and up from its base and the dot lifts by its own width: at full breath the
// mark is whole, with the dot where the app has it
const GROW = 0.045;
const LIFT = DOT_R * 2;
// at night (and in the dark theme) the plates take more of the sky's light, so away from the torch they stay coral
// and sand instead of going brown
const NIGHT_LIFT = 4;

// a flat plate of an outline, with a small edge, standing on a foot cut flat; uv is where each point falls in a
// picture of the mark, straight through, so the edges take the colour of the face next to them
const plate = (poly, F) => {
  const shape = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
  const core = PLATE - 2 * EDGE;
  const geo = new THREE.ExtrudeGeometry(shape, { depth: core, bevelEnabled: true, bevelThickness: EDGE, bevelSize: EDGE, bevelOffset: -EDGE, bevelSegments: 3, curveSegments: 1 }).translate(0, 0, -core / 2);
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - F[0]) / F[2], (p.getY(i) - F[1]) / F[3]);
  const sink = 0.05;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, p.getY(i) - sink));
  geo.computeVertexNormals();
  return geo;
};

const useMark = () =>
  useMemo(() => {
    const L = PETAL.map(([x, y]) => [x * MH, y * MH]);
    const R = L.map(([x, y]) => [-x, y]).reverse();
    // the picture for the front plate: coral, and the lens where it lies over the right petal
    const F = [-0.62 * MH, -0.06 * MH, 1.24 * MH, 1.14 * MH];
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.round((1024 * F[3]) / F[2]);
    const x = c.getContext("2d");
    const q = new Path2D();
    R.forEach(([px, py], i) => q[i ? "lineTo" : "moveTo"](((px - F[0]) / F[2]) * c.width, (1 - (py - F[1]) / F[3]) * c.height));
    q.closePath();
    x.fillStyle = CORAL;
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = LENS;
    x.fill(q);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    // the dot: a flat coin, as thick as the plates
    const r = DOT_R * MH;
    const disc = new THREE.Shape(Array.from({ length: 48 }, (_, i) => new THREE.Vector2(Math.cos((i / 48) * Math.PI * 2) * r, Math.sin((i / 48) * Math.PI * 2) * r)));
    const core = PLATE - 2 * EDGE;
    const coin = new THREE.ExtrudeGeometry(disc, { depth: core, bevelEnabled: true, bevelThickness: EDGE, bevelSize: EDGE, bevelOffset: -EDGE, bevelSegments: 3, curveSegments: 1 }).translate(0, 0, -core / 2);
    return { front: plate(L, F), back: plate(R, F), tex, coin };
  }, []);

// the screen is lit from inside and takes no shadow, so the mark brings its own: a soft one on the glass at its foot
const shadeTex = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  const r = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(40,18,8,0.62)");
  r.addColorStop(0.45, "rgba(40,18,8,0.32)");
  r.addColorStop(1, "rgba(40,18,8,0)");
  x.fillStyle = r;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

// matte. Under the night torch a light colour would burn to white: past full brightness it keeps its hue instead.
// lift scales the light it gets from the sky
const matte = (opts) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.86, ...opts });
  m.userData.lift = { value: 1 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.lift = m.userData.lift;
    sh.fragmentShader =
      "uniform float lift;\n" +
      sh.fragmentShader
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= lift;")
        .replace("#include <opaque_fragment>", "outgoingLight /= max(1.0, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)));\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "keep-hue-lift";
  return m;
};

// the phone lies a little turned; the mark stands on its glass, over the status bar, so the exercise stays in view
const YAW = 0.16;
const FAR = 1.2; // from the middle of the phone, which is the middle of the whole thing, back to the mark
const GLASS = PHONE_BACK + PHONE_FACE;

export const Respiro = ({ live, hot, api }) => {
  const [clip, ctl] = useBreathClip(live, hot, api);
  const { front, back, tex, coin } = useMark();
  // front plate, back plate, dot
  const mats = useMemo(() => [matte({ map: tex }), matte({ color: SAND }), matte({ color: DOT })], [tex]);
  const body = useRef();
  const dot = useRef();
  const t = useRef(START);
  const [phone, screen] = useMemo(phoneGeo, []);
  const shade = useMemo(shadeTex, []);
  useEffect(
    () => () => {
      [front, back, coin, tex, shade, phone, screen, ...mats].forEach((x) => x.dispose());
    },
    [front, back, coin, tex, shade, mats, phone, screen]
  );
  useFrame((_, dt) => {
    if (live) t.current = (t.current + dt) % CYCLE;
    const c = live ? t.current : START;
    const k = fill(c);
    const sx = 1 + GROW * (2 * k - 1);
    body.current.scale.set(sx, sx, 1);
    dot.current.position.y = (DOT_AT - LIFT * (1 - k)) * MH;
    const lift = 1 + NIGHT_LIFT * api.current.nightNow;
    mats.forEach((m) => (m.userData.lift.value = lift));
    // pointed at, the mark turns a little on the phone, and the two plates show
    body.current.rotation.y = ease(body.current.rotation.y, hot && live ? 0.45 : 0, live ? dt : 1, 4);
    if (ctl.current) ctl.current.steer(c);
  });
  return (
    <group>
      <group ref={body} position={[-FAR * Math.sin(YAW), GLASS, -FAR]}>
        <mesh geometry={front} material={mats[0]} position={[0, 0, Z]} castShadow receiveShadow />
        <mesh geometry={back} material={mats[1]} position={[0, 0, -Z]} castShadow receiveShadow />
        <mesh ref={dot} geometry={coin} material={mats[2]} position={[0, (DOT_AT - LIFT / 2) * MH, 0]} castShadow receiveShadow />
        <mesh position={[0, 0.006, 0.07]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <planeGeometry args={[0.95, 0.62]} />
          <meshBasicMaterial map={shade} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <group position={[0, PHONE_BACK, 0]} rotation={[-Math.PI / 2, 0, YAW]}>
        <mesh geometry={phone} castShadow receiveShadow>
          <meshStandardMaterial color="#2b292e" roughness={0.32} metalness={0.5} />
        </mesh>
        <mesh geometry={screen} position={[0, 0, PHONE_FACE]}>
          <meshBasicMaterial key={clip.uuid} map={clip} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};
