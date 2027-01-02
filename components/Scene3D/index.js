import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { withBase } from "../../utils";
import Car from "./Car";
import { useBake } from "./bake";
import { useHydra } from "./hydra";
import { DUSK as DUSK_HEX, amsterdam, isDark, roomAt, wallRGB } from "./time";
import { Dust, HaltePhone, Knit, MemePrint, Name, PHONE_S, Switch, Torch, UnobravoPhone, VOTES, VoertaalPhone, ease, useTex } from "./Props";

// The projects as 3D things on one lit surface. Drag to move them, click to open. Labels are real HTML links
// that follow the things, so the keyboard and screen readers have them too.
const O = "/images/objects/";
const Bronze = ({ live, hot }) => {
  const map = useTex(`${O}bronze.webp`);
  const relief = useLoader(THREE.TextureLoader, withBase(`${O}bronze-relief.png`));
  useEffect(() => () => relief.dispose(), [relief]);
  const g = useRef();
  const h = 2.35;
  const w = (h * 223) / 530;
  useFrame((_, dt) => {
    const t = hot && live ? 0.75 : -0.25;
    g.current.rotation.y = ease(g.current.rotation.y, t, dt, 4);
  });
  const face = <meshStandardMaterial map={map} alphaTest={0.5} displacementMap={relief} displacementScale={0.3} bumpMap={relief} bumpScale={3} roughness={0.75} side={THREE.DoubleSide} />;
  return (
    <>
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.25, 0.3, 0.8]} />
        <meshStandardMaterial color="#3a3b40" roughness={0.8} />
      </mesh>
      <group ref={g} position={[0, 0.3 + h / 2, 0]} rotation={[0, -0.25, 0]}>
        <mesh castShadow raycast={() => null}>
          <planeGeometry args={[w, h, 64, 128]} />
          {face}
        </mesh>
        {/* the slab behind the carved face */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0, -0.04 * i]}>
            <planeGeometry args={[w, h]} />
            <meshStandardMaterial map={map} alphaTest={0.5} color="#8d88b8" side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </>
  );
};

// the live set, on a screen that stands on a tripod
const Dark = () => <meshStandardMaterial color="#2b292e" roughness={0.45} metalness={0.3} />;
const Wall = ({ live, hot, api }) => {
  const g = useRef();
  useBake(g);
  const tex = useHydra(live, hot, api);
  const W = 3.2;
  const H = 2.4;
  const Y = 2.0;
  return (
    <group ref={g}>
      <mesh position={[0, Y, 0]} castShadow>
        <boxGeometry args={[W + 0.16, H + 0.16, 0.05]} />
        <Dark />
      </mesh>
      <mesh position={[0, Y, 0.03]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial key={tex ? 1 : 0} map={tex ? tex.pic : null} color={tex ? "#fff" : "#0e0e10"} toneMapped={false} />
      </mesh>
      {tex && (
        <mesh position={[0, Y, 0.036]} raycast={() => null}>
          <planeGeometry args={[W, H]} />
          <meshBasicMaterial map={tex.code} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <mesh position={[0, Y - H / 2 - 0.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, W + 0.3, 20]} />
        <Dark />
      </mesh>
      <mesh position={[0, 0.5, -0.08]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.8, 12]} />
        <Dark />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, 0, -0.08]} rotation={[0, Math.PI / 2 + (i * Math.PI * 2) / 3, 0]}>
          <mesh position={[0.36, 0.25, 0]} rotation={[0, 0, 0.98]} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.9, 10]} />
            <Dark />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// the phones a tenth over the size they are built at (PHONE_S), all three the same
const HANDS = PHONE_S * 1.1;
// One scale for the whole table, 1 unit = 10 cm, about true for what fits in two hands: the rover (23 cm here) and the
// folded scarf (16 x 20 cm). It bends two ways. What you read and press is bigger: the phones (15 cm, here about 25) by
// two thirds again, so their screens stay legible and they stay the largest handheld things for their size; the switch
// plate only a little, as it hangs over a letter of the name. What is bigger than that shrinks the more the bigger it
// is: the bronze plaque (45 cm) to about 0.4, the poster (an A2 print) to about 0.35, the projection screen (a real one
// is about 2 m wide, here 23 cm) to about 0.12. The screen is a big thing shown small, so it has the most room to grow
// and is the one grown most, with its code still readable. At true size each would hide the name and the things behind
// it, so these are not to be scaled back up to a common ratio. s brings each thing to that.
// The table mirrors around the page's centre line: the two standing phones side by side on it, Voertaal lying in front.
// Each side has one thing on the wall, one tall and one low, at the height and depth of its pair across the line: the
// plate and the poster high on the wall (y lifts each to the same height), the plate over the "c" of alice as the
// poster is over the "co" of picco, each with its name beside it, centred on its face and raised only off the letters;
// the screen and the bronze at the back; the rover and the scarf in front. The group keeps inside the name with even
// gaps: in the back row the screen and the bronze stand about twice as far from the phones as the phones from each
// other, in the front row the rover and the scarf about as far from Voertaal on either side. Depth is not squeezed, as
// the names stand between the rows. The screen, the strongest colour, stands on the left, across from the bronze and
// the poster; the phones stand a little right of the middle, so each quarter of the picture carries about as much as
// the one across from it. Within a pair the sizes lean towards each other (the bronze over its scale to answer the
// grown screen, the rover a little over and the scarf a little under), so the two of a pair stand about as high and as
// wide as each other. Angles, not places, keep it from looking like a shelf: the two phones lean the same way, as if
// one hand put them down, the rover's nose points at them, the bronze faces the room.
// The line shown with the name is the project's own (portfolio.json, "line"); live coding opens a page of its own, so it
// carries its line here
const EVERY = [
  { id: "14", p: [-3.55, -2.7], r: 0.2, s: 0.72, foot: [0.415, 0.28], wrap: true, B: Wall, name: "Live coding", to: "/live-coding", line: "Hydra performances, a workshop and an offline tool for writing visuals live" },
  { id: "22", p: [-2.9, -3.5], r: 0, s: 0.58, foot: [0.77, 0], y: 1.99, up: 3.15, low: 3.06, fixed: true, side: "right", br: "in Shared Spaces", B: Switch },
  { id: "11", p: [3.1, 1.15], r: -0.2, s: 0.66, foot: [-0.36, 1.3], B: Knit },
  { id: "23", p: [0.3, 1.75], r: 0.2, s: HANDS, foot: [-0.55, 1.28], B: VoertaalPhone },
  { id: "17", p: [-0.675, -2.1], r: 0.14, s: HANDS, foot: [0.35, 0.25], B: HaltePhone },
  { id: "20", p: [1.075, -2.1], r: 0.02, s: HANDS, foot: [0.2, 0.25], wrap: true, B: UnobravoPhone },
  { id: "0", p: [3.25, -2.45], r: 0, s: 0.86, foot: [0, 0.61], up: 0.07, B: Bronze },
  // the poster is taped over the end of the name, high on the wall; under it are the letters, so its name stands to its
  // left (side), level with its top and below the tape, clear of the letters and the dot of the i
  { id: "12", p: [4.62, -3.47], r: 0, s: 1.15, foot: [-1.29, 0.03], y: -0.56, up: 3.07, low: 3.06, stop: 1.63, fixed: true, side: "left", wrap: true, B: MemePrint },
  { id: "18", p: [-2.85, 1.8], r: -0.35, s: 0.68, foot: [0, 0.85], B: Car },
];

