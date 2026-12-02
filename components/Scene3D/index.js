import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { withBase } from "../../utils";

// The projects as 3D things on one lit surface. Drag to move them, click to open. Labels are real HTML links
// that follow the things, so the keyboard and screen readers have them too.
const O = "/images/objects/";
const useTex = (src) => {
  const t = useLoader(THREE.TextureLoader, withBase(src));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// a playlist of muted clips on one video texture; with motion off it holds one frame
const useClips = (clips, live, stillAt) => {
  const invalidate = useThree((s) => s.invalidate);
  const [tex, setTex] = useState(null);
  useEffect(() => {
    const v = document.createElement("video");
    let i = 0;
    Object.assign(v, { muted: true, playsInline: true, preload: "auto", loop: clips.length === 1, src: withBase(live ? clips[0] : clips[clips.length > 2 ? 2 : 0]) });
    const t = new THREE.VideoTexture(v);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const next = () => {
      i = (i + 1) % clips.length;
      v.src = withBase(clips[i]);
      v.play().catch(() => {});
    };
    const ready = () => {
      setTex(t);
      if (!live) v.currentTime = Math.min(stillAt, (v.duration || 1) - 0.1);
    };
    const seeked = () => {
      t.needsUpdate = true;
      invalidate();
    };
    v.addEventListener("loadeddata", ready, { once: true });
    v.addEventListener("seeked", seeked);
    if (live) {
      v.addEventListener("ended", next);
      v.play().catch(() => {});
    }
    return () => {
      v.pause();
      v.removeAttribute("src");
      v.load();
      t.dispose();
    };
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  return tex;
};

const ease = (from, to, dt, k = 7) => from + (to - from) * Math.min(1, dt * k);

const PHONE = "splash section booked medita breathe call".split(" ").map((x) => `/images/projects/unobravo/motion-${x}.mp4`);
const Phone = ({ live, hot }) => {
  const tex = useClips(PHONE, live, 9);
  const g = useRef();
  const H = 3.2;
  const W = (H * 720) / 1556;
  const round = (w, h, r) => {
    const q = new THREE.Shape();
    const x = w / 2;
    const y = h / 2;
    q.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
    q.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
    return q;
  };
  const body = useMemo(() => new THREE.ExtrudeGeometry(round(W + 0.1, H + 0.1, 0.27), { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.06), [W]);
  const screen = useMemo(() => {
    const geo = new THREE.ShapeGeometry(round(W, H, 0.23), 14);
    const p = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
    return geo;
  }, [W]);
  useFrame((_, dt) => {
    g.current.rotation.y = ease(g.current.rotation.y, hot && live ? 0.32 : 0.12, dt);
  });
  return (
    <group ref={g} position={[0, H / 2 + 0.08, 0]} rotation={[-0.08, 0.12, 0]}>
      <mesh geometry={body} castShadow>
        <meshStandardMaterial color="#2b292e" roughness={0.32} metalness={0.5} />
      </mesh>
      <mesh geometry={screen} position={[0, 0, 0.074]}>
        <meshBasicMaterial key={tex ? 1 : 0} map={tex} color={tex ? "#fff" : "#c44408"} toneMapped={false} />
      </mesh>
    </group>
  );
};

const Rover = ({ live }) => {
  const gltf = useLoader(GLTFLoader, withBase("/sim/junior/assets/junior.glb"), (l) => l.setMeshoptDecoder(MeshoptDecoder));
  const g = useRef();
  const { scene, k, off } = useMemo(() => {
    const s = gltf.scene;
    s.position.set(0, 0, 0);
    s.updateMatrixWorld(true);
    s.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = true;
        m.frustumCulled = false;
      }
    });
    s.parent?.remove(s);
    s.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(s);
    const c = b.getCenter(new THREE.Vector3());
    const z = b.getSize(new THREE.Vector3());
    return { scene: s, k: 2.05 / Math.max(z.x, z.z), off: [-c.x, -b.min.y, -c.z] };
  }, [gltf]);
  useFrame(({ pointer }, dt) => {
    if (live) g.current.rotation.y = ease(g.current.rotation.y, -0.35 + pointer.x * 1.1, dt, 4);
  });
  return (
    <group ref={g} rotation={[0, -0.35, 0]} scale={k}>
      <primitive object={scene} position={off} />
    </group>
  );
};

const Bronze = ({ live, hot }) => {
  const map = useTex(`${O}bronze.webp`);
  const relief = useLoader(THREE.TextureLoader, withBase(`${O}bronze-relief.png`));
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
        <mesh castShadow>
          <planeGeometry args={[w, h, 110, 220]} />
          {face}
        </mesh>
        {/* the slab behind the carved face */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[0, 0, -0.015 * i]} castShadow={i === 5}>
            <planeGeometry args={[w, h]} />
            <meshStandardMaterial map={map} alphaTest={0.5} color="#8d88b8" side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </>
  );
};

