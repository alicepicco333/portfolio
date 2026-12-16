import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { withBase } from "../../utils";
import Car from "./Car";
import { Hit, useBake } from "./bake";
import { useHydra } from "./hydra";
import { DAY as DAY_HEX, DUSK as DUSK_HEX, NIGHT as NIGHT_HEX, amsterdam, isDark, roomAt } from "./time";
import { Dust, HaltePhone, Knit, Name, Switch, Torch, VOTES, ease, faceGeo, roundRect, useTex } from "./Props";

// The projects as 3D things on one lit surface. Drag to move them, click to open. Labels are real HTML links
// that follow the things, so the keyboard and screen readers have them too.
const O = "/images/objects/";
// a playlist of muted clips on one video texture; with motion off it holds one frame. It plays while the phone is
// pointed at or something happens in the room; at rest it holds the frame it is on, so nothing is decoded or drawn
const useClips = (clips, live, still, hot, api) => {
  const invalidate = useThree((s) => s.invalidate);
  const dom = useThree((s) => s.gl.domElement);
  const [tex, setTex] = useState(null);
  const held = useRef(hot);
  const sync = useRef(() => {});
  useEffect(() => {
    held.current = hot;
    sync.current();
  }, [hot]);
  useEffect(() => {
    if (!live) {
      const t = new THREE.TextureLoader().load(withBase(still), () => {
        t.colorSpace = THREE.SRGBColorSpace;
        setTex(t);
        invalidate();
      });
      return () => t.dispose();
    }
    const v = document.createElement("video");
    let i = 0;
    Object.assign(v, { muted: true, playsInline: true, preload: "auto", loop: clips.length === 1, src: withBase(clips[0]) });
    // like THREE.VideoTexture, but read only when the scene is drawn: that one wakes the page for every video frame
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
    // no decoding while the scene is off screen or at rest
    let near = true;
    const play = () => (near && (held.current || api.current.busy) ? v.play().catch(() => {}) : v.pause());
    sync.current = play;
    api.current.onBusy.add(play);
    const next = () => {
      i = (i + 1) % clips.length;
      v.src = withBase(clips[i]);
      play();
    };
    v.addEventListener(
      "loadeddata",
      () => {
        setTex(t);
        api.current.kick();
      },
      { once: true }
    );
    v.addEventListener("ended", next);
    play();
    const io = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      play();
    });
    io.observe(dom);
    return () => {
      sync.current = () => {};
      api.current.onBusy.delete(play);
      io.disconnect();
      v.pause();
      v.removeAttribute("src");
      v.load();
      t.dispose();
    };
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  return tex;
};

