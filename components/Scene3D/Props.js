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

// Teigetje & Woelrat: a folded knit with the woven label that closes their site sewn on it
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
      const band = [0, 0, 0, 1, 1, 2, 3, 2, 1, 1, 0, 0][Math.floor((r / 47) * 12) % 12];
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
    return t;
  }, []);
  const [lx, label] = useMemo(() => canvasTex(720, 410), []);
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=EB+Garamond:wght@500&display=swap&text=KnitedArTgjWolamsx%26%C2%AE%20";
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
    l.onload = () => document.fonts.load('500 78px "EB Garamond"', "Knit").then(paint, paint);
    document.head.appendChild(l);
    paint();
    return () => l.remove();
  }, [lx, label, invalidate]);
  const W = 2.7;
  const cloth = useMemo(() => {
    // the knit seen from the side: up the back, over the top in two soft folds, down the front
    const side = new THREE.CatmullRomCurve3([[-0.95, 0.02], [-1.0, 0.55], [-0.86, 1.05], [-0.4, 1.2], [0.15, 1.16], [0.62, 1.12], [0.92, 0.9], [0.96, 0.5], [1.0, 0.16], [1.18, 0.03], [1.5, 0.025]].map(([z, y]) => new THREE.Vector3(0, y, z)));
    const g = new THREE.PlaneGeometry(1, 1, 40, 72);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i);
      const k = 1 - uv.getY(i);
      side.getPointAt(k, v);
      const e = Math.abs(u - 0.5) * 2;
      const soft = Math.max(0, e - 0.86) / 0.14;
      const wave = Math.sin(u * 9 + k * 5) * 0.022 + Math.sin(u * 4.2 - k * 7) * 0.03;
      p.setXYZ(i, (u - 0.5) * W, Math.max(0.015, v.y * (1 - soft * soft * 0.12) + (v.y > 0.1 ? wave : 0)), v.z + (v.y > 0.1 ? wave * 1.2 : wave * 2));
      uv.setXY(i, u * 2.2, uv.getY(i) * 1.0);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const ends = useMemo(() => {
    const q = new THREE.Shape();
    q.moveTo(-0.8, 0.02).lineTo(-0.82, 0.55).quadraticCurveTo(-0.74, 0.98, -0.3, 1.0).lineTo(0.4, 0.95).quadraticCurveTo(0.74, 0.85, 0.76, 0.45).lineTo(0.78, 0.02).closePath();
    return new THREE.ExtrudeGeometry(q, { depth: W - 0.2, bevelEnabled: false }).rotateY(-Math.PI / 2).translate((W - 0.2) / 2, 0, 0);
  }, []);
  useFrame((_, dt) => {
    // pointed at, the label lifts off the knit along its sewn edge
    lab.current.rotation.x = ease(lab.current.rotation.x, hot && live ? -0.5 : -0.06, dt, 6);
  });
  return (
    <>
      <mesh geometry={cloth} castShadow receiveShadow>
        <meshStandardMaterial map={knit} bumpMap={knit} bumpScale={2} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={ends} castShadow raycast={() => null}>
        <meshStandardMaterial color="#1313b8" roughness={1} />
      </mesh>
      <group ref={lab} position={[0, 0.98, 1.0]}>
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

// Collective Decision Making in Shared Spaces: the light switch of the room
const PLATE_W = 1.25;
const PLATE_H = 1.75;
export const Switch = ({ live, hot, api }) => {
  const rocker = useRef();
  const led = useRef();
  const plate = useMemo(() => new THREE.ExtrudeGeometry(roundRect(PLATE_W, PLATE_H, 0.1), { depth: 0.06, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 12 }), []);
  const slot = useMemo(() => new THREE.ExtrudeGeometry(roundRect(0.7, 1.06, 0.08), { depth: 0.02, bevelEnabled: false, curveSegments: 10 }), []);
  const key = useMemo(() => new THREE.ExtrudeGeometry(roundRect(0.6, 0.96, 0.07), { depth: 0.04, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 4, curveSegments: 10 }), []);
  // the printed front: a fine brushed grain, and on / off in the site's mono type
  const print = useMemo(() => {
    const [x, t] = canvasTex(500, 700);
    x.clearRect(0, 0, 500, 700);
    for (let y = 0; y < 700; y += 2) {
      x.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "40,42,52"},${0.03 + Math.random() * 0.05})`;
      x.fillRect(0, y, 500, 1);
    }
    x.fillStyle = "#0e0e10";
    x.font = '500 34px "JetBrains Mono", ui-monospace, monospace';
    x.textAlign = "center";
    x.fillText("on", 250, 82);
    x.fillText("off", 250, 642);
    t.needsUpdate = true;
    return t;
  }, []);
  const dark = useMemo(() => new THREE.Color("#0d0d8a"), []);
  const glow = useMemo(() => new THREE.Color("#c9ccff"), []);
  useFrame((_, dt) => {
    const off = api.current.night > 0.5;
    const d = live ? dt : 1;
    rocker.current.rotation.x = ease(rocker.current.rotation.x, (off ? -1 : 1) * 0.075 * (hot ? 0.6 : 1), d, 18);
    // a small night light under the rocker, so the switch can be found in the dark
    led.current.color.lerpColors(dark, glow, Math.min(1, Math.max(0, (api.current.nightNow - 0.4) * 2.5)));
  });
  return (
    <group position={[0, 2.05, 0]}>
      <mesh geometry={plate} castShadow receiveShadow>
        <meshStandardMaterial color="#cdd0d8" roughness={0.38} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.0865]} raycast={() => null}>
        <planeGeometry args={[PLATE_W, PLATE_H]} />
        <meshStandardMaterial map={print} transparent roughness={0.38} metalness={0.25} depthWrite={false} />
      </mesh>
      <mesh geometry={slot} position={[0, 0.03, 0.08]}>
        <meshStandardMaterial color="#0e0e10" roughness={0.8} />
      </mesh>
      <group ref={rocker} position={[0, 0.03, 0.125]}>
        <mesh geometry={key} castShadow>
          <meshStandardMaterial color="#1a1aff" roughness={0.42} />
        </mesh>
        <mesh position={[0, -0.36, 0.088]}>
          <circleGeometry args={[0.03, 20]} />
          <meshBasicMaterial ref={led} color="#3a3a44" toneMapped={false} />
        </mesh>
      </group>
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