// ?only=18 draws one thing alone on nothing, to make the flat pictures for phones
const only = new URLSearchParams(window.location.search).get("only");
const THINGS = only ? EVERY.filter((t) => t.id === only) : EVERY;
// counts the things that have loaded what they need
const There = ({ api }) => {
  useEffect(() => {
    api.current.there += 1;
    // a thing that comes late drops in while the room is awake
    api.current.kick();
  }, [api]);
  return null;
};

// Before the first picture: wait for the things, let the graphics card prepare all their programs side by side, and hand
// it the textures one at a time. Done in the first frame instead, this froze the page for about a second in Firefox.
const Warm = ({ api, onReady }) => {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let gone = false;
    const nap = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      const t0 = performance.now();
      while (!gone && api.current.there < THINGS.length && performance.now() - t0 < 900) await nap(25); // what is later than that drops in on its own
      if (gone) return;
      // each program's first use reads all its settings back from the graphics card: one program per task
      const progs = new Set();
      const fresh = (mats) => {
        const out = [];
        mats.forEach((m) => {
          const p = gl.properties.get(m).currentProgram;
          if (p && !progs.has(p)) {
            progs.add(p);
            out.push(p);
          }
        });
        return out;
      };
      if (gl.extensions.has("KHR_parallel_shader_compile")) {
        // (three's own compileAsync fails when a material is replaced while it waits)
        const mats = [...gl.compile(scene, camera)];
        const busy = () => mats.some((m) => gl.properties.get(m).currentProgram?.isReady() === false);
        while (!gone && busy() && performance.now() - t0 < 2500) await nap(10);
        for (const p of fresh(mats)) {
          if (gone) return;
          p.getUniforms();
          await nap(0);
        }
      } else {
        // without side-by-side compiling (Firefox) the first look at any program waits for every one queued, so the
        // programs are made one thing at a time
        const list = [];
        scene.traverse((o) => o.material && list.push(o));
        for (const o of list) {
          if (gone) return;
          const ps = fresh([...gl.compile(o, camera, scene)]);
          ps.forEach((p) => p.getUniforms());
          if (ps.length) await nap(0);
        }
      }
      const maps = new Set();
      scene.traverse((o) => [].concat(o.material || []).forEach((m) => ["map", "bumpMap", "displacementMap"].forEach((k) => m[k]?.image && !m[k].isVideoTexture && maps.add(m[k]))));
      for (const t of maps) {
        if (gone) return;
        gl.initTexture(t);
        await nap(0);
      }
      onReady();
    })().catch(() => !gone && onReady());
    return () => {
      gone = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
};

