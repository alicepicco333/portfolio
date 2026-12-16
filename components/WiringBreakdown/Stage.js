import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MODELS, Chassis, Glove } from "./models";
import s from "./wiring.module.css";

// The exploded view. Loaded only when the section comes near the viewport (see index.js); renders on demand: a frame
// is drawn when something changes (explode, a pick, the camera easing, a signal travelling) and never off screen.

const PI = Math.PI;
// where each part sits, put together (a) and taken apart (e): x, y, z, turn; inside its cluster
const LAYOUT = {
  uno: { a: [0.5, 0.95, -0.85, PI], e: [0.7, 3.1, -0.85, PI] },
  bb: { a: [-0.75, 0.92, -1.4, 0], e: [-1.0, 3.55, -2.45, 0] },
  hc05: { a: [-0.8, 0.95, -0.55, 0], e: [-1.15, 4.45, -0.45, 0] },
  hcsr04: { a: [0, 1.36, -2.08, 0], e: [0.1, 2.35, -3.85, 0] },
  l298n: { a: [-0.6, 0.95, 0.55, 0], e: [-0.8, 2.55, 1.35, 0] },
  aa: { a: [0, 0.92, 1.58, PI], e: [0.1, 1.75, 3.35, PI] },
  nine: { a: [0.85, 0.92, 0.45, PI], e: [1.55, 1.85, 1.7, PI] },
  motorL: { a: [-1.08, 0.65, 0.6, 0], e: [-2.7, 0.65, 0.6, 0] },
  motorR: { a: [1.08, 0.65, 0.6, 0], e: [2.7, 0.65, 0.6, 0] },
  fsr: { a: [0, 0.37, -0.15, 0], e: [0, 1.6, -0.15, 0] },
  gbb: { a: [2.05, 0, 1.25, 0], e: [2.45, 1.0, 1.85, 0] },
  guno: { a: [2.35, 0, -0.55, -PI / 2], e: [2.95, 2.0, -0.9, -PI / 2] },
  laptop: { a: [0, 0, 0, 0], e: [0, 0, 0, 0] },
};
// the clusters: glove on the left, laptop behind, rover on the right (the order a squeeze travels), the rover side on
// so its parts spread across the view; on a narrow screen they stand one behind the other instead
const CLUSTERS = {
  wide: { glove: [[-4.1, 0, 2.7], 0.45], hub: [[-1.5, 0, -2.5], 0.2], rover: [[2.5, 0, 0.4], 2.2] },
  narrow: { glove: [[-0.9, 0, 5.6], 0.2], hub: [[0.3, 0, -5.2], 0], rover: [[0.4, 0, 0.2], 2.2] },
};
const ORDER = ["motorL", "motorR", "aa", "nine", "l298n", "hcsr04", "uno", "bb", "hc05", "fsr", "gbb", "guno", "laptop"];

export const ROLE_COLORS = {
  light: { power: "#d42a1e", ground: "#141416", signal: "#1a1aff", serial: "#e07b00", motor: "#e6b400" },
  dark: { power: "#ef4134", ground: "#9a9aa6", signal: "#5c5cff", serial: "#f08c1a", motor: "#f2c21a" },
};

const smooth = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const keyOf = (c) => `${c.from}>${c.to}`;

// Many small plain meshes under a part become one mesh with vertex colours; pictures, see-through and
// userData.keep meshes stay as they are. Returns every material left, so the part can be faded as one.
const bake = (root) => {
  root.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const m = new THREE.Matrix4();
  const list = [];
  const hidden = [];
  const kept = [];
  const walk = (o) => {
    if (o !== root && o.userData.keep) {
      o.traverse((k) => k.material && kept.push(k.material));
      return;
    }
    if (o.isMesh && !o.isInstancedMesh && o.material.isMeshStandardMaterial && !o.material.map && !o.material.transparent) {
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld));
      const n = g.attributes.position.count;
      const c = o.material.color;
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      g.setAttribute("color", new THREE.BufferAttribute(a, 3));
      g.deleteAttribute("uv");
      list.push(g);
      hidden.push(o);
    } else if (o.material) kept.push(o.material);
    o.children.forEach(walk);
  };
  walk(root);
  let mesh = null;
  if (list.length) {
    const geo = mergeGeometries(list);
    list.forEach((g) => g.dispose());
    hidden.forEach((o) => {
      o.visible = false;
      o.raycast = () => null;
    });
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.12 }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.raycast = () => null;
    root.add(mesh);
  }
  const mats = [...new Set([...(mesh ? [mesh.material] : []), ...kept])];
  mats.forEach((mt) => {
    mt.userData.base = mt.userData.base ?? (mt.transparent ? mt.opacity : 1);
    mt.transparent = true;
    mt.needsUpdate = true;
  });
  return {
    mats,
    undo() {
      if (mesh) {
        root.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      hidden.forEach((o) => {
        o.visible = true;
        delete o.raycast;
      });
    },
  };
};
const fade = (mats, v) =>
  mats.forEach((mt) => {
    mt.opacity = mt.userData.base * v;
    mt.depthWrite = v > 0.99 && mt.userData.base > 0.99;
  });