const Wall = ({ live }) => {
  const tex = useClips([`${O}wall.mp4`], live, 1);
  // a curved projection screen, like the room the set was played in
  const geo = useMemo(() => {
    const c = new THREE.CylinderGeometry(4.4, 4.4, 2.7, 48, 1, true, Math.PI - 0.42, 0.84);
    return c;
  }, []);
  if (tex) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1;
  }
  return (
    <group>
      <mesh geometry={geo} position={[0, 1.5, 4.1]} castShadow>
        <meshBasicMaterial key={tex ? 1 : 0} map={tex} color={tex ? "#fff" : "#101512"} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {[-1.55, 1.55].map((x) => (
        <mesh key={x} position={[x, 0.1, 0]} castShadow>
          <boxGeometry args={[0.12, 0.2, 0.5]} />
          <meshStandardMaterial color="#2b292e" />
        </mesh>
      ))}
      {live && <pointLight position={[0, 1.3, 1]} intensity={5} distance={5} color="#5dff9a" />}
    </group>
  );
};

const Tag = ({ live, hot }) => {
  const map = useTex(`${O}coat.webp`);
  const g = useRef();
  useFrame(({ clock }, dt) => {
    const a = live ? Math.sin(clock.elapsedTime * (hot ? 4 : 1.3)) * (hot ? 0.22 : 0.035) : 0;
    g.current.rotation.z = ease(g.current.rotation.z, a, dt, 6);
  });
  const steel = <meshStandardMaterial color="#2b292e" roughness={0.35} metalness={0.6} />;
  return (
    <>
      {[-0.95, 0.95].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.35, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.035, 2.7, 16]} />
            {steel}
          </mesh>
          <mesh position={[x, 0.03, 0]} castShadow>
            <boxGeometry args={[0.1, 0.06, 0.8]} />
            {steel}
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.7, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 1.97, 16]} />
        {steel}
      </mesh>
      <group ref={g} position={[0, 2.68, 0]}>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.009, 0.009, 0.3, 8]} />
          {steel}
        </mesh>
        <mesh position={[0, -1.2, 0]} castShadow>
          <boxGeometry args={[1.4, 1.88, 0.035]} />
          <meshStandardMaterial color="#f4f4f7" roughness={0.8} />
        </mesh>
        <mesh position={[0, -1.22, 0.02]}>
          <planeGeometry args={[1.26, 1.676]} />
          <meshStandardMaterial map={map} roughness={0.7} />
        </mesh>
      </group>
    </>
  );
};

// stickers stood up on little blocks; they hop when you point at them
const Sticker = ({ name, pos, size, ry, live, hot, n }) => {
  const map = useTex(`${O}meme-${name}.webp`);
  const g = useRef();
  const w = size;
  const h = (size * map.image.height) / map.image.width;
  useFrame(({ clock }, dt) => {
    const up = hot && live ? Math.abs(Math.sin(clock.elapsedTime * 6 + n * 0.9)) * 0.3 : 0;
    g.current.position.y = ease(g.current.position.y, up, dt, 12);
  });
  return (
    <group position={pos} rotation={[0, ry, 0]}>
      <group ref={g}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, h / 2 + 0.06, -i * 0.012]} castShadow={i === 0}>
            <planeGeometry args={[w, h]} />
            <meshStandardMaterial map={map} alphaTest={0.45} color={i ? "#d8d8de" : "#fff"} side={THREE.DoubleSide} roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 0.05, 0]} castShadow>
          <boxGeometry args={[w * 0.4, 0.1, 0.22]} />
          <meshStandardMaterial color="#2b292e" />
        </mesh>
      </group>
    </group>
  );
};
const Memes = (p) => (
  <>
    <Sticker {...p} name="troll" pos={[-0.62, 0, -0.25]} size={1.15} ry={0.25} n={0} />
    <Sticker {...p} name="gusta" pos={[0.6, 0, -0.4]} size={1.05} ry={-0.1} n={1} />
    <Sticker {...p} name="doge" pos={[0.75, 0, 0.5]} size={0.85} ry={-0.25} n={2} />
    <Sticker {...p} name="pepe" pos={[-0.3, 0, 0.6]} size={0.95} ry={0.1} n={3} />
  </>
);