const LIMIT = 1.15; // how far the scene turns each way: past this you would see plain backs
const clampYaw = (v) => Math.max(-LIMIT, Math.min(LIMIT, v));
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
// the box a thing fills, in its own space; measured once, when it has arrived
const rel = new THREE.Matrix4();
const part = new THREE.Box3();
const measure = (o, inner) => {
  o.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
  const out = new THREE.Box3();
  inner.traverse((m) => {
    if (!m.isMesh) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    out.union(part.copy(m.geometry.boundingBox).applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)));
  });
  return out.isEmpty() ? null : out;
};
const Thing = ({ t, live, hot, setHot, api }) => {
  const g = useRef();
  const pos = useRef([...t.p]);
  const lift = useRef(0);
  const tilt = useRef(null);
  const sq = useRef(0);
  const born = useRef(t.fixed ? 1 : -0.1 - THINGS.indexOf(t) * 0.07);
  const vel = useRef(0);
  const fell = useRef(0);
  const { camera, gl, size, invalidate } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  const box = useRef(null);

  useEffect(() => {
    api.current[t.id] = {
      nudge: (x, z) => {
        if (t.fixed) return;
        const c = (n, a, b) => Math.max(a, Math.min(b, n));
        pos.current = [c(pos.current[0] + x, -6, 6), c(pos.current[1] + z, -2.8, 3.3)];
        api.current.moved();
        invalidate();
      },
      reset: () => {
        pos.current = [...t.p];
        invalidate();
      },
      at: () => pos.current,
    };
  }, [api, invalidate, t]);

  useFrame((_, dt) => {
    const [x, z] = pos.current;
    const o = g.current;
    const k = live ? 14 : 1e4;
    const ox = o.position.x;
    if (live && born.current < 1) {
      // each thing drops onto the surface, one after another
      if (!fell.current) fell.current = performance.now();
      born.current = Math.min(1, -0.1 - THINGS.indexOf(t) * 0.07 + (performance.now() - fell.current) / 500);
      const b = Math.max(0, born.current);
      const hop = b < 0.55 ? 1 - (b / 0.55) ** 2 : Math.abs(Math.sin(((b - 0.55) / 0.45) * Math.PI)) * 0.06;
      o.position.set(x, hop * 5, z);
      o.visible = born.current > 0;
      if (b >= 0.55 && sq.current === 0) sq.current = 1;
    } else {
      o.visible = true;
      // y hangs a thing on the wall higher than it is built
      o.position.set(ease(ox, x, dt, k), ease(o.position.y, (t.y || 0) + lift.current + (hot && live && !t.fixed && !lift.current ? 0.07 : 0), dt, k), ease(o.position.z, z, dt, k));
    }
    vel.current = ease(vel.current, lift.current ? (o.position.x - ox) / Math.max(dt, 0.004) : 0, dt, 8);
    tilt.current.rotation.z = live ? Math.max(-0.35, Math.min(0.35, -vel.current * 0.035)) : 0;
    // a small squash on landing
    sq.current *= Math.exp(-dt * 6);
    const w2 = live ? Math.sin(sq.current * 9) * sq.current * 0.07 : 0;
    tilt.current.scale.set(1 + w2, 1 - w2, 1 + w2);
    const el = api.current.labels[t.id];
    if (el) {
      const w = api.current.yawNow;
      // where the name stands on the table: foot is [to the right, towards you], as seen from the camera
      const [fx, fz] = t.foot;
      v.set(o.position.x + fx * Math.cos(w) + fz * Math.sin(w), t.up || 0, o.position.z - fx * Math.sin(w) + fz * Math.cos(w)).project(camera);
      // an open label is 280 wide: kept whole on the screen, also under the things at the edges
      const half = hot ? 150 : 0;
      const lx = Math.max(half, Math.min(size.width - half, ((v.x + 1) / 2) * size.width));
      // the box the thing fills, so another label pushed out of its place does not land on it (Labels projects it)
      if (!box.current && born.current >= 1) box.current = measure(o, tilt.current);
      // where the label wants to be; Labels below places them all together, so they do not cover each other
      const at = { x: lx, y: ((1 - v.y) / 2) * size.height, d: v.z, hot, o, box: box.current };
      // a name on the wall beside its thing: low is the height of the letters' tops it must stay above, stop is where
      // along the wall (the dot of an i) it must not reach
      if (t.low != null) {
        at.low = ((1 - v.set(o.position.x + fx, t.low, o.position.z + fz).project(camera).y) / 2) * size.height;
        if (t.stop != null) at.stop = ((v.set(t.stop, t.low, o.position.z + fz).project(camera).x + 1) / 2) * size.width;
      }
      api.current.lpos[t.id] = at;
    }
  });

  const down = (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    api.current.grab = true;
    const start = [e.clientX, e.clientY];
    const ray = new THREE.Raycaster();
    const hit = new THREE.Vector3();
    const on = (ev) => {
      const b = gl.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((ev.clientX - b.left) / b.width) * 2 - 1, 1 - ((ev.clientY - b.top) / b.height) * 2), camera);
      return ray.ray.intersectPlane(floor, hit);
    };
    const first = on(e.nativeEvent || e);
    const grab = first ? [pos.current[0] - hit.x, pos.current[1] - hit.z] : [0, 0];
    let far = false;
    const move = (ev) => {
      if (!far && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) < 6) return;
      far = true;
      if (t.fixed) return;
      api.current.dragging = true;
      lift.current = 0.28;
      if (on(ev)) {
        const c = (n, a, b) => Math.max(a, Math.min(b, n));
        pos.current = [c(hit.x + grab[0], -6, 6), c(hit.z + grab[1], -2.8, 3.3)];
        api.current.moved();
        invalidate();
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (far && !t.fixed) {
        api.current.dust = [...pos.current];
        sq.current = 1;
      }
      lift.current = 0;
      api.current.grab = false;
      api.current.dragging = false;
      invalidate();
      if (!far) api.current.press(t.id);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const B = t.B;
  return (
    <group
      ref={g}
      position={[t.p[0], 0, t.p[1]]}
      rotation={[0, t.r, 0]}
      onPointerDown={down}
      onPointerOver={(e) => {
        e.stopPropagation();
        // what is under the pointer in the scene, for a label the pointer leaves (see the labels below)
        api.current.over = t.id;
        if (!api.current.dragging) setHot(t.id);
      }}
      onPointerOut={() => {
        if (api.current.over === t.id) api.current.over = null;
        // the name stays open a moment after the pointer leaves the thing, so it can cross the floor to the name and
        // click it; it closes only if by then the pointer is on neither (another thing takes over at once, as before)
        setTimeout(() => {
          if (api.current.onLabel !== t.id && api.current.over !== t.id) setHot((h) => (h === t.id ? null : h));
        }, 200);
      }}
    >
      <group ref={tilt}>
        <group scale={t.s}>
        <Suspense fallback={null}>
          <B live={live} hot={hot} api={api} />
          <There api={api} />
        </Suspense>
        </group>
      </group>
    </group>
  );
};