const PHONE = "section medita breathe".split(" ").map((x) => `/images/objects/phone-${x}.mp4`);
const Phone = ({ live, hot, api }) => {
  const tex = useClips(PHONE, live, "/images/objects/phone-medita-poster.jpg", hot, api);
  const g = useRef();
  const H = 3.2;
  const W = (H * 720) / 1556;
  const body = useMemo(() => new THREE.ExtrudeGeometry(roundRect(W + 0.1, H + 0.1, 0.27), { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.06), [W]);
  const screen = useMemo(() => faceGeo(roundRect(W, H, 0.23), W, H), [W]);
  useFrame((_, dt) => {
    g.current.rotation.y = ease(g.current.rotation.y, hot && live ? 0.32 : 0.12, dt);
  });
  return (
    <group ref={g} position={[0, H / 2 + 0.08, 0]} rotation={[-0.08, 0.12, 0]}>
      <mesh geometry={body} castShadow>
        <meshStandardMaterial color="#2b292e" roughness={0.32} metalness={0.5} />
      </mesh>
      <mesh geometry={screen} position={[0, 0, 0.074]}>
        <meshBasicMaterial key={tex ? tex.uuid : 0} map={tex} color={tex ? "#fff" : "#c44408"} toneMapped={false} />
      </mesh>
    </group>
  );
};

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
        <meshStandardMaterial color="#1a1aff" roughness={0.6} />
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

// The Meme Ontology: a graph that floats over the table, with the stickers as its nodes. Edges turn with the graph;
// the stickers keep facing you
const NODES = [["troll", -1.05, 0.55, 0.15, 1.15], ["gusta", 0.95, 0.75, -0.25, 1.05], ["doge", 0.8, -0.75, 0.3, 0.95], ["pepe", -0.85, -0.7, -0.2, 1.05]];
const DOTS = [[0, 0.05, 0.1], [0.05, 1.15, 0.2], [-1.75, -0.1, -0.3], [1.7, -0.05, 0.2], [0, -1.15, -0.25]];
const AT = [...NODES.map((n) => [n[1], n[2], n[3]]), ...DOTS];
const EDGES = [[0, 4], [1, 4], [2, 4], [3, 4], [0, 5], [1, 5], [0, 6], [3, 6], [1, 7], [2, 7], [2, 8], [3, 8], [0, 3]];
const MemeNode = ({ name, size, turn }) => {
  const map = useTex(`${O}meme-${name}.webp`);
  const g = useRef();
  useFrame(() => {
    g.current.rotation.y = -turn.current;
  });
  const h = (size * map.image.height) / map.image.width;
  return (
    <group ref={g}>
      <mesh castShadow>
        <planeGeometry args={[size, h]} />
        <meshStandardMaterial map={map} alphaTest={0.45} side={THREE.DoubleSide} roughness={0.6} />
      </mesh>
    </group>
  );
};
const Memes = ({ live, hot }) => {
  const g = useRef();
  const net = useRef();
  const turn = useRef(0);
  useBake(net);
  const bars = useMemo(
    () =>
      EDGES.map(([a, b]) => {
        const p = new THREE.Vector3(...AT[a]);
        const q = new THREE.Vector3(...AT[b]);
        const d = q.clone().sub(p);
        return { at: p.clone().add(q).multiplyScalar(0.5), len: d.length(), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()) };
      }),
    []
  );
  useFrame(({ clock }, dt) => {
    const t = live ? clock.elapsedTime : 0;
    turn.current = ease(turn.current, live ? Math.sin(t * 0.45) * 0.4 + (hot ? 0.7 : 0) : 0.2, live ? dt : 1, 3);
    g.current.rotation.y = turn.current;
    g.current.position.y = 1.5 + Math.sin(t * 0.9) * 0.07;
  });
  return (
    <group ref={g} position={[0, 1.5, 0]}>
      <group ref={net}>
        {bars.map((b, i) => (
          <mesh key={i} position={b.at} quaternion={b.q}>
            <cylinderGeometry args={[0.022, 0.022, b.len, 8]} />
            <meshStandardMaterial color="#1a1aff" />
          </mesh>
        ))}
        {DOTS.map((d, i) => (
          <mesh key={i} position={d}>
            <sphereGeometry args={[i ? 0.1 : 0.15, 18, 14]} />
            <meshStandardMaterial color="#1a1aff" />
          </mesh>
        ))}
      </group>
      {NODES.map(([name, x, y, z, size]) => (
        <group key={name} position={[x, y, z + 0.22]}>
          <MemeNode name={name} size={size} turn={turn} />
        </group>
      ))}
      <Hit s={[3.6, 2.6, 1]} p={[0, 0, 0]} />
    </group>
  );
};

