import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { withBase } from "../../utils";

export const ease = (from, to, dt, k = 7) => from + (to - from) * Math.min(1, dt * k);
export const useTex = (src) => {
  const t = useLoader(THREE.TextureLoader, withBase(src));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const DARK = "#2b292e";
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

// Teigetje & Woelrat: a clothing label that plays the site's own loader (the tulip fills, the name follows)
const TULIP = "M60 154C92 154 112 130 111 94C110 66 106 44 99 24C93 36 86 44 77 49C73 36 68 22 60 8C52 22 47 36 43 49C34 44 27 36 21 24C14 44 10 66 9 94C8 130 28 154 60 154ZM63 140C70 118 74 84 76 55C85 84 81 118 63 140ZM57 140C50 118 46 84 44 55C35 84 39 118 57 140Z";
export const Label = ({ live, hot }) => {
  const W = 1.5;
  const H = 2.15;
  const [x, tex] = useMemo(() => canvasTex(600, 860), []);
  const path = useMemo(() => new Path2D(TULIP), []);
  const t = useRef(live ? 0 : 9);
  const was = useRef(false);
  const g = useRef();
  const invalidate = useThree((s) => s.invalidate);
  const draw = (s) => {
    const fill = Math.min(1, s / 1.3);
    const name = Math.max(0, Math.min(1, (s - 1.3) / 0.6));
    x.fillStyle = "#0c0c0d";
    x.fillRect(0, 0, 600, 860);
    x.save();
    x.translate(300 - 60 * 2.5, 215);
    x.scale(2.5, 2.5);
    x.beginPath();
    x.rect(0, 160 - 160 * fill, 120, 160);
    x.clip();
    x.fillStyle = "#fff";
    x.fill(path, "evenodd");
    x.restore();
    x.globalAlpha = name;
    x.fillStyle = "#fff";
    x.textAlign = "center";
    x.font = '400 62px "EB Garamond", Georgia, serif';
    x.fillText("Teigetje&Woelrat®", 300, 720);
    x.globalAlpha = 1;
    tex.needsUpdate = true;
  };
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=EB+Garamond&display=swap";
    document.head.appendChild(l);
    const again = () => {
      draw(t.current);
      invalidate();
    };
    l.onload = () => document.fonts.load('62px "EB Garamond"').then(again, again);
    draw(t.current);
    return () => l.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [slab, face, cord] = useMemo(() => {
    const s = roundRect(W, H, 0.12);
    const hole = new THREE.Path();
    hole.absarc(0, H / 2 - 0.2, 0.065, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const b = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -0.04);
    const c = new THREE.CatmullRomCurve3([[0, H - 0.2, 0.05], [0.18, H + 0.18, 0.16], [0.62, H - 0.05, 0.3], [1.0, 1.0, 0.42], [1.02, 0.2, 0.55], [1.3, 0.03, 0.8], [0.8, 0.03, 1.05], [0.35, 0.03, 0.85], [0.75, 0.03, 0.62]].map((p) => new THREE.Vector3(...p)));
    return [b, faceGeo(s, W, H), new THREE.TubeGeometry(c, 70, 0.018, 8)];
  }, []);
  useFrame((_, dt) => {
    if (hot && !was.current && live) t.current = 0;
    was.current = hot;
    if (t.current < 2.2) {
      t.current += dt;
      draw(t.current);
    }
    g.current.rotation.x = ease(g.current.rotation.x, hot && live ? -0.1 : -0.3, dt);
  });
  return (
    <>
      <group ref={g} rotation={[-0.3, 0, 0]}>
        <mesh geometry={slab} position={[0, H / 2, 0]} castShadow>
          <meshStandardMaterial color="#0c0c0d" roughness={0.85} />
        </mesh>
        <mesh geometry={face} position={[0, H / 2, 0]}>
          <meshStandardMaterial map={tex} roughness={0.8} />
        </mesh>
        <mesh position={[0, H - 0.2, 0.002]}>
          <torusGeometry args={[0.075, 0.018, 10, 28]} />
          <meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      <mesh geometry={cord} position={[0, -0.06, -0.55]} castShadow>
        <meshStandardMaterial color="#f1f1ee" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.52, -0.62]} rotation={[0.38, 0, 0]} castShadow>
        <boxGeometry args={[0.35, 1.15, 0.03]} />
        <meshStandardMaterial color="#0c0c0d" />
      </mesh>
    </>
  );
};