// the camera circles the scene (drag the floor), leans with the pointer, rises as the page scrolls,
// and flies to a thing when it is opened
// The labels, placed together after every thing has moved: the nearest first, each where it wants to be. A label
// further back that would cover a nearer one tries its own place on two lines (where its thing allows that), then slides
// down (or a little up) just enough to clear it, but not onto a nearer thing; only if there is no room at all does it
// wait behind, faded, until it is pointed at or focused. The open label is always on top.
const corner = new THREE.Vector3();
const Labels = ({ api, live }) => {
  const { invalidate, size, camera } = useThree();
  const sizes = useRef({});
  // the sizes on two lines, of the labels that may wrap
  const twos = useRef({});
  // and open: kept apart, or a label that wraps would come back from being open with its open size as its closed one
  const opens = useRef({});
  const off = useRef({});
  useEffect(() => {
    const keep = (el) => {
      (el.querySelector("a.is-on") ? opens : el.classList.contains("is-wrap") ? twos : sizes).current[el.dataset.id] = [el.offsetWidth, el.offsetHeight];
    };
    const ro = new ResizeObserver((all) => {
      all.forEach((e) => keep(e.target));
      invalidate();
    });
    // a label that may wrap is measured both ways: set on its other number of lines and back
    const both = () =>
      Object.values(api.current.labels).forEach((el) => {
        if (!el || !el.dataset.wrap) return;
        el.classList.toggle("is-wrap");
        keep(el);
        el.classList.toggle("is-wrap");
        keep(el);
      });
    Object.entries(api.current.labels).forEach(([id, el]) => {
      if (!el) return;
      el.dataset.id = id;
      keep(el);
      ro.observe(el);
    });
    both();
    let on = true;
    document.fonts.ready.then(() => {
      if (!on) return;
      both();
      invalidate();
    });
    return () => {
      on = false;
      ro.disconnect();
    };
  }, [api, invalidate]);
  useFrame((_, dt) => {
    const pos = api.current.lpos;
    // the open label first, then nearest first; a label that can take two lines gives way to the ones that cannot
    const wraps = (id) => (api.current.labels[id] && api.current.labels[id].dataset.wrap ? 1 : 0);
    const ids = Object.keys(pos).sort((a, b) => (pos[b].hot ? 1 : 0) - (pos[a].hot ? 1 : 0) || wraps(a) - wraps(b) || pos[a].d - pos[b].d);
    const taken = [];
    const GAP = 6;
    // a closed label keeps the page's side margin, as the logo and the clock do (--pad: clamp(16px, 2.2vw, 32px))
    const EDGE = Math.min(32, Math.max(16, size.width * 0.022));
    const free = (x, y, w, h) => taken.every((r) => Math.abs(x - r.x) >= (w + r.w) / 2 + GAP || y + h + GAP <= r.y || y >= r.y + r.h + GAP);
    // where a thing is on the screen, worked out only when a label needs it, once a frame
    const fills = (q) => {
      if (q.fills || !q.box) return q.fills;
      const b = q.box;
      q.o.updateMatrix();
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let i = 0; i < 8; i++) {
        corner.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(q.o.matrix).project(camera);
        const sx = ((corner.x + 1) / 2) * size.width;
        const sy = ((1 - corner.y) / 2) * size.height;
        x0 = Math.min(x0, sx);
        x1 = Math.max(x1, sx);
        y0 = Math.min(y0, sy);
        y1 = Math.max(y1, sy);
      }
      return (q.fills = { x0, x1, y0, y1 });
    };
    // the things nearer than a label's own
    const before = (id) => ids.filter((k) => k !== id && pos[k].box && pos[k].d < pos[id].d).map((k) => fills(pos[k]));
    const clear = (id, x, y, w, h) => before(id).every((f) => x + w / 2 + GAP <= f.x0 || x - w / 2 - GAP >= f.x1 || y + h + GAP <= f.y0 || y >= f.y1 + GAP);
    // how much a label there would hide, or be hidden by: a label in front counts twice, as text is lost under its plate
    const area = (x, y, w, h, x0, x1, y0, y1) => Math.max(0, Math.min(x + w / 2, x1) - Math.max(x - w / 2, x0)) * Math.max(0, Math.min(y + h, y1) - Math.max(y, y0));
    const cover = (id, x, y, w, h) =>
      taken.reduce((a, r) => a + 2 * area(x, y, w, h, r.x - r.w / 2, r.x + r.w / 2, r.y, r.y + r.h), 0) +
      before(id).reduce((a, f) => a + area(x, y, w, h, f.x0, f.x1, f.y0, f.y1), 0);
    let moving = false;
    // the controls along the bottom of the scene keep their strip
    const floor = size.height - 64;
    ids.forEach((id, rank) => {
      const el = api.current.labels[id];
      if (!el) return;
      const p = pos[id];
      const o = off.current[id] || (off.current[id] = { to: 0, now: 0, two: false });
      const shape = (two) => {
        const [w, h] = (p.hot && opens.current[id]) || (two ? twos : sizes).current[id] || [el.offsetWidth, el.offsetHeight];
        // a label at the side of its thing ends where the thing starts (left), or starts where it ends (right)
        const at = el.dataset.side === "left" ? p.x - w / 2 : el.dataset.side === "right" ? p.x + w / 2 : p.x;
        // kept whole on the screen (the open one is kept so where its thing is)
        const x = p.hot && !el.dataset.side ? at : Math.max(w / 2 + EDGE, Math.min(size.width - w / 2 - EDGE, at));
        // a name on the wall is centred on its thing's face (up is the face's middle), raised only as far as it must be
        // to stay off the letters of the name below it, and never under the header's text
        if (p.low != null) return { two, w, h, x, lift: Math.max(53 - p.y, Math.min(-h / 2, p.low - 2 - p.y - h)) };
        return { two, w, h, x, lift: Math.min(0, floor - (p.y + h)) };
      };
      const one = shape(false);
      let s = one;
      let under = false;
      if (!p.hot) {
        const step = one.h + GAP;
        const two = el.dataset.wrap && twos.current[id] ? shape(true) : null;
        // its own place under the thing first, on one line, then on two (and on two it may slide a little sideways); then
        // down, away from the name above the table; up only a little. The place it already has comes before the steps, so
        // a label does not flicker between two equally good places. Anywhere but its own place (on one line or on two, as
        // a box round a lying thing is far bigger than the thing), it must also keep off the nearer things.
        const ok = ([q, dy]) =>
          p.y + dy + q.h <= floor &&
          free(q.x, p.y + dy, q.w, q.h) &&
          (p.stop == null || q.x - q.w / 2 >= p.stop + 16) &&
          ((q === one && dy === one.lift) || (q === two && dy === two.lift) || clear(id, q.x, p.y + dy, q.w, q.h));
        const home = [one, one.lift];
        const fit = ok(home)
          ? home
          : [
              ...(two ? [[two, two.lift]] : []),
              ...(two ? [-4, 4, -8, 8, -12, 12, -16, 16, -24, 24, -32, 32].map((d) => [{ ...two, x: Math.max(two.w / 2 + EDGE, Math.min(size.width - two.w / 2 - EDGE, two.x + d)) }, two.lift]) : []),
              [o.two && two ? two : one, o.to],
              [one, one.lift + step],
              [one, one.lift + 2 * step],
              [one, one.lift - step / 2],
            ].find(ok);
        under = !fit;
        if (fit) [s, o.to] = fit;
        else {
          // waiting behind, in its own place, on the number of lines that hides least
          s = two && cover(id, two.x, p.y + two.lift, two.w, two.h) < cover(id, one.x, p.y + one.lift, one.w, one.h) ? two : one;
          o.to = s.lift;
        }
        if (!under) taken.push({ x: s.x, y: p.y + o.to, w: s.w, h: s.h });
      } else o.to = one.lift;
      // where the closed label sits
      if (!p.hot) [o.rest, o.h, o.h1] = [o.to, s.h, one.h];
      o.two = s.two;
      o.now = live ? ease(o.now, o.to, dt, 10) : o.to;
      if (Math.abs(o.now - o.to) > 0.5) moving = true;
      else o.now = o.to;
      // a label opened under the pointer moves to its open place (up off the bottom strip, or back to its own place), so
      // its name reaches back over where the closed label was: the label does not slide out from under the pointer and close
      const mine = p.hot && api.current.onLabel === id && o.rest !== undefined;
      const reach = mine ? `${Math.max(0, o.rest + o.h - o.h1 - o.now).toFixed(0)}px ${Math.max(0, o.now - 3 - o.rest).toFixed(0)}px` : "0px 0px";
      if (el.dataset.reach !== reach) {
        el.dataset.reach = reach;
        const [down, up] = reach.split(" ");
        el.style.setProperty("--reach", down);
        el.style.setProperty("--reach-up", up);
      }
      const at = `translate(${s.x.toFixed(1)}px, ${(p.y + o.now).toFixed(1)}px) translate(-50%, 0)`;
      if (el.dataset.at !== at) {
        el.dataset.at = at;
        el.style.transform = at;
      }
      const z = String(p.hot ? 200 : 100 - rank);
      if (el.style.zIndex !== z) el.style.zIndex = z;
      if (el.classList.contains("is-under") !== under) el.classList.toggle("is-under", under);
      if (el.classList.contains("is-wrap") !== s.two) el.classList.toggle("is-wrap", s.two);
    });
    if (moving) invalidate();
  });
  return null;
};

