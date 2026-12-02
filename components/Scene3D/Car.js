import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Hit, useBake } from "./bake";

// The Arduino car as built, from the voice-test video: clear base, two wheels and a caster, yellow motors, 4 x AA
// and a 9 V, an L298N motor driver (red light), an Arduino Uno with an HC-05 (green light) and an HC-SR04 at the front.
// Batteries point at the viewer, as in the video. x: across, z: towards the batteries.
const Box = ({ s, p, c, r, m }) => (
  <mesh position={p} rotation={r || [0, 0, 0]} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.6} {...m} />
  </mesh>
);
const Rod = ({ a, h, p, c, r, m, n = 24 }) => (
  <mesh position={p} rotation={r || [0, 0, 0]} castShadow>
    <cylinderGeometry args={[a, a, h, n]} />
    <meshStandardMaterial color={c} roughness={0.55} {...m} />
  </mesh>
);
const X = [0, 0, Math.PI / 2];
const Z = [Math.PI / 2, 0, 0];

const Wire = ({ pts, c }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), 18, 0.013, 5), [pts]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color={c} roughness={0.5} />
    </mesh>
  );
};
const WIRES = [
  ["#1c1c1f", [[-0.2, 0.74, 0.25], [-0.5, 1.15, -0.1], [-0.35, 1.1, -0.6], [0.05, 0.75, -0.75]]],
  ["#2f9e4a", [[-0.1, 0.74, 0.22], [-0.2, 1.3, -0.1], [0.3, 1.25, -0.5], [0.45, 0.75, -0.75]]],
  ["#e8e8ea", [[0.1, 0.74, 0.22], [0.5, 1.3, -0.1], [0.75, 1.1, -0.5], [0.55, 0.75, -0.95]]],
  ["#d9822b", [[0.2, 0.74, 0.25], [0.1, 1.5, -0.3], [-0.2, 1.45, -0.8], [-0.1, 0.8, -1.15]]],
  ["#c62828", [[0.3, 0.7, 0.3], [0.65, 0.95, 0.35], [0.55, 0.8, 0.6], [0.4, 0.62, 0.75]]],
  ["#1c1c1f", [[-0.3, 0.7, 0.3], [-0.65, 0.95, 0.4], [-0.62, 0.8, 0.6], [-0.55, 0.66, 0.78]]],
  ["#1c1c1f", [[0.35, 0.66, 0.1], [0.8, 0.8, 0.1], [0.75, 0.4, 0.25]]],
  ["#c62828", [[-0.35, 0.66, 0.1], [-0.8, 0.8, 0.1], [-0.75, 0.4, 0.25]]],
  ["#2f5fd0", [[-0.45, 0.72, -0.7], [-0.6, 1.2, -0.9], [-0.1, 1.15, -1.2], [0.2, 0.72, -1.2]]],
  ["#1c1c1f", [[-0.5, 0.72, -0.5], [-0.95, 1.1, -0.8], [-0.6, 1.2, -1.2], [-0.15, 0.72, -1.22]]],
];