const Record = ({ live, hot }) => {
  const map = useTex(`${O}record.webp`);
  const g = useRef();
  useFrame((_, dt) => {
    const t = hot && live ? 1 : 0;
    g.current.children.forEach((c, i) => {
      c.rotation.y = ease(c.rotation.y, (i % 2 ? 1 : -1) * 0.02 * i + t * (i - 4) * -0.07, dt);
      c.position.y = ease(c.position.y, 0.02 + i * (0.035 + t * 0.035), dt);
    });
  });
  return (
    <group ref={g}>
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position={[0, 0.02 + i * 0.035, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.1, 0.02, 1.42]} />
            <meshStandardMaterial color={i === 4 ? "#1a1aff" : "#ecedf0"} roughness={0.9} />
          </mesh>
          {i === 8 && (
            <mesh position={[0, 0.0115, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[2.06, 1.37]} />
              <meshStandardMaterial map={map} roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
};

const Poster = ({ live, hot }) => {
  const map = useTex(`${O}poster.webp`);
  const g = useRef();
  useFrame((_, dt) => {
    g.current.rotation.x = ease(g.current.rotation.x, hot && live ? -0.02 : -0.2, dt);
  });
  const w = 2.6;
  const h = (w * 1132) / 1600;
  return (
    <group ref={g} rotation={[-0.2, 0, 0]}>
      <mesh position={[0, h / 2 + 0.6, 0]} castShadow>
        <boxGeometry args={[w + 0.06, h + 0.06, 0.05]} />
        <meshStandardMaterial color="#f7f7f9" roughness={0.8} />
      </mesh>
      <mesh position={[0, h / 2 + 0.6, 0.028]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={map} roughness={0.85} />
      </mesh>
      {[-0.95, 0.95].map((x) => (
        <mesh key={x} position={[x, 0.65, -0.06]} castShadow>
          <boxGeometry args={[0.07, 1.3, 0.07]} />
          <meshStandardMaterial color="#2b292e" />
        </mesh>
      ))}
    </group>
  );
};

// the thesis: a folded card standing like a tent
const Card = () => {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 720;
    c.height = 420;
    const x = c.getContext("2d");
    x.fillStyle = "#ecedf0";
    x.fillRect(0, 0, 720, 420);
    x.fillStyle = "#0e0e10";
    x.font = '700 74px "Inter Tight", sans-serif';
    ["Collective", "Decisions in", "Shared Spaces"].forEach((l, i) => x.fillText(l, 40, 100 + i * 80));
    x.fillStyle = "#1a1aff";
    x.font = '500 40px "JetBrains Mono", monospace';
    x.fillText("MSc thesis, in progress", 40, 372);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  const tilt = 0.42;
  const h = 0.76;
  return (
    <>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, (h / 2) * Math.cos(tilt), s * (h / 2) * Math.sin(tilt)]} rotation={[-s * tilt, 0, 0]} castShadow>
          <boxGeometry args={[1.3, h, 0.02]} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <meshStandardMaterial key={i} attach={`material-${i}`} color="#ecedf0" map={i === 4 && s === 1 ? map : null} roughness={0.9} />
          ))}
        </mesh>
      ))}
    </>
  );
};

// p: place on the surface; r: turn; foot: where its label lies, from its place; B: what is drawn
const THINGS = [
  { id: "14", p: [3.2, -2.7], r: -0.2, foot: [0, 0], up: 3.25, B: Wall },
  { id: "17", p: [-2.35, -2.9], r: 0.16, foot: [0, 0], up: 2.95, B: Poster },
  { id: "11", p: [-4.75, -0.6], r: 0.35, foot: [0, 0.65], B: Tag },
  { id: "20", p: [0.15, 0.1], r: 0, foot: [0, 0.35], B: Phone },
  { id: "0", p: [5.1, 0.2], r: -0.2, foot: [0, 0.7], B: Bronze },
  { id: "12", p: [-2.3, 0.55], r: 0.1, foot: [0, 1.0], B: Memes },
  { id: "18", p: [2.45, 1.5], r: 0, foot: [0, 1.15], B: Rover },
  { id: "13", p: [-3.7, 2.75], r: 0.2, foot: [0, 1.0], B: Record },
  { id: "22", p: [0.1, 3.0], r: -0.06, foot: [0, 0.5], B: Card },
];