// faded parts and wires cast no shadow, so the ground shows only what is in focus
const shade = (root, on) => root?.traverse((o) => o.isMesh && o.material && !o.material.isShadowMaterial && (o.castShadow = on));

// corner brackets around a picked part, in ink (bone in the dark theme), like the corners of a drawing's frame
const Brackets = ({ size, centre, color }) => {
  const geo = useMemo(() => {
    const [w, h, d] = size.map((v) => v / 2 + 0.06);
    const k = Math.min(w, h, d) * 0.5 + 0.05;
    const pts = [];
    [-1, 1].forEach((sx) =>
      [-1, 1].forEach((sy) =>
        [-1, 1].forEach((sz) => {
          const c = [sx * w, sy * h, sz * d];
          pts.push(...c, c[0] - sx * k, c[1], c[2]);
          pts.push(...c, c[0], c[1] - sy * k, c[2]);
          pts.push(...c, c[0], c[1], c[2] - sz * k);
        })
      )
    );
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [size]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <lineSegments geometry={geo} position={centre} raycast={() => null}>
      <lineBasicMaterial color={color} toneMapped={false} />
    </lineSegments>
  );
};

const Part = ({ id, api, onHover, onPick, framed, ink, dark }) => {
  const outer = useRef();
  const inner = useRef();
  const { Model, hit } = MODELS[id];
  useLayoutEffect(() => {
    api.current.groups[id] = outer.current;
    const b = bake(inner.current);
    api.current.mats[id] = b.mats;
    api.current.fadeDirty = true;
    return () => {
      b.undo();
      delete api.current.mats[id];
    };
  }, [id, api]);
  return (
    <group ref={outer}>
      <group ref={inner}>
        <Model dark={dark} />
      </group>
      <mesh
        position={hit[1]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(id);
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          if (!api.current.dragged) onPick(id);
        }}
      >
        <boxGeometry args={hit[0]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} visible={false} />
      </mesh>
      {framed && <Brackets size={hit[0]} centre={hit[1]} color={ink} />}
    </group>
  );
};

const Context = ({ id, api, children }) => {
  const inner = useRef();
  useLayoutEffect(() => {
    const b = bake(inner.current);
    api.current.ctx[id] = b.mats;
    api.current.ctxRoots = { ...api.current.ctxRoots, [id]: inner.current };
    api.current.fadeDirty = true;
    return () => {
      b.undo();
      delete api.current.ctx[id];
    };
  }, [id, api]);
  return <group ref={inner}>{children}</group>;
};