const Rig = ({ live, api, going }) => {
  const look = useRef(new THREE.Vector3(0, 1.35, 0));
  const to = useMemo(() => new THREE.Vector3(), []);
  const at = useMemo(() => new THREE.Vector3(), []);
  const st = useRef({ yaw: 0, pitch: 0, sc: 0, lean: 0, rise: 0 });
  useFrame(({ camera, pointer, size }, dt) => {
    const a = api.current;
    const q = st.current;
    const far = Math.max(1, 1.62 / (size.width / size.height));
    if (going) {
      const [x, z] = a[going].at();
      const k = 1 - Math.exp(-dt * 4.5);
      to.set(x * 0.85 + Math.sin(q.yaw) * 3.4, 1.9, z + Math.cos(q.yaw) * 3.4);
      at.set(x, 1.1, z);
      camera.position.lerp(to, k);
      look.current.lerp(at, k);
    } else {
      const k = live ? 1 - Math.exp(-dt * 8) : 1;
      const calm = a.orbit ? 0 : 1;
      q.yaw += (a.yaw - q.yaw) * k;
      q.pitch += (a.pitch - q.pitch) * k;
      q.sc += ((live ? a.scroll : 0) - q.sc) * k;
      q.lean += ((live ? pointer.x * 0.1 * calm : 0) - q.lean) * k * 0.4;
      q.rise += ((live ? pointer.y * 0.5 * calm : 0) - q.rise) * k * 0.4;
      const w = q.yaw + q.lean + q.sc * 0.55;
      const R = (11.9 + q.sc * 2) * far;
      camera.position.set(Math.sin(w) * R, (5.0 + q.rise + q.pitch + q.sc * 6) * far, Math.cos(w) * R);
      look.current.set(0, 1.42 - q.sc * 0.4, 0);
      a.yawNow = w;
    }
    camera.lookAt(look.current);
    camera.updateMatrixWorld();
  }, -1);
  return null;
};