const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const Thing = ({ t, live, hot, setHot, api }) => {
  const g = useRef();
  const pos = useRef([...t.p]);
  const lift = useRef(0);
  const { camera, gl, size, invalidate } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    api.current[t.id] = {
      nudge: (x, z) => {
        const c = (n, a, b) => Math.max(a, Math.min(b, n));
        pos.current = [c(pos.current[0] + x, -6, 6), c(pos.current[1] + z, -4, 3.3)];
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
    o.position.set(ease(o.position.x, x, dt, k), ease(o.position.y, lift.current, dt, k), ease(o.position.z, z, dt, k));
    const el = api.current.labels[t.id];
    if (el) {
      v.set(o.position.x + t.foot[0], t.up || 0, o.position.z + t.foot[1]).project(camera);
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, 0)`;
    }
  });

  const down = (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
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
      api.current.dragging = true;
      lift.current = 0.28;
      if (on(ev)) {
        const c = (n, a, b) => Math.max(a, Math.min(b, n));
        pos.current = [c(hit.x + grab[0], -6, 6), c(hit.z + grab[1], -4, 3.3)];
        api.current.moved();
        invalidate();
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      lift.current = 0;
      api.current.dragging = false;
      invalidate();
      if (!far) api.current.open(t.id);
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
      <Suspense fallback={null}>
        <B live={live} hot={hot} />
      </Suspense>
    </group>
  );
};

// the camera leans with the pointer, and flies to a thing when it is opened
const Rig = ({ live, api, going }) => {
  const look = useRef(new THREE.Vector3(0, 1.05, 0));
  const to = useMemo(() => new THREE.Vector3(), []);
  const at = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, pointer, size }, dt) => {
    const far = Math.max(1, 1.62 / (size.width / size.height));
    if (going) {
      const [x, z] = api.current[going].at();
      to.set(x * 0.85, 1.9, z + 3.4);
      at.set(x, 1.1, z);
    } else {
      to.set(live ? pointer.x * 1.5 : 0, (live ? 4.9 + pointer.y * 0.75 : 4.9) * far, 12.6 * far);
      at.set(live ? pointer.x * 0.25 : 0, 1.35, 0);
    }
    const k = live ? 1 - Math.exp(-dt * (going ? 4.5 : 3)) : 1;
    camera.position.lerp(to, k);
    look.current.lerp(at, k);
    camera.lookAt(look.current);
  });
  return null;
};

const Scene3D = ({ projects, live, short, dark, onFail }) => {
  const router = useRouter();
  const [hot, setHot] = useState(null);
  const [going, setGoing] = useState(null);
  const [moved, setMoved] = useState(false);
  const api = useRef({ labels: {}, dragging: false });
  api.current.moved = () => setMoved(true);
  api.current.open = (id) => {
    if (going) return;
    if (!live) {
      router.push(`/projects/${id}`);
      return;
    }
    setGoing(id);
    setTimeout(() => router.push(`/projects/${id}`), 650);
  };
  const key = (e, id) => {
    const s = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, -0.3], ArrowDown: [0, 0.3] }[e.key];
    if (!s) return;
    e.preventDefault();
    api.current[id].nudge(...s);
  };

  return (
    <div className={`sc-stage ${hot ? "is-hot" : ""} ${going ? "is-going" : ""}`}>
      <Canvas
        aria-hidden="true"
        shadows
        flat
        dpr={[1, 1.75]}
        frameloop={live ? "always" : "demand"}
        camera={{ fov: 31, position: [0, 4.7, 13], near: 0.1, far: 60 }}
        gl={{ alpha: true, antialias: true }}
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onFail)}
      >
        {dark && <fog attach="fog" args={["#0e0e10", 14, 21]} />}
        <hemisphereLight args={["#ffffff", dark ? "#22222c" : "#b4b6c2", dark ? 2 : 2.1]} />
        <directionalLight
          position={[-5, 9, 6]}
          intensity={dark ? 2 : 2.2}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={8}
          shadow-camera-bottom={-7}
          shadow-radius={5}
        />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 40]} />
          {dark ? <meshStandardMaterial color="#17171b" roughness={1} transparent opacity={0.75} /> : <shadowMaterial opacity={0.26} />}
        </mesh>
        {THINGS.map((t) => (
          <Thing key={t.id} t={t} live={live} hot={hot === t.id} setHot={setHot} api={api} />
        ))}
        <Rig live={live} api={api} going={going} />
      </Canvas>
      <ul className="sc-labels">
        {THINGS.map((t) => (
          <li
            key={t.id}
            ref={(el) => {
              api.current.labels[t.id] = el;
            }}
          >
            <a
              href={withBase(`/projects/${t.id}/`)}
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
              {short(projects.find((p) => p.id === t.id))}
            </a>
          </li>
        ))}
      </ul>
      <p className="sc-say">
        I&rsquo;m an HCI researcher and designer. These are things I made. <span>Move them around, or open one.</span>
      </p>
      {moved && (
        <button
          type="button"
          className="sc-reset"
          onClick={() => {
            THINGS.forEach((t) => api.current[t.id].reset());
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