// one jumper (or cable): a tube along a curve that leaves each pin the way the pin points, with the plastic housings
const RADIO_LIFT = (dist) => 1.2 + dist * 0.06; // how high the Bluetooth link arcs
const HOUSING = { plug: [0.052, 0.052, 0.28], usb: [0.17, 0.1, 0.34] };
const HOUSING_COLOR = { plug: new THREE.Color("#141416"), usb: new THREE.Color("#3a3a40") };
const Z_AXIS = new THREE.Vector3(0, 0, 1);
// Each jumper is one mesh: a tube plus the housings at its ends, coloured per vertex, in buffers that are made once and
// rewritten in place when the parts move (no new geometry per frame).
const SEG = 40;
const RAD = 6;
const RING = RAD + 1;
const RING_COS = Array.from({ length: RING }, (_, j) => Math.cos((j / RAD) * Math.PI * 2));
const RING_SIN = Array.from({ length: RING }, (_, j) => Math.sin((j / RAD) * Math.PI * 2));
const BOX = { plug: new THREE.BoxGeometry(...HOUSING.plug), usb: new THREE.BoxGeometry(...HOUSING.usb) };
const wireGeometry = (kinds) => {
  const tubeV = (SEG + 1) * RING;
  const total = tubeV + kinds.length * 24;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(total * 3), 3));
  const idx = [];
  for (let i = 0; i < SEG; i++)
    for (let j = 0; j < RAD; j++) {
      const a = i * RING + j;
      const b = (i + 1) * RING + j;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  kinds.forEach((k, h) => BOX[k].index.array.forEach((v) => idx.push(tubeV + h * 24 + v)));
  geo.setIndex(idx);
  return geo;
};
const paintWire = (w, color) => {
  const col = w.mesh.geometry.attributes.color;
  const tubeV = (SEG + 1) * RING;
  for (let i = 0; i < tubeV; i++) col.setXYZ(i, color.r, color.g, color.b);
  w.kinds.forEach((k, h) => {
    const c = HOUSING_COLOR[k];
    for (let i = 0; i < 24; i++) col.setXYZ(tubeV + h * 24 + i, c.r, c.g, c.b);
  });
  col.needsUpdate = true;
};
const makeWires = (conns) => {
  const group = new THREE.Group();
  const slots = {};
  const wires = conns.map((c) => {
    const ends = [c.from, c.to].map((ref) => {
      const [part, pin] = [ref.slice(0, ref.indexOf(".")), ref.slice(ref.indexOf(".") + 1)];
      const def = MODELS[part].pins[pin];
      const k = (slots[ref] = (slots[ref] ?? -1) + 1);
      const step = def.step || [0, 0, 0];
      const p = new THREE.Vector3(...def.p).add(new THREE.Vector3(...step).multiplyScalar(k));
      const kind = def.housing || (def.plug ? "plug" : null);
      return { part, pin, p, d: new THREE.Vector3(...def.d).normalize(), kind, w: new THREE.Vector3(), wd: new THREE.Vector3() };
    });
    // motor drive is thicker, so the role does not rest on colour alone
    const w = { c, id: keyOf(c), ends, curve: null, radius: ends.some((e) => e.kind === "usb") ? 0.045 : c.role === "motor" ? 0.04 : 0.026 };
    if (c.radio) {
      w.mat = new THREE.MeshStandardMaterial({ roughness: 0.45, transparent: true });
      w.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), w.mat, 44);
      w.mesh.frustumCulled = false;
      w.kinds = [];
    } else {
      w.kinds = ends.map((e) => e.kind).filter(Boolean);
      w.mat = new THREE.MeshStandardMaterial({ roughness: 0.45, transparent: true, vertexColors: true });
      w.mesh = new THREE.Mesh(wireGeometry(w.kinds), w.mat);
      w.mesh.castShadow = true;
      w.mesh.frustumCulled = false;
    }
    w.mesh.raycast = () => null;
    group.add(w.mesh);
    return w;
  });
  return { group, wires };
};
const tmpO = new THREE.Object3D();
const V = Array.from({ length: 8 }, () => new THREE.Vector3());
const Q = new THREE.Quaternion();
const pts = Array.from({ length: SEG + 1 }, () => new THREE.Vector3());
const updateWire = (w, groups) => {
  w.ends.forEach((e) => {
    const g = groups[e.part];
    e.w.copy(e.p);
    g.localToWorld(e.w);
    e.wd.copy(e.d).transformDirection(g.matrixWorld);
  });
  const [a, b] = w.ends;
  // a housing holds the first stretch of wire straight
  const p0 = a.w.clone().addScaledVector(a.wd, a.kind ? HOUSING[a.kind][2] : 0);
  const p3 = b.w.clone().addScaledVector(b.wd, b.kind ? HOUSING[b.kind][2] : 0);
  const dist = p0.distanceTo(p3);
  if (w.c.radio) {
    const lift = RADIO_LIFT(dist);
    w.curve = new THREE.CubicBezierCurve3(p0, p0.clone().add(new THREE.Vector3(0, lift, 0)), p3.clone().add(new THREE.Vector3(0, lift, 0)), p3);
    const n = w.mesh.count;
    for (let i = 0; i < n; i++) {
      tmpO.position.copy(w.curve.getPoint(i / (n - 1)));
      tmpO.updateMatrix();
      w.mesh.setMatrixAt(i, tmpO.matrix);
    }
    w.mesh.instanceMatrix.needsUpdate = true;
    return;
  }
  const k = Math.max(0.18, Math.min(1.5, dist * 0.42));
  w.curve = new THREE.CubicBezierCurve3(p0, p0.clone().addScaledVector(a.wd, k), p3.clone().addScaledVector(b.wd, k), p3);
  const pos = w.mesh.geometry.attributes.position;
  const nor = w.mesh.geometry.attributes.normal;
  const pa = pos.array;
  const na = nor.array;
  const r = w.radius;
  for (let i = 0; i <= SEG; i++) w.curve.getPoint(i / SEG, pts[i]);
  // rings around the curve, their frame carried along it (parallel transport), so the tube never twists
  const [t, n, bn, prev] = [V[0], V[1], V[2], V[3]];
  t.subVectors(pts[1], pts[0]).normalize();
  n.set(0, 1, 0);
  if (Math.abs(t.y) > 0.9) n.set(1, 0, 0);
  n.addScaledVector(t, -n.dot(t)).normalize();
  for (let i = 0; i <= SEG; i++) {
    prev.copy(t);
    if (i === 0) t.subVectors(pts[1], pts[0]);
    else if (i === SEG) t.subVectors(pts[SEG], pts[SEG - 1]);
    else t.subVectors(pts[i + 1], pts[i - 1]);
    t.normalize();
    n.addScaledVector(t, -n.dot(t)).normalize();
    bn.crossVectors(t, n);
    const P = pts[i];
    for (let j = 0; j <= RAD; j++) {
      const nx = n.x * RING_COS[j] + bn.x * RING_SIN[j];
      const ny = n.y * RING_COS[j] + bn.y * RING_SIN[j];
      const nz = n.z * RING_COS[j] + bn.z * RING_SIN[j];
      const o = (i * RING + j) * 3;
      na[o] = nx;
      na[o + 1] = ny;
      na[o + 2] = nz;
      pa[o] = P.x + nx * r;
      pa[o + 1] = P.y + ny * r;
      pa[o + 2] = P.z + nz * r;
    }
  }
  // the housings, from a box turned to the pin's direction
  let h = 0;
  const tubeV = (SEG + 1) * RING;
  w.ends.forEach((e) => {
    if (!e.kind) return;
    const box = BOX[e.kind];
    const bp = box.attributes.position;
    const bnrm = box.attributes.normal;
    Q.setFromUnitVectors(Z_AXIS, e.wd);
    const c = V[4].copy(e.w).addScaledVector(e.wd, HOUSING[e.kind][2] / 2);
    for (let i = 0; i < 24; i++) {
      const v = V[5].fromBufferAttribute(bp, i).applyQuaternion(Q).add(c);
      pos.setXYZ(tubeV + h * 24 + i, v.x, v.y, v.z);
      const m = V[6].fromBufferAttribute(bnrm, i).applyQuaternion(Q);
      nor.setXYZ(tubeV + h * 24 + i, m.x, m.y, m.z);
    }
    h++;
  });
  pos.needsUpdate = true;
  nor.needsUpdate = true;
};