// How often the scene is drawn: about 60 times a second while something happens, about 30 while a thing is pointed at
// (the screen, the phones, the switches move then) and for one round of the phones' clips after the last thing that
// happened, then not at all, and never off screen: the last picture stays.
const ROUND = 24500; // the longest clip
// Shadows are redrawn only while something moves. If the computer cannot keep up, the picture gets coarser.
const Pace = ({ api, live, seen, held, setDpr }) => {
  const { invalidate, gl } = useThree();
  const until = useRef(0);
  const slow = useRef([0, 0, 0]);
  const hold = useRef(held);
  hold.current = held;
  useEffect(() => {
    let raf = 0;
    let timer = 0;
    let last = 0;
    const a = api.current;
    // the screen and the phone play only while the room is busy or they are pointed at
    const busy = (on, round = on) => {
      if (a.busy === on && a.round === round) return;
      a.busy = on;
      a.round = round;
      a.onBusy.forEach((f) => f());
    };
    const wake = () => {
      until.current = Math.max(until.current, performance.now() + 1400);
      if (live && seen) {
        if (timer) clearTimeout(timer);
        timer = 0;
        if (!raf) raf = requestAnimationFrame(tick);
      } else if (!live) {
        gl.shadowMap.needsUpdate = true;
        invalidate();
      }
    };
    a.kick = wake;
    until.current = performance.now() + 4000; // the opening
    const ev = ["pointermove", "pointerdown", "scroll", "keydown", "input"];
    ev.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    const tick = (now) => {
      raf = 0;
      const on = now < until.current || a.grab || a.orbit || Math.abs(a.night - a.nightNow) > 0.004;
      const round = now < until.current + ROUND;
      busy(on, round);
      const gap = now - last;
      if (on) raf = requestAnimationFrame(tick);
      // pointed at: a slow timer, so the browser is not woken for every screen refresh
      else if (hold.current || round)
        timer = setTimeout(() => {
          timer = 0;
          raf = requestAnimationFrame(tick);
        }, 26);
      // at rest: nothing until something happens
      else {
        last = 0;
        return;
      }
      if (gap < (on ? 13 : 30)) return;
      if (on && last) {
        const q = slow.current;
        q[0] = q[0] * 0.95 + Math.min(gap, 200) * 0.05;
        q[1] += 1;
        if (q[1] > 60 && q[0] > 30 && q[2] < 1) {
          q[2] += 1;
          q[0] = 16;
          q[1] = 0;
          setDpr(1);
        }
      }
      last = now;
      gl.shadowMap.needsUpdate = on;
      invalidate();
    };
    if (live && seen) raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      ev.forEach((e) => window.removeEventListener(e, wake));
      a.kick = () => {};
      busy(false);
    };
  }, [live, seen, invalidate, gl, api, setDpr]);
  // pointing at a thing wakes the room up even when the pointer comes from a label
  useEffect(() => {
    if (held) api.current.kick();
  }, [held, api]);
  return null;
};

// The whole page is the room: the canvas is transparent and the page behind it takes the wall colour of the hour,
// so the hero and every section below match at any light. Text turns light where that reads better.
const paint = (el, n) => {
  if (!el) return;
  const rgb = wallRGB(n).join(" ");
  const page = el.closest(".ob-page");
  if (el.dataset.wall === rgb) return;
  el.dataset.wall = rgb;
  el.style.setProperty("--sc-bg", rgb);
  if (page) page.style.setProperty("--bone", rgb);
  // the area past the page edge (the bounce when scrolling) and the phone's browser bar take the same light;
  // the homepage puts them back when it closes
  document.documentElement.style.backgroundColor = `rgb(${rgb})`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#" + rgb.split(" ").map((v) => (+v).toString(16).padStart(2, "0")).join(""));
  const dark = String(isDark(n));
  el.dataset.dark = dark;
  if (page) page.dataset.dark = dark;
};

// day to night: the sky, the sun and the lamp move together; opening the thesis window lets more sun in.
// The dusk is in the light: the sky light turns lilac towards the evening.
const DUSK = new THREE.Color(DUSK_HEX);
const WHITE = new THREE.Color("#ffffff");
const Light = ({ api, live, stage }) => {
  const sun = useRef();
  const sky = useRef();
  const { scene } = useThree();
  useFrame((_, dt) => {
    const a = api.current;
    a.nightNow = ease(a.nightNow, a.night, live ? dt : 1, 4);
    const n = a.nightNow;
    if (scene.background) scene.background = null;
    sky.current.color.copy(WHITE).lerp(DUSK, Math.sin(Math.PI * Math.min(1, n)) * 0.8);
    const day = 1 - n;
    // the sun goes down to the left as the day ends
    sun.current.position.set(-5 - n * 5, 9 - n * 7.2, 6 - n * 3);
    sun.current.intensity = 0.12 + day * 2.1;
    sun.current.color.setRGB(1 - Math.min(1, n * 1.6) * 0.45, 1 - Math.min(1, n * 1.6) * 0.42, 1);
    sky.current.intensity = 0.42 + day * 1.7;
    paint(stage.current, n);
  });
  return (
    <>
      <hemisphereLight ref={sky} args={["#ffffff", "#b4b6c2", 2]} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-far={40}
      />
    </>
  );
};

