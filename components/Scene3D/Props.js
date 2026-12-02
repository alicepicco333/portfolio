import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
const BLUE = new THREE.Color("#1a1aff");
const PALE = new THREE.Color("#9c9cff");
const AMBER = new THREE.Color("#f08a00");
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
    l.href = "https://fonts.googleapis.com/css2?family=EB+Garamond&display=swap&text=Teigetje%26Wolra%C2%AE";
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

// Rijksmuseum: the group's Figma prototype on a phone; screens swipe on
const SCREENS = [1, 2, 3, 4].map((n) => `/images/objects/rijks-${n}.webp`);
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
      s.at = (s.at + 1) % tex.length;
      mat.uniforms.k.value = 0;
      mat.uniforms.A.value = tex[s.at];
      mat.uniforms.B.value = tex[(s.at + 1) % tex.length];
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

// Collective Decision Making in Shared Spaces: the light switch of a shared room. Clicking it turns the light on or off for everyone; the dots are
// the people in the room, and some (amber) are uncomfortable either way. Never who.
const CROWD = Array.from({ length: 12 }, (_, i) => i);
export const Switch = ({ live, hot, api }) => {
  const rocker = useRef();
  const dots = useRef();
  const tints = useMemo(() => CROWD.map(() => new THREE.Color("#1a1aff")), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    CROWD.forEach((i) => dots.current.setMatrixAt(i, m.makeTranslation(i * 0.14, 0, 0)));
    dots.current.instanceMatrix.needsUpdate = true;
  }, []);
  const body = useMemo(() => new THREE.ExtrudeGeometry(roundRect(1.5, 1.5, 0.12), { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 12 }), []);
  const key = useMemo(() => new THREE.ExtrudeGeometry(roundRect(0.92, 0.92, 0.06), { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 10 }), []);
  useFrame((_, dt) => {
    const off = api.current.night > 0.5;
    const d = live ? dt : 1;
    rocker.current.rotation.x = ease(rocker.current.rotation.x, (off ? -1 : 1) * 0.13 * (hot ? 0.75 : 1), d, 18);
    CROWD.forEach((i) => {
      const unhappy = off ? i % 3 === 0 : i % 4 === 1;
      tints[i].lerp(unhappy ? AMBER : off ? PALE : BLUE, Math.min(1, d * 6));
      dots.current.setColorAt(i, tints[i]);
    });
    dots.current.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <group position={[0, 2.05, 0]}>
        <mesh geometry={body} castShadow>
          <meshStandardMaterial color="#fbfbfc" roughness={0.35} />
        </mesh>
        <group ref={rocker} position={[0, 0, 0.08]}>
          <mesh geometry={key} castShadow>
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.28, 0.115]}>
            <boxGeometry args={[0.22, 0.035, 0.012]} />
            <meshBasicMaterial color="#1a1aff" toneMapped={false} />
          </mesh>
        </group>
      </group>
      <instancedMesh ref={dots} args={[null, null, CROWD.length]} position={[-0.77, 1.02, 0.005]} raycast={() => null}>
        <circleGeometry args={[0.048, 16]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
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
const INK = new THREE.Color("#0e0e10");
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
      invalidate();
    });
  }, [invalidate]);
  useFrame(({ pointer }, dt) => {
    t.current += Math.min(dt, 0.05);
    g.current.children.forEach((m, i) => {
      const b = Math.max(0, Math.min(1, (t.current - i * 0.07) / 0.8));
      const rise = (1 - (1 - b) ** 4 - 1) * 4;
      const dx = m.userData.x * set.k * 0.15 - pointer.x;
      const near = live ? Math.max(0, 1 - Math.abs(dx) / 0.28) * Math.max(0, Math.min(1, pointer.y * 1.6)) : 0;
      m.position.y = ease(m.position.y, (live ? rise : 0) + near * 0.16, live ? dt : 1, 10);
      m.rotation.z = ease(m.rotation.z, -Math.sign(dx) * near * 0.13, live ? dt : 1, 8);
      m.material.color.copy(INK).lerp(NIGHTBLUE, Math.max(0, api.current.nightNow * 1.6 - 0.6));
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