// the camera: turned by the visitor, eased towards what is picked. It is aimed at the middle of the parts as seen from
// the current turn and tilt, at the nearest distance that keeps every corner of every part in view.
const fitPoints = (camera, pts, yaw, pitch) => {
  const cp = Math.cos(pitch);
  const back = new THREE.Vector3(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp); // target to camera
  const right = new THREE.Vector3(0, 1, 0).cross(back).normalize();
  const up = back.clone().cross(right).normalize();
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  pts.forEach((p) => {
    [p.dot(right), p.dot(up), p.dot(back)].forEach((v, i) => {
      lo[i] = Math.min(lo[i], v);
      hi[i] = Math.max(hi[i], v);
    });
  });
  const centre = right.clone().multiplyScalar((lo[0] + hi[0]) / 2).addScaledVector(up, (lo[1] + hi[1]) / 2).addScaledVector(back, (lo[2] + hi[2]) / 2);
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const th = tv * camera.aspect;
  let dist = 0;
  const c = new THREE.Vector3();
  pts.forEach((p) => {
    c.copy(p).sub(centre);
    const depth = c.dot(back);
    dist = Math.max(dist, Math.abs(c.dot(right)) / th + depth, Math.abs(c.dot(up)) / tv + depth);
  });
  return { centre, dist: dist * 1.08 + 0.6 };
};