// a name that may wrap breaks before its last word, so it goes on two lines as "The Meme / Ontology"; a name at the side
// of its thing always does, so it stays narrow
// An open label holds the pointer only on its name: the line under it lets the pointer through to the scene, so it never
// stands between the pointer and the thing behind it, and moving off the name hands the pointer to that thing. The name
// reaches over the open label's padding (6px 12px 8px in objects.css), so a pointer at the edge of the closed label is
// still on the name once it opens, and the label does not flicker; it also reaches over where the closed label was, if the
// open one moved (--reach and --reach-up, set by the labels below). None of these boxes animate: under reduced motion the
// page gives every property a 0.01ms transition, which holds the old box for a frame, and a pointer at the edge would
// land on the old one and close the label
const HEAD = { display: "block", transition: "none" };
const HEAD_ON = {
  display: "block",
  pointerEvents: "auto",
  margin: "calc(-6px - var(--reach-up, 0px)) -12px calc(-4px - var(--reach, 0px))",
  padding: "calc(6px + var(--reach-up, 0px)) 12px calc(4px + var(--reach, 0px))",
  transition: "none",
};
const THROUGH = { pointerEvents: "none", transition: "none" };
const SHUT = { transition: "none" };

const Title = ({ t, name }) => {
  // br: the words the second line starts with, so a long name breaks between phrases; otherwise before the last word
  const cut = t.br ? name.indexOf(t.br) - 1 : name.lastIndexOf(" ");
  if (!(t.wrap || t.br) || cut < 0) return name;
  return (
    <>
      {name.slice(0, cut)} <span className="sc-w">{name.slice(cut + 1)}</span>
    </>
  );
};