const Car = ({ live, hot }) => {
  const g = useRef();
  const left = useRef();
  const right = useRef();
  const lamp = useRef();
  const plate = useMemo(() => {
    // the laser-cut base: straight sides, rounded ends
    const q = new THREE.Shape();
    q.moveTo(-0.68, -1.25).quadraticCurveTo(0, -1.62, 0.68, -1.25).lineTo(0.68, -0.45).lineTo(0.78, 0.55).lineTo(0.72, 1.12);
    q.quadraticCurveTo(0, 1.5, -0.72, 1.12).lineTo(-0.78, 0.55).lineTo(-0.68, -0.45).closePath();
    return new THREE.ExtrudeGeometry(q, { depth: 0.04, bevelEnabled: false, curveSegments: 20 });
  }, []);
  const spin = useRef(0);
  useBake(left);
  useBake(right);
  useBake(g);

  // it turns on the spot towards the pointer, wheels turning against each other, as it does on a voice command
  useFrame(({ pointer, clock }, dt) => {
    if (!live) return;
    const was = g.current.rotation.y;
    const to = -0.45 + pointer.x * 0.9 + (hot ? Math.sin(clock.elapsedTime * 2.2) * 0.35 : 0);
    g.current.rotation.y += (to - was) * Math.min(1, dt * 3.5);
    spin.current += (g.current.rotation.y - was) * 2.2;
    left.current.rotation.x = spin.current;
    right.current.rotation.x = -spin.current;
    lamp.current.emissiveIntensity = 2 + Math.sin(clock.elapsedTime * 5) * 0.8;
  });

  return (
    <group ref={g} rotation={[0, -0.45, 0]} scale={0.92}>
      <Hit s={[2.3, 1.1, 3]} p={[0, 0.6, -0.05]} />
      <mesh raycast={() => null} geometry={plate} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.5, 0]} castShadow>
        <meshStandardMaterial color="#dfe7ef" transparent opacity={0.5} roughness={0.12} side={THREE.DoubleSide} />
      </mesh>

      {/* wheels: black tyre, yellow hub with spokes */}
      {[[-1.02, left], [1.02, right]].map(([x, ref]) => (
        <group key={x} ref={ref} userData={{ keep: true }} position={[x, 0.48, 0.3]}>
          <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.39, 0.1, 10, 28]} />
            <meshStandardMaterial color="#19191b" roughness={0.9} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.29, 0.045, 10, 36]} />
            <meshStandardMaterial color="#f2c21a" roughness={0.5} />
          </mesh>
          <Rod a={0.38} h={0.2} p={[0, 0, 0]} c="#19191b" r={X} n={40} m={{ roughness: 0.95 }} />
          <Rod a={0.09} h={0.25} p={[0, 0, 0]} c="#f2c21a" r={X} />
          {Array.from({ length: 6 }, (_, i) => (
            <Box key={i} s={[0.23, 0.07, 0.56]} p={[0, 0, 0]} c="#f2c21a" r={[(i * Math.PI) / 6, 0, 0]} />
          ))}
        </group>
      ))}
      {/* motors under the base */}
      {[-1, 1].map((k) => (
        <group key={k}>
          <Box s={[0.26, 0.3, 0.85]} p={[k * 0.68, 0.34, 0.1]} c="#f2c21a" />
          <Rod a={0.12} h={0.4} p={[k * 0.68, 0.34, -0.5]} c="#b9bcc4" r={Z} m={{ metalness: 0.7, roughness: 0.35 }} />
          <Rod a={0.035} h={0.4} p={[k * 0.85, 0.46, 0.3]} c="#f5f5f5" r={X} />
        </group>
      ))}
      {/* caster */}
      <Rod a={0.12} h={0.12} p={[0, 0.4, -1.2]} c="#b9bcc4" m={{ metalness: 0.6, roughness: 0.4 }} />
      <Rod a={0.17} h={0.09} p={[0, 0.17, -1.2]} c="#19191b" r={X} />
      <Box s={[0.16, 0.22, 0.12]} p={[0, 0.28, -1.2]} c="#b9bcc4" m={{ metalness: 0.6, roughness: 0.4 }} />

      {/* 4 x AA in a black holder */}
      <Box s={[0.86, 0.1, 0.84]} p={[0.22, 0.56, 0.92]} c="#141416" />
      {[-0.45, 0.89].map((x) => (
        <Box key={x} s={[0.04, 0.26, 0.84]} p={[x === 0.89 ? 0.65 : -0.21, 0.63, 0.92]} c="#141416" />
      ))}
      {[0.5, 1.34].map((z) => (
        <Box key={z} s={[0.9, 0.26, 0.04]} p={[0.22, 0.63, z]} c="#141416" />
      ))}
      {[0, 1, 2, 3].map((i) => {
        const x = -0.085 + i * 0.205;
        const up = i % 2 ? 1 : -1;
        return (
          <group key={i} position={[x, 0.71, 0.92]}>
            <Rod a={0.097} h={0.5} p={[0, 0, 0.1 * up]} c={i < 2 ? "#e88a1c" : "#e9e6df"} r={Z} m={{ metalness: 0.25, roughness: 0.4 }} />
            <Rod a={0.097} h={0.2} p={[0, 0, -0.25 * up]} c={i < 2 ? "#33302e" : "#e88a1c"} r={Z} m={{ roughness: 0.4 }} />
            <Rod a={0.035} h={0.05} p={[0, 0, 0.375 * up]} c="#c9ccd2" r={Z} m={{ metalness: 0.8, roughness: 0.3 }} />
          </group>
        );
      })}
      {/* 9 V, blue with a yellow top, lying slightly turned */}
      <group position={[-0.52, 0.64, 0.92]} rotation={[0, -0.16, 0]}>
        <Box s={[0.34, 0.24, 0.48]} p={[0, 0, 0.12]} c="#2d3fa8" m={{ roughness: 0.35 }} />
        <Box s={[0.342, 0.242, 0.2]} p={[0, 0, -0.22]} c="#f2c21a" m={{ roughness: 0.35 }} />
        <Rod a={0.05} h={0.06} p={[-0.08, 0, -0.34]} c="#c9ccd2" r={Z} m={{ metalness: 0.8, roughness: 0.3 }} />
        <Rod a={0.05} h={0.06} p={[0.08, 0, -0.34]} c="#c9ccd2" r={Z} m={{ metalness: 0.8, roughness: 0.3 }} />
      </group>

      {/* L298N motor driver: red board, black heat sink, blue terminals, red light */}
      <Box s={[0.72, 0.04, 0.68]} p={[0, 0.6, 0.08]} c="#b3161b" />
      <Box s={[0.4, 0.36, 0.1]} p={[0, 0.79, -0.1]} c="#141416" />
      {[-0.16, -0.08, 0, 0.08, 0.16].map((x) => (
        <Box key={x} s={[0.025, 0.36, 0.14]} p={[x, 0.79, -0.2]} c="#1f1f22" />
      ))}
      {[-0.3, 0.3].map((x) => (
        <Box key={x} s={[0.12, 0.14, 0.2]} p={[x, 0.69, 0.1]} c="#2f5fd0" />
      ))}
      <Box s={[0.3, 0.14, 0.12]} p={[-0.1, 0.69, 0.34]} c="#2f5fd0" />
      <Rod a={0.07} h={0.18} p={[0.22, 0.7, 0.3]} c="#26262a" />
      <mesh userData={{ keep: true }} position={[0.02, 0.67, 0.2]}>
        <sphereGeometry args={[0.05, 16, 12]} />
        <meshStandardMaterial ref={lamp} color="#ff2a2a" emissive="#ff1a1a" emissiveIntensity={2} toneMapped={false} />
      </mesh>

      {/* Arduino Uno */}
      <Box s={[0.72, 0.04, 0.92]} p={[0.3, 0.6, -0.8]} c="#0c7480" />
      <Box s={[0.22, 0.17, 0.24]} p={[0.42, 0.7, -1.2]} c="#c9ccd2" m={{ metalness: 0.75, roughness: 0.3 }} />
      <Box s={[0.16, 0.15, 0.24]} p={[0.06, 0.69, -1.18]} c="#141416" />
      <Box s={[0.06, 0.1, 0.72]} p={[0.62, 0.67, -0.76]} c="#141416" />
      <Box s={[0.06, 0.1, 0.6]} p={[-0.02, 0.67, -0.72]} c="#141416" />
      <Box s={[0.11, 0.07, 0.44]} p={[0.2, 0.65, -0.65]} c="#202024" />
      {/* HC-05 on its small board, green light */}
      <Box s={[0.28, 0.03, 0.6]} p={[0.4, 0.98, -0.72]} c="#1d8a3a" r={[0.25, 0.1, 0]} />
      <Box s={[0.2, 0.04, 0.3]} p={[0.41, 1.02, -0.82]} c="#14602a" r={[0.25, 0.1, 0]} />
      <mesh userData={{ keep: true }} position={[0.36, 1.0, -0.5]}>
        <sphereGeometry args={[0.04, 14, 10]} />
        <meshStandardMaterial color="#3dff6a" emissive="#1dff4d" emissiveIntensity={2.4} toneMapped={false} />
      </mesh>
      {/* white breadboard */}
      <Box s={[0.5, 0.09, 0.6]} p={[-0.42, 0.63, -0.68]} c="#f1f1ee" r={[0, 0.06, 0]} />
      <Box s={[0.4, 0.092, 0.02]} p={[-0.42, 0.632, -0.68]} c="#cfcfca" r={[0, 0.06, 0]} />
      {/* HC-SR04 distance sensor at the front */}
      <Box s={[0.62, 0.3, 0.03]} p={[0, 0.72, -1.42]} c="#2456b8" />
      {[-0.17, 0.17].map((x) => (
        <Rod key={x} a={0.115} h={0.16} p={[x, 0.73, -1.5]} c="#c9ccd2" r={Z} m={{ metalness: 0.7, roughness: 0.35 }} />
      ))}
      {WIRES.map(([c, pts], i) => (
        <Wire key={i} c={c} pts={pts} />
      ))}
    </group>
  );
};

export default Car;