const Driver = ({ api, motionOK, wiresRef, beadsRef, tags, frame, step, data }) => {
  const { camera, gl, invalidate, size } = useThree();
  const proj = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    api.current.invalidate = invalidate;
  }, [api, invalidate]);
  useEffect(() => {
    api.current.layoutDirty = true;
    invalidate();
  }, [size.width, size.height, api, invalidate]);

  useFrame((state, dtRaw) => {
    const A = api.current;
    const dt = Math.min(dtRaw, 0.05);
    let busy = false;
    // 1. taking apart / putting together: one clock, each part a little after the one before
    if (A.T !== A.Tto) {
      if (!motionOK) A.T = A.Tto;
      else {
        const dir = Math.sign(A.Tto - A.T);
        A.T = dir > 0 ? Math.min(A.Tto, A.T + dt / 1.25) : Math.max(A.Tto, A.T - dt / 1.25);
      }
      A.moved = true;
    }
    if (A.moved || A.layoutDirty) {
      const lay = CLUSTERS[A.narrow ? "narrow" : "wide"];
      Object.entries(A.clusters).forEach(([k, g]) => {
        if (!g) return;
        g.position.set(...lay[k][0]);
        g.rotation.y = lay[k][1];
      });
      ORDER.forEach((id, i) => {
        const g = A.groups[id];
        if (!g) return;
        const delay = i * 0.035;
        const t = smooth(clamp01((A.T - delay) / (1 - ORDER.length * 0.035)));
        const { a, e } = LAYOUT[id];
        g.position.set(lerp(a[0], e[0], t), lerp(a[1], e[1], t), lerp(a[2], e[2], t));
        g.rotation.y = lerp(a[3], e[3], t);
      });
      state.scene.updateMatrixWorld(true);
      wiresRef.current?.wires.forEach((w) => updateWire(w, A.groups));
      gl.shadowMap.needsUpdate = true;
      busy = A.T !== A.Tto;
      A.moved = false;
      A.layoutDirty = false;
      A.frameDirty = true;
    }
    if (A.fadeDirty) {
      A.applyFade?.();
      A.fadeDirty = false;
      gl.shadowMap.needsUpdate = true;
    }
    // 2. the camera: frame the parts that matter, at the pose they are heading to
    if (A.frameDirty) {
      const ids = frame.length ? frame : Object.keys(LAYOUT);
      // a point of a part, at the pose it is heading to
      const worldAt = (id, q) => {
        const { a, e } = LAYOUT[id];
        const p = A.Tto ? e : a;
        const cr = Math.cos(p[3]);
        const sr = Math.sin(p[3]);
        return A.groups[id].parent.localToWorld(new THREE.Vector3(p[0] + q[0] * cr + q[2] * sr, p[1] + q[1], p[2] - q[0] * sr + q[2] * cr));
      };
      const pts = [];
      ids.forEach((id) => {
        if (!A.groups[id]) return;
        const [hs, hc] = MODELS[id].hit;
        [-1, 1].forEach((x) => [-1, 1].forEach((y) => [-1, 1].forEach((z) => pts.push(worldAt(id, [hc[0] + (x * hs[0]) / 2, hc[1] + (y * hs[1]) / 2, hc[2] + (z * hs[2]) / 2])))));
      });
      // the glove and the chassis are not parts, but they are in the whole picture too (not when zoomed on a pick)
      const ctx = frame.length ? {} : { glove: [[2.0, 0.5, 4.2], [0.15, 0.2, -0.2]], rover: [[2.7, 0.9, 4.7], [0, 0.5, 0]] };
      Object.entries(ctx).forEach(([cl, [hs, hc]]) => {
        const g = A.clusters[cl];
        if (!g) return;
        [-1, 1].forEach((x) => [-1, 1].forEach((y) => [-1, 1].forEach((z) => pts.push(g.localToWorld(new THREE.Vector3(hc[0] + (x * hs[0]) / 2, hc[1] + (y * hs[1]) / 2, hc[2] + (z * hs[2]) / 2))))));
      });
      // the radio link arcs over both ends: keep its top in view
      if (ids.includes("laptop") && ids.includes("hc05") && A.groups.laptop && A.groups.hc05) {
        const p0 = worldAt("laptop", MODELS.laptop.pins.BT.p);
        const p3 = worldAt("hc05", MODELS.hc05.pins.BT.p);
        const top = p0.clone().lerp(p3, 0.5);
        top.y += 0.75 * RADIO_LIFT(p0.distanceTo(p3));
        pts.push(top);
      }
      if (pts.length) {
        const fit = fitPoints(camera, pts, A.yaw, A.pitch);
        A.want.target.copy(fit.centre);
        A.want.dist = frame.length ? Math.max(fit.dist, 7.5) : fit.dist; // a small part never fills the stage
      }
      A.frameDirty = false;
    }
    const k = motionOK && A.eased ? 1 - Math.exp(-dt * 6) : 1;
    A.target.lerp(A.want.target, k);
    A.dist = lerp(A.dist, A.want.dist, k);
    A.yawNow = lerp(A.yawNow, A.yaw, motionOK ? 1 - Math.exp(-dt * 14) : 1);
    A.pitchNow = lerp(A.pitchNow, A.pitch, motionOK ? 1 - Math.exp(-dt * 14) : 1);
    A.eased = true;
    const cp = Math.cos(A.pitchNow);
    camera.position.set(A.target.x + A.dist * Math.sin(A.yawNow) * cp, A.target.y + A.dist * Math.sin(A.pitchNow), A.target.z + A.dist * Math.cos(A.yawNow) * cp);
    camera.lookAt(A.target);
    if (A.target.distanceTo(A.want.target) > 0.005 || Math.abs(A.dist - A.want.dist) > 0.005 || Math.abs(A.yaw - A.yawNow) > 0.0005 || Math.abs(A.pitch - A.pitchNow) > 0.0005) busy = true;
    // 3. a signal travelling along the step's wires
    const beads = beadsRef.current;
    if (beads) {
      const st = step != null ? data.path[step] : null;
      const run = st && motionOK && A.stepAt != null ? (performance.now() - A.stepAt) / 1000 : null;
      const ws = st ? st.via.map((id) => wiresRef.current?.wires.find((w) => w.id === id)).filter(Boolean) : [];
      beads.children.forEach((b, i) => {
        const w = ws[i];
        if (!w || run == null || run > 1.35 || !w.curve) {
          b.visible = false;
          return;
        }
        b.visible = true;
        b.position.copy(w.curve.getPointAt(smooth(clamp01(run / 1.1))));
      });
      if (run != null && run <= 1.35) busy = true;
    }
    // 4. the name tag over the hovered or picked part, and the pin names at both ends of a hovered wire
    const place = (el, v) => {
      if (!el) return;
      proj.copy(v).project(camera);
      const on = proj.z < 1;
      el.style.transform = `translate(${((proj.x + 1) / 2) * size.width}px, ${((1 - proj.y) / 2) * size.height}px)`;
      el.style.visibility = on ? "visible" : "hidden";
    };
    const tagId = tags.part;
    if (tags.partEl.current) {
      const g = tagId && A.groups[tagId];
      if (g) {
        const [sz, c] = MODELS[tagId].hit;
        place(tags.partEl.current, g.localToWorld(new THREE.Vector3(c[0], c[1] + sz[1] / 2 + 0.12, c[2])));
      } else tags.partEl.current.style.visibility = "hidden";
    }
    const pw = tags.wire && wiresRef.current?.wires.find((w) => w.id === tags.wire);
    [tags.aEl, tags.bEl].forEach((r, i) => {
      if (!r.current) return;
      if (pw) place(r.current, pw.ends[i].w);
      else r.current.style.visibility = "hidden";
    });
    if (busy) invalidate();
  });
  return null;
};