// Rijksmuseum: the halte prototype on a phone; screens swipe on
const SCREENS = ["player", "host", "start"].map((n) => `/images/objects/halte-${n}.webp`);
export const HaltePhone = ({ live, hot }) => {
  const tex = useLoader(THREE.TextureLoader, SCREENS.map(withBase));
  tex.forEach((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  });
  const H = 2.75;
  const W = (H * 390) / 844;
  const g = useRef();
  const a = useRef();
  const b = useRef();
  const st = useRef({ at: 0, t: 0, slide: 1 });
  const clip = useMemo(() => [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)], []);
  const body = useMemo(() => new THREE.ExtrudeGeometry(roundRect(W + 0.1, H + 0.1, 0.22), { depth: 0.09, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.06), [W]);
  const face = useMemo(() => faceGeo(roundRect(W, H, 0.18), W, H), [W]);
  const mat = useMemo(() => {
    // one material that slides from screen A to screen B
    const m = new THREE.ShaderMaterial({
      uniforms: { A: { value: tex[0] }, B: { value: tex[1] }, k: { value: 0 } },
      vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform sampler2D A; uniform sampler2D B; uniform float k; varying vec2 v; void main(){ float x = v.x + k; gl_FragColor = x < 1.0 ? texture2D(A, vec2(x, v.y)) : texture2D(B, vec2(x - 1.0, v.y));\n#include <colorspace_fragment>\n}",
    });
    return m;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, dt) => {
    g.current.rotation.y = ease(g.current.rotation.y, hot && live ? -0.3 : -0.12, dt);
    if (!live) return;
    const s = st.current;
    s.t += dt * (hot ? 2 : 1);
    if (s.t > 3.2) {
      s.t = 0;
      s.at = (s.at + 1) % 3;
      mat.uniforms.k.value = 0;
      mat.uniforms.A.value = tex[s.at];
      mat.uniforms.B.value = tex[(s.at + 1) % 3];
    }
    const k = Math.max(0, Math.min(1, (s.t - 2.75) / 0.45));
    mat.uniforms.k.value = 1 - (1 - k) ** 3;
  });
  return (
    <group ref={g} position={[0, H / 2 + 0.08, 0]} rotation={[-0.1, -0.12, 0]}>
      <mesh geometry={body} castShadow>
        <meshStandardMaterial color="#26252b" roughness={0.32} metalness={0.5} />
      </mesh>
      <mesh geometry={face} position={[0, 0, 0.062]} material={mat} />
    </group>
  );
};

// The thesis: a shared room. Point at it and the window opens, the curtains move and the dial finds a new balance.
export const Room = ({ live, hot, api }) => {
  const l = useRef();
  const r = useRef();
  const cur = useRef();
  const dots = useRef();
  const k = useRef(0);
  const wall = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.55, 0).lineTo(1.55, 0).lineTo(1.55, 2.75).lineTo(-1.55, 2.75).closePath();
    const h = new THREE.Path();
    h.moveTo(-1.2, 0.65).lineTo(-1.2, 2.4).lineTo(0.5, 2.4).lineTo(0.5, 0.65).closePath();
    s.holes.push(h);
    return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.16);
  }, []);
  const people = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ a: -2.2 + (i / 13) * 4.4, b: Math.sin(i * 7.1) * 0.3 })), []);
  useFrame(({ clock }, dt) => {
    k.current = ease(k.current, hot ? 1 : 0, live ? dt : 1, 4);
    api.current.window = k.current;
    l.current.rotation.y = k.current * 1.15;
    r.current.rotation.y = -k.current * 1.15;
    const t = clock.elapsedTime;
    cur.current.children.forEach((c, i) => {
      c.rotation.x = live ? Math.sin(t * 2.4 + i * 0.5) * 0.12 * k.current - k.current * 0.14 : 0;
    });
    // everyone's comfort, as dots round the dial: scattered when shut, closer together when the room has changed
    dots.current.children.forEach((d, i) => {
      const a = people[i].a * (1 - 0.6 * k.current) + people[i].b * (1 - k.current);
      d.position.set(Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0.07);
    });
  });
  const Sash = ({ x, w, innerRef, dir }) => (
    <group ref={innerRef} position={[x, 1.525, 0.02]}>
      <mesh position={[(dir * w) / 2, 0, 0]}>
        <planeGeometry args={[w - 0.1, 1.62]} />
        <meshPhysicalMaterial color="#cfe3ff" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      {[[0.03, 0], [w - 0.03, 0]].map(([p], i) => (
        <mesh key={i} position={[dir * p, 0, 0]} castShadow>
          <boxGeometry args={[0.07, 1.75, 0.07]} />
          <meshStandardMaterial color="#1a1aff" roughness={0.5} />
        </mesh>
      ))}
      {[0.84, 0, -0.84].map((y) => (
        <mesh key={y} position={[(dir * w) / 2, y, 0]} castShadow>
          <boxGeometry args={[w, 0.06, 0.07]} />
          <meshStandardMaterial color="#1a1aff" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
  return (
    <>
      <mesh geometry={wall} castShadow receiveShadow>
        <meshStandardMaterial color="#ecedf0" roughness={0.95} />
      </mesh>
      <mesh position={[-0.35, 0.62, 0.09]} castShadow>
        <boxGeometry args={[1.95, 0.06, 0.3]} />
        <meshStandardMaterial color="#f7f7f9" />
      </mesh>
      <Sash innerRef={l} x={-1.2} w={0.85} dir={1} />
      <Sash innerRef={r} x={0.5} w={0.85} dir={-1} />
      <mesh position={[-0.35, 2.58, 0.12]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 2.05, 10]} />
        <meshStandardMaterial color={DARK} />
      </mesh>
      <group ref={cur}>
        {[-1.3, -1.2, -1.1, 0.4, 0.5, 0.6].map((x, i) => (
          <group key={x} position={[x, 2.57, 0.13 + (i % 2) * 0.03]}>
            <mesh position={[0, -0.95, 0]} castShadow>
              <boxGeometry args={[0.115, 1.9, 0.02]} />
              <meshStandardMaterial color="#f4f4f7" transparent opacity={0.9} roughness={1} />
            </mesh>
          </group>
        ))}
      </group>
      {/* the dial */}
      <group position={[1.07, 1.5, 0.02]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.36, 0.1, 48]} />
          <meshStandardMaterial color="#1c1c1f" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <circleGeometry args={[0.1, 32]} />
          <meshBasicMaterial color="#7e7eff" toneMapped={false} />
        </mesh>
        <group ref={dots}>
          {people.map((_, i) => (
            <mesh key={i}>
              <circleGeometry args={[0.026, 14]} />
              <meshBasicMaterial color={i === 0 || i === 13 ? "#ffb02e" : "#ffffff"} toneMapped={false} />
            </mesh>
          ))}
        </group>
      </group>
    </>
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

// A lamp: click it for night or day; at night its head follows the pointer and lights what you look at
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
export const Lamp = ({ live, hot, api, pos }) => {
  const head = useRef();
  const bulb = useRef();
  const spot = useRef();
  const root = useRef();
  const pool = useRef();
  const target = useMemo(() => new THREE.Object3D(), []);
  const aim = useRef(new THREE.Vector3(0.5, 0.6, 0.8));
  const hit = useMemo(() => new THREE.Vector3(), []);
  const inv = useMemo(() => new THREE.Vector3(), []);
  const glow = useMemo(() => {
    const [x, t] = canvasTex(256, 256);
    const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,226,170,0.75)");
    gr.addColorStop(0.45, "rgba(255,214,150,0.3)");
    gr.addColorStop(1, "rgba(255,214,150,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 256, 256);
    return t;
  }, []);
  useEffect(() => {
    spot.current.target = target;
  }, [target]);
  useFrame(({ raycaster, camera, pointer }, dt) => {
    const n = api.current.nightNow;
    if (live) {
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(floor, hit)) {
        hit.x = Math.max(-6, Math.min(6, hit.x));
        hit.z = Math.max(-4, Math.min(4, hit.z));
        hit.y = 0.5;
        aim.current.lerp(hit, Math.min(1, dt * 5));
      }
    }
    // the target and the pool live in the lamp's own space
    inv.copy(aim.current);
    root.current.worldToLocal(inv);
    target.position.copy(inv);
    target.updateMatrixWorld();
    pool.current.position.set(inv.x, 0.012, inv.z);
    pool.current.material.opacity = n;
    head.current.lookAt(aim.current);
    spot.current.intensity = n * 260;
    bulb.current.emissiveIntensity = 0.3 + n * 3 + (hot ? 0.8 : 0);
  });
  const steel = <meshStandardMaterial color="#1a1aff" roughness={0.4} metalness={0.2} />;
  return (
    <group ref={root}>
      <mesh position={[0, 0.05, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.52, 0.1, 40]} />
        {steel}
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 2.9, 14]} />
        {steel}
      </mesh>
      <mesh position={[0.45, 3.1, 0.25]} rotation={[0.4, 0, -1.05]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 1.15, 12]} />
        {steel}
      </mesh>
      <group position={[0.92, 3.35, 0.5]}>
        <group ref={head}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.12]} castShadow>
            <cylinderGeometry args={[0.12, 0.42, 0.55, 32, 1, true]} />
            <meshStandardMaterial color="#1a1aff" roughness={0.4} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, 0.2]}>
            <sphereGeometry args={[0.15, 20, 14]} />
            <meshStandardMaterial ref={bulb} color="#fff3d6" emissive="#ffd98a" emissiveIntensity={0.3} toneMapped={false} />
          </mesh>
        </group>
        <spotLight ref={spot} color="#ffdca0" angle={0.34} penumbra={0.75} distance={24} decay={1.7} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} />
      </group>
      <primitive object={target} />
      <mesh ref={pool} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[6.2, 6.2]} />
        <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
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