const Scene3D = ({ projects, live, short, dark, onFail }) => {
  const router = useRouter();
  const [hot, setHot] = useState(null);
  const [going, setGoing] = useState(null);
  const [moved, setMoved] = useState(false);
  const api = useRef({ labels: {}, lpos: {}, dragging: false, yaw: 0, pitch: 0, scroll: 0, yawNow: 0, night: 0, nightNow: 0, there: 0, votes: [], busy: false, onBusy: new Set(), kick: () => {} });
  if (!api.current.opened) api.current.opened = new Promise((r) => (api.current.open3D = r));
  // false until everything is prepared; the name stands there meanwhile, in the colours of the hour
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const [room] = useState(() => roomAt(dark ? 1 : amsterdam().night));
  const [night, setNightState] = useState(0);
  const [clock, setClock] = useState(null);
  const stage = useRef(null);
  const [seen, setSeen] = useState(true);
  const [turning, setTurning] = useState(false);
  const [dpr, setDpr] = useState([1, 1.5]);
  const url = (id) => EVERY.find((t) => t.id === id).to || `/projects/${id}`;
  api.current.moved = () => setMoved(true);
  api.current.open = (id) => {
    if (going) return;
    if (!live) {
      router.push(url(id));
      return;
    }
    setGoing(id);
    setTimeout(() => router.push(url(id)), 650);
  };
  const poke = useRef(() => {});
  const setNight = (v) => {
    api.current.night = v;
    setNightState(v);
    poke.current();
  };
  // the light starts as it is in Amsterdam now (or dark, if the page's dark theme is on)
  useEffect(() => {
    const now = amsterdam();
    setClock(now.text);
    const n = dark ? 1 : now.night;
    api.current.nightNow = n;
    paint(stage.current, n);
    setNight(n);
    const t = setInterval(() => setClock(amsterdam().text), 20000);
    return () => clearInterval(t);
  }, [dark]);
  // render only while the scene is on screen; the page's scroll moves the camera
  useEffect(() => {
    const el = stage.current;
    const page = el.closest(".ob-page");
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(el);
    const read = () => {
      api.current.scroll = Math.max(0, Math.min(1, window.scrollY / el.clientHeight));
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => {
      io.disconnect();
      // the room leaves with its wall colour and its text colour, or the list keeps one without the other
      if (page) {
        delete page.dataset.dark;
        page.style.removeProperty("--bone");
      }
      // forget the painted colour, so a remount (React's double start in development) paints the wall again
      delete el.dataset.wall;
      window.removeEventListener("scroll", read);
    };
  }, []);
  const turn = (d) => {
    api.current.yaw = clampYaw(api.current.yaw + d);
    setMoved(true);
    poke.current();
  };
  // dragging the empty surface turns the scene, all the way round
  const orbit = (e) => {
    if (e.button !== 0 || e.target.tagName !== "CANVAS" || api.current.grab) return;
    const s = [e.clientX, e.clientY, api.current.yaw, api.current.pitch];
    api.current.orbit = true;
    setTurning(true);
    const move = (ev) => {
      api.current.yaw = clampYaw(s[2] - (ev.clientX - s[0]) * 0.006);
      api.current.pitch = Math.max(-3, Math.min(6, s[3] + (ev.clientY - s[1]) * 0.02));
      if (Math.abs(ev.clientX - s[0]) > 8) setMoved(true);
      poke.current();
    };
    const up = () => {
      api.current.orbit = false;
      setTurning(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  // the switches switch, one after another, and the light goes with them in steps; everything else opens. Their name opens
  // the project.
  const unvote = () => {
    api.current.votes.forEach(clearTimeout);
    api.current.votes = [];
  };
  useEffect(() => unvote, []);
  const vote = () => {
    unvote();
    const from = api.current.night;
    const to = from > 0.5 ? 0 : 1;
    if (!live) setNight(to);
    else api.current.votes = VOTES.map((_, i) => setTimeout(() => setNight(from + ((to - from) * (i + 1)) / VOTES.length), i * 170));
  };
  api.current.press = (id) => (id === "22" ? vote() : api.current.open(id));
  const key = (e, id) => {
    const s = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, -0.3], ArrowDown: [0, 0.3] }[e.key];
    if (!s) return;
    e.preventDefault();
    api.current[id].nudge(...s);
  };

  return (
    <div ref={stage} onPointerDown={orbit} className={`sc-stage ${turning ? "is-turning" : ""} ${hot ? "is-hot" : ""} ${going ? "is-going" : ""}`}>
      <Canvas
        aria-hidden="true"
        shadows
        flat
        dpr={dpr}
        frameloop={!seen || !ready ? "never" : "demand"}
        camera={{ fov: 31, position: [0, 4.7, 13], near: 0.1, far: 60 }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl, clock }) => {
          poke.current = () => api.current.kick();
          // nothing is drawn at rest: the first frame after a pause counts as one frame, so nothing jumps to catch up
          clock.getDelta = function getDelta() {
            if (!this.running) return THREE.Clock.prototype.getDelta.call(this);
            const now = performance.now();
            let d = (now - this.oldTime) / 1000;
            this.oldTime = now;
            if (d > 0.25) d = 1 / 60;
            this.elapsedTime += d;
            return d;
          };
          // asking for errors makes the page wait for every program
          gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
          gl.shadowMap.autoUpdate = false;
          gl.shadowMap.needsUpdate = true;
          gl.domElement.addEventListener("webglcontextlost", onFail);
        }}
      >
        <Light api={api} live={live} stage={stage} />
        <mesh visible={!only} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 40]} />
          <shadowMaterial opacity={0.26} />
        </mesh>
        {!only && <Name api={api} live={live} />}
        {/* the back wall, with its skirting board */}
        <mesh visible={!only} position={[0, 6, -3.52]} receiveShadow raycast={() => null}>
          <planeGeometry args={[70, 12]} />
          <shadowMaterial opacity={0.22} />
        </mesh>
        <Pace api={api} live={live} seen={seen && ready} held={hot != null} setDpr={setDpr} />
        <Warm
          api={api}
          onReady={() => {
            setReady(true);
            // the name goes only when the scene has really been drawn behind it
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => setShown(true))));
            api.current.open3D();
          }}
        />
        <Torch api={api} live={live} />
        <Dust api={api} live={live} />
        {THINGS.map((t) => (
          <Thing key={t.id} t={t} live={live} hot={hot === t.id} setHot={setHot} api={api} />
        ))}
        <Labels api={api} live={live} />
        <Rig live={live} api={api} going={going} />
      </Canvas>
      {!shown && (
        <div className="sc-hold sc-wait" style={room} aria-hidden="true">
          <p>alice picco</p>
        </div>
      )}
      <ul className="sc-labels">
        {THINGS.map((t) => (
          <li
            key={t.id}
            data-wrap={t.wrap ? "1" : undefined}
            data-side={t.side}
            ref={(el) => {
              api.current.labels[t.id] = el;
            }}
          >
            <a
              href={withBase(`${url(t.id)}/`)}
              className={hot === t.id ? "is-on" : ""}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                api.current.open(t.id);
              }}
              onKeyDown={(e) => key(e, t.id)}
              onFocus={() => setHot(t.id)}
              onBlur={() => setHot(null)}
              onMouseEnter={() => {
                api.current.onLabel = t.id;
                setHot(t.id);
              }}
              // off the name, the pointer belongs to whatever thing is under it, if any
              onMouseLeave={() => {
                if (api.current.onLabel === t.id) api.current.onLabel = null;
                setHot(api.current.over ?? null);
              }}
              style={hot === t.id ? THROUGH : SHUT}
            >
              <span style={hot === t.id ? HEAD_ON : HEAD}>
                <Title t={t} name={t.name || short(projects.find((p) => p.id === t.id))} />
                {projects.find((p) => p.id === t.id).category === "Work in Progress" && <em>in progress</em>}
              </span>
              <small>{t.line || projects.find((p) => p.id === t.id).line}</small>
            </a>
          </li>
        ))}
      </ul>
      <p className="sc-say">
        Open something, move it, or turn off the light.
      </p>
      <label className="sc-light">
        <span>{clock ? `${clock} Amsterdam` : "Light"}</span>
        <input type="range" min="0" max="1" step="0.01" value={night} aria-label="Light, from day to night" onChange={(e) => {
          unvote();
          setNight(+e.target.value);
        }} />
      </label>
      <div className="sc-turn" role="group" aria-label="Turn the scene">
        <button type="button" aria-label="Turn left" onClick={() => turn(-Math.PI / 6)}>
          &larr;
        </button>
        <button type="button" aria-label="Turn right" onClick={() => turn(Math.PI / 6)}>
          &rarr;
        </button>
      </div>
      {moved && (
        <button
          type="button"
          className="sc-reset"
          onClick={() => {
            THINGS.forEach((t) => api.current[t.id].reset());
            api.current.yaw = 0;
            api.current.pitch = 0;
            poke.current();
            setMoved(false);
          }}
        >
          Put everything back
        </button>
      )}
    </div>
  );
};

export default Scene3D;