// Before the first picture (as on the home page): once every part is baked, the graphics card prepares all their
// programs side by side, then takes the pictures one at a time. Done in the first frame instead, this held the page
// up for about a fifth of a second as the section came into view.
const Warm = ({ onReady }) => {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let gone = false;
    const nap = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      const t0 = performance.now();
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
        // programs are made one part at a time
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
      scene.traverse((o) => [].concat(o.material || []).forEach((m) => m.map?.image && maps.add(m.map)));
      for (const t of maps) {
        if (gone) return;
        gl.initTexture(t);
        await nap(0);
      }
      if (!gone) onReady();
    })().catch(() => !gone && onReady());
    return () => {
      gone = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
};

const Light = ({ dark }) => (
  <>
    <hemisphereLight args={["#ffffff", dark ? "#3a3a44" : "#b4b6c2", dark ? 1.5 : 1.9]} />
    <directionalLight
      position={[-6, 12, 8]}
      intensity={dark ? 1.9 : 2.1}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.03}
      shadow-camera-left={-11}
      shadow-camera-right={11}
      shadow-camera-top={10}
      shadow-camera-bottom={-10}
      shadow-camera-far={40}
    />
  </>
);

const Scene = ({ data, api, focus, framed, frame, dark, motionOK, onHover, onPick, step, tags, wireOpacity }) => {
  const wiresRef = useRef(null);
  const beadsRef = useRef(null);
  const colors = ROLE_COLORS[dark ? "dark" : "light"];
  const set = useMemo(() => makeWires(data.connections), [data.connections]);
  useEffect(() => {
    wiresRef.current = set;
    api.current.layoutDirty = true;
    api.current.invalidate?.();
    return () => {
      set.wires.forEach((w) => {
        w.mesh.geometry.dispose();
        w.mat.dispose();
      });
    };
  }, [set, api]);
  // colours by role, and the fade: what is picked stays solid, the rest steps back
  useEffect(() => {
    set.wires.forEach((w) => (w.c.radio ? w.mat.color.set(colors[w.c.role]) : paintWire(w, new THREE.Color(colors[w.c.role]))));
    api.current.invalidate?.();
  }, [set, colors, api]);
  useEffect(() => {
    api.current.applyFade = () => {
      const groupOf = Object.fromEntries(data.parts.map((p) => [p.id, p.group]));
      Object.entries(api.current.mats).forEach(([id, mats]) => {
        const on = !focus || focus.has(id);
        fade(mats, on ? 1 : 0.07);
        shade(api.current.groups[id], on);
      });
      Object.entries(api.current.ctx).forEach(([id, mats]) => {
        const live = !focus || [...focus].some((p) => groupOf[p] === id);
        fade(mats, live ? 1 : 0.07);
        shade(api.current.ctxRoots?.[id], live);
      });
      set.wires.forEach((w) => {
        const v = wireOpacity(w.id);
        w.mat.opacity = v;
        w.mat.depthWrite = v > 0.99;
        w.mesh.castShadow = !w.c.radio && v > 0.99;
      });
    };
    api.current.fadeDirty = true;
    api.current.invalidate?.();
  }, [focus, wireOpacity, set, data.parts, api]);
  useEffect(() => {
    api.current.frameDirty = true;
    api.current.invalidate?.();
  }, [frame, api]);

  return (
    <>
      <Light dark={dark} />
      <mesh rotation={[-PI / 2, 0, 0]} receiveShadow raycast={() => null}>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial opacity={dark ? 0.5 : 0.2} />
      </mesh>
      {["glove", "hub", "rover"].map((cl) => (
        <group
          key={cl}
          ref={(g) => {
            api.current.clusters[cl] = g;
          }}
        >
          {cl === "rover" && (
            <Context id="rover" api={api}>
              <Chassis />
            </Context>
          )}
          {cl === "glove" && (
            <Context id="glove" api={api}>
              <Glove />
            </Context>
          )}
          {data.parts
            .filter((p) => p.group === cl && MODELS[p.id])
            .map((p) => (
              <Part key={p.id} id={p.id} api={api} onHover={onHover} onPick={onPick} framed={framed.includes(p.id)} ink={dark ? "#d5d6db" : "#0e0e10"} dark={dark} />
            ))}
        </group>
      ))}
      <primitive object={set.group} />
      <group ref={beadsRef}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} visible={false} renderOrder={5} raycast={() => null}>
            <sphereGeometry args={[0.075, 14, 10]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        ))}
      </group>
      <Driver api={api} motionOK={motionOK} wiresRef={wiresRef} beadsRef={beadsRef} tags={tags} frame={frame} step={step} data={data} />
    </>
  );
};