// One scale for the whole table (a phone is 2.3 high): s brings each thing to it. The line shown with the name is
// the project's own (portfolio.json, "line"); live coding opens a page of its own, so it carries its line here
const EVERY = [
  { id: "14", p: [3.2, -2.5], r: -0.16, s: 0.6, foot: [0, 0.05], B: Wall, name: "Live coding", to: "/live-coding", line: "Hydra performances, a workshop and an offline tool for writing visuals live" },
  { id: "22", p: [-3.4, -3.5], r: 0, s: 0.62, foot: [0, 0], up: 0.5, fixed: true, B: Switch },
  { id: "11", p: [-4.55, 0.1], r: 0.26, s: 0.56, foot: [0, 1.0], B: Knit },
  { id: "20", p: [-0.95, -0.5], r: 0.06, s: 0.72, foot: [0, 0.35], B: Phone },
  { id: "17", p: [0.85, -0.5], r: -0.08, s: 0.84, foot: [0, 0.35], B: HaltePhone },
  { id: "0", p: [4.75, -0.6], r: -0.25, s: 0.8, foot: [0, 0.6], B: Bronze },
  { id: "12", p: [-2.05, 2.1], r: 0.16, s: 0.48, foot: [0, 0.5], B: Memes },
  { id: "18", p: [2.5, 1.6], r: 0, s: 0.8, foot: [0, 1.2], B: Car },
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
      o.position.set(ease(ox, x, dt, k), ease(o.position.y, lift.current + (hot && live && !t.fixed && !lift.current ? 0.07 : 0), dt, k), ease(o.position.z, z, dt, k));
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
      v.set(o.position.x + t.foot[1] * Math.sin(w), t.up || 0, o.position.z + t.foot[1] * Math.cos(w)).project(camera);
      // an open label is 280 wide: kept whole on the screen, also under the things at the edges
      const half = hot ? 150 : 0;
      const lx = Math.max(half, Math.min(size.width - half, ((v.x + 1) / 2) * size.width));
      // where the label wants to be; Labels below places them all together, so they do not cover each other
      api.current.lpos[t.id] = { x: lx, y: ((1 - v.y) / 2) * size.height, d: v.z, hot };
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
        if (!api.current.dragging) setHot(t.id);
      }}
      onPointerOut={() => setHot((h) => (h === t.id ? null : h))}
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
// further back that would cover a nearer one slides down (or a little up) just enough to clear it; only if there is
// no room at all does it wait behind, faded, until it is pointed at or focused. The open label is always on top.
const Labels = ({ api, live }) => {
  const { invalidate, size } = useThree();
  const sizes = useRef({});
  const off = useRef({});
  useEffect(() => {
    const ro = new ResizeObserver((all) => {
      all.forEach((e) => {
        sizes.current[e.target.dataset.id] = [e.target.offsetWidth, e.target.offsetHeight];
      });
      invalidate();
    });
    Object.entries(api.current.labels).forEach(([id, el]) => {
      if (!el) return;
      el.dataset.id = id;
      sizes.current[id] = [el.offsetWidth, el.offsetHeight];
      ro.observe(el);
    });
    return () => ro.disconnect();
  }, [api, invalidate]);
  useFrame((_, dt) => {
    const pos = api.current.lpos;
    const ids = Object.keys(pos).sort((a, b) => (pos[b].hot ? 1 : 0) - (pos[a].hot ? 1 : 0) || pos[a].d - pos[b].d);
    const taken = [];
    const GAP = 6;
    const free = (x, y, w, h) => taken.every((r) => Math.abs(x - r.x) >= (w + r.w) / 2 + GAP || y + h + GAP <= r.y || y >= r.y + r.h + GAP);
    let moving = false;
    // the controls along the bottom of the scene keep their strip
    const floor = size.height - 64;
    ids.forEach((id, rank) => {
      const el = api.current.labels[id];
      if (!el) return;
      const p = pos[id];
      const [w, h] = sizes.current[id] || [el.offsetWidth, el.offsetHeight];
      const o = off.current[id] || (off.current[id] = { to: 0, now: 0 });
      const lift = Math.min(0, floor - (p.y + h));
      let under = false;
      if (!p.hot) {
        const step = h + GAP;
        // its own place under the thing first; then down, away from the name above the table; up only a little.
        // The place it already has comes second, so a label does not flicker between two equally good places.
        const tries = [lift, o.to, lift + step, lift + 2 * step, lift - step / 2].filter((dy) => p.y + dy + h <= floor);
        const fit = tries.find((dy) => free(p.x, p.y + dy, w, h));
        o.to = fit === undefined ? lift : fit;
        under = fit === undefined;
        if (!under) taken.push({ x: p.x, y: p.y + o.to, w, h });
      } else o.to = lift;
      o.now = live ? ease(o.now, o.to, dt, 10) : o.to;
      if (Math.abs(o.now - o.to) > 0.5) moving = true;
      else o.now = o.to;
      const at = `translate(${p.x.toFixed(1)}px, ${(p.y + o.now).toFixed(1)}px) translate(-50%, 0)`;
      if (el.dataset.at !== at) {
        el.dataset.at = at;
        el.style.transform = at;
      }
      const z = String(p.hot ? 200 : 100 - rank);
      if (el.style.zIndex !== z) el.style.zIndex = z;
      if (el.classList.contains("is-under") !== under) el.classList.toggle("is-under", under);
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
// (the screen, the phones, the switches move then), never at rest and never off screen: the last picture stays.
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
    const busy = (on) => {
      if (a.busy === on) return;
      a.busy = on;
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
      busy(on);
      const gap = now - last;
      if (on) raf = requestAnimationFrame(tick);
      // pointed at: a slow timer, so the browser is not woken for every screen refresh
      else if (hold.current)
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

// day to night: the sky, the sun and the lamp move together; opening the thesis window lets more sun in
const DAY = new THREE.Color(DAY_HEX);
const DUSK = new THREE.Color(DUSK_HEX);
const NIGHT = new THREE.Color(NIGHT_HEX);
const Light = ({ api, live, stage }) => {
  const sun = useRef();
  const sky = useRef();
  const bg = useMemo(() => new THREE.Color(), []);
  const { scene } = useThree();
  useFrame((_, dt) => {
    const a = api.current;
    a.nightNow = ease(a.nightNow, a.night, live ? dt : 1, 4);
    const n = a.nightNow;
    if (n < 0.5) bg.copy(DAY).lerp(DUSK, n * 2);
    else bg.copy(DUSK).lerp(NIGHT, n * 2 - 1);
    if (only) scene.background = null;
    else if (!scene.background) scene.background = new THREE.Color();
    scene.background?.copy(bg);
    const day = 1 - n;
    // the sun goes down to the left as the day ends
    sun.current.position.set(-5 - n * 5, 9 - n * 7.2, 6 - n * 3);
    sun.current.intensity = 0.12 + day * 2.1;
    sun.current.color.setRGB(1 - Math.min(1, n * 1.6) * 0.45, 1 - Math.min(1, n * 1.6) * 0.42, 1);
    sky.current.intensity = 0.42 + day * 1.7;
    const dark = isDark(n);
    if (stage.current && stage.current.dataset.dark !== String(dark)) {
      stage.current.dataset.dark = String(dark);
      const page = stage.current.closest(".ob-page");
      if (page) page.dataset.dark = String(dark);
    }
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
    stage.current.dataset.dark = String(isDark(n));
    const page = stage.current.closest(".ob-page");
    if (page) page.dataset.dark = String(isDark(n));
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
      if (page) delete page.dataset.dark;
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
        <mesh visible={!only} position={[0, 0.06, -3.48]} receiveShadow castShadow>
          <boxGeometry args={[70, 0.12, 0.04]} />
          <meshStandardMaterial color="#eeeef2" roughness={0.9} />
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
              onMouseEnter={() => setHot(t.id)}
              onMouseLeave={() => setHot(null)}
            >
              {t.name || short(projects.find((p) => p.id === t.id))}
              {projects.find((p) => p.id === t.id).category === "Work in Progress" && <em>in progress</em>}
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