export default function Stage({ data, selected, hover, step, run, exploded, pinHover, motionOK, dark, onPick, onHover, control, onFail }) {
  const wrap = useRef(null);
  const partEl = useRef(null);
  const aEl = useRef(null);
  const bEl = useRef(null);
  const [seen, setSeen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  // nothing is drawn until the programs are ready (see Warm)
  const [ready, setReady] = useState(false);
  const api = useRef(null);
  if (!api.current) {
    api.current = {
      groups: {},
      clusters: {},
      mats: {},
      ctx: {},
      T: motionOK ? 0 : exploded ? 1 : 0,
      Tto: motionOK ? 0 : exploded ? 1 : 0,
      yaw: 0,
      pitch: 0.5,
      yawNow: 0,
      pitchNow: 0.5,
      target: new THREE.Vector3(0, 1, 0),
      dist: 24,
      want: { target: new THREE.Vector3(0, 1, 0), dist: 24 },
      eased: false,
      moved: true,
      layoutDirty: true,
      frameDirty: true,
      fadeDirty: true,
      dragged: false,
      stepAt: null,
      started: false,
    };
  }
  const A = api.current;

  // narrow stage: clusters one behind the other, and a steeper look down
  useEffect(() => {
    const el = wrap.current;
    const ro = new ResizeObserver(([e]) => {
      const n = e.contentRect.width / Math.max(1, e.contentRect.height) < 1.05;
      setNarrow(n);
      A.narrow = n;
      A.pitch = n ? 0.72 : 0.5;
      A.layoutDirty = true;
      A.invalidate?.();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [A]);
  // draw only while on screen; the first time it is seen, the rover comes apart (if motion is on)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, []);
  // coming back into view, or ready for the first time: draw a frame (the camera may have been left mid-ease)
  useEffect(() => {
    if (!seen && !ready) return;
    A.frameDirty = true;
    A.layoutDirty = true;
    A.invalidate?.();
  }, [seen, ready, A]);
  useEffect(() => {
    if (!seen || A.started) return undefined;
    const t = setTimeout(() => {
      A.started = true;
      A.Tto = exploded ? 1 : 0;
      A.frameDirty = true;
      A.invalidate?.();
    }, motionOK ? 450 : 0);
    return () => clearTimeout(t);
  }, [seen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!A.started) return;
    A.Tto = exploded ? 1 : 0;
    A.frameDirty = true;
    A.invalidate?.();
  }, [exploded, A]);
  useEffect(() => {
    if (!motionOK) {
      A.T = A.Tto;
      A.moved = true;
    }
    A.invalidate?.();
  }, [motionOK, A]);
  useEffect(() => {
    A.stepAt = step != null ? performance.now() : null;
    A.invalidate?.();
  }, [step, run, A]);

  // the buttons under the stage turn and reset it
  useEffect(() => {
    if (!control) return;
    control.current = {
      turn(d) {
        A.yaw += d;
        A.invalidate?.();
      },
      tilt(d) {
        A.pitch = Math.max(0.12, Math.min(1.25, A.pitch + d));
        A.invalidate?.();
      },
      reset() {
        A.yaw = 0;
        A.pitch = A.narrow ? 0.72 : 0.5;
        A.frameDirty = true;
        A.invalidate?.();
      },
    };
  }, [control, A]);

  // drag to turn: sideways turns, up and down tilts (on touch only sideways, so the page still scrolls)
  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const start = { x: e.clientX, y: e.clientY, yaw: A.yaw, pitch: A.pitch };
    const touch = e.pointerType === "touch";
    A.dragged = false;
    const move = (ev) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) A.dragged = true;
      A.yaw = start.yaw - dx * 0.008;
      if (!touch) A.pitch = Math.max(0.12, Math.min(1.25, start.pitch + dy * 0.005));
      A.invalidate?.();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      setTimeout(() => (A.dragged = false), 0);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // what is in focus: a step's parts and wires, or the picked part with everything wired to it
  const { focus, framed, frame, wireOpacity } = useMemo(() => {
    const partOf = (ref) => ref.slice(0, ref.indexOf("."));
    if (step != null) {
      const st = data.path[step];
      const via = new Set(st.via);
      const ids = new Set(st.parts);
      data.connections.filter((c) => via.has(keyOf(c))).forEach((c) => [c.from, c.to].forEach((r) => ids.add(partOf(r))));
      return { focus: ids, framed: st.parts, frame: [...ids], wireOpacity: (id) => (via.has(id) ? 1 : 0.07) };
    }
    if (selected) {
      const mine = data.connections.filter((c) => partOf(c.from) === selected || partOf(c.to) === selected);
      const keys = new Set(mine.map(keyOf));
      const ids = new Set([selected]);
      mine.forEach((c) => [c.from, c.to].forEach((r) => ids.add(partOf(r))));
      return {
        focus: ids,
        framed: [selected],
        frame: [...ids],
        wireOpacity: (id) => (!keys.has(id) ? 0.07 : pinHover && pinHover !== id ? 0.3 : 1),
      };
    }
    return { focus: null, framed: [], frame: [], wireOpacity: () => 1 };
  }, [data, step, selected, pinHover]);

  const tagPart = hover || selected || (step != null ? data.path[step].parts[0] : null);
  const tagName = tagPart ? data.parts.find((p) => p.id === tagPart)?.short : "";
  const pw = pinHover ? data.connections.find((c) => keyOf(c) === pinHover) : null;
  const pinName = (ref) => {
    if (!ref) return "";
    const part = data.parts.find((p) => p.id === ref.slice(0, ref.indexOf(".")));
    const pin = part?.pins.find(([k]) => k === ref.slice(ref.indexOf(".") + 1));
    return pin ? pin[1] : "";
  };
  const tags = { part: tagPart, partEl, wire: pinHover, aEl, bEl };
  useEffect(() => {
    A.invalidate?.();
  }, [tagPart, pinHover, A]);

  return (
    <div ref={wrap} className={s.canvasWrap} onPointerDown={onPointerDown}>
      <Canvas
        aria-hidden="true"
        shadows
        flat
        dpr={[1, 1.75]}
        frameloop={ready ? "demand" : "never"}
        camera={{ fov: 30, position: [0, 8, 24], near: 0.1, far: 120 }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        style={{ touchAction: "pan-y" }}
        onCreated={({ gl }) => {
          // asking for errors makes the page wait for every program
          gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
          gl.shadowMap.autoUpdate = false;
          gl.shadowMap.needsUpdate = true;
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            onFail?.();
          });
        }}
        onPointerMissed={() => onHover(null)}
      >
        <Scene
          data={data}
          api={api}
          focus={focus}
          framed={framed}
          frame={frame}
          dark={dark}
          motionOK={motionOK}
          onHover={onHover}
          onPick={onPick}
          step={step}
          tags={tags}
          wireOpacity={wireOpacity}
          narrow={narrow}
        />
        {!ready && <Warm onReady={() => setReady(true)} />}
      </Canvas>
      <span ref={partEl} className={s.tag} aria-hidden="true">
        {tagName}
      </span>
      <span ref={aEl} className={`${s.tag} ${s.pinTag}`} aria-hidden="true">
        {pw ? pinName(pw.from) : ""}
      </span>
      <span ref={bEl} className={`${s.tag} ${s.pinTag}`} aria-hidden="true">
        {pw ? pinName(pw.to) : ""}
      </span>
    </div>
  );
}
