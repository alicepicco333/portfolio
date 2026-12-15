import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

// The parts of Junior and the glove, low-poly and at their real size: 1 unit = 50 mm. Colours follow the homepage
// car (components/Scene3D/Car.js). Each model has its pins as anchors (position, the way a wire leaves it, and
// "plug" when a jumper's plastic housing sits on it) and an unseen box to point at.
// Pin positions and names come from the team's wiring diagram and firmware (see data/portfolio.json → wiring).

const MM = 0.02;
const X = [0, 0, Math.PI / 2];
const Z = [Math.PI / 2, 0, 0];

export const Box = ({ s, p, c, r, m }) => (
  <mesh position={p} rotation={r || [0, 0, 0]} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.6} {...m} />
  </mesh>
);
export const Rod = ({ a, b, h, p, c, r, m, n = 20 }) => (
  <mesh position={p} rotation={r || [0, 0, 0]} castShadow receiveShadow>
    <cylinderGeometry args={[a, b ?? a, h, n]} />
    <meshStandardMaterial color={c} roughness={0.55} {...m} />
  </mesh>
);
const METAL = { metalness: 0.7, roughness: 0.32 };
const GOLD = "#c8a24a"; // only the resistor tolerance band: the colour code is the value
const PIN = "#a8abb4"; // header pins, neutral so they do not read as a wire colour
// parts are neutral (dark boards, grey motors and cells, a bone breadboard); colour belongs to the wires
const BOARD = "#4c4c54"; // dark enough on the grey page, still visible on the dark one
const BOARD_DARK = "#404047";
const MID = "#8a8d96";

/* ---------------- Arduino Uno ---------------- */
// x along the board (USB and power jack at -x), z across (digital header at -z). From the board's drawing, in mm.
const ux = (x) => (x - 34.3) * MM;
const uz = (y) => -(y - 26.7) * MM;
const PCB = 0.032;
const HDR = 0.17;
const DIG = { D2: 58.4, D3: 55.9, D5: 50.8, D6: 48.3, D7: 45.7, D8: 41.7, D9: 39.1, D10: 36.6, D11: 34.0, D12: 31.5, GND3: 26.4 };
const POW = { "5V": 35.6, GND1: 38.1, GND2: 40.6 };
const headerPin = (x, y) => ({ p: [ux(x), PCB + HDR, uz(y)], d: [0, 1, 0], plug: true });
const unoPins = () => {
  const pins = {};
  Object.entries(DIG).forEach(([k, x]) => (pins[k] = headerPin(x, 50.8)));
  Object.entries(POW).forEach(([k, x]) => (pins[k] = headerPin(x, 2.5)));
  pins.A0 = headerPin(50.8, 2.5);
  pins.GND = pins.GND1;
  pins["JACK+"] = { p: [ux(-1.8), PCB + 0.11, uz(7.6) - 0.035], d: [-1, 0, 0] };
  pins["JACK-"] = { p: [ux(-1.8), PCB + 0.11, uz(7.6) + 0.035], d: [-1, 0, 0] };
  pins.USB = { p: [ux(-6.3), PCB + 0.11, uz(38.1)], d: [-1, 0, 0], housing: "usb" };
  return pins;
};
const Strip = ({ from, to, y }) => {
  const n = Math.round((to - from) / 2.54) + 1;
  return <Box s={[n * 2.54 * MM, HDR, 0.05]} p={[ux((from + to) / 2), PCB + HDR / 2, uz(y)]} c="#141416" />;
};
const Uno = () => (
  <group>
    <Box s={[1.372, PCB, 1.068]} p={[0, PCB / 2, 0]} c={BOARD} m={{ roughness: 0.5 }} />
    <Strip from={45.7} to={63.5} y={50.8} />
    <Strip from={18.8} to={41.7} y={50.8} />
    <Strip from={25.4} to={43.2} y={2.5} />
    <Strip from={50.8} to={63.5} y={2.5} />
    {/* USB-B and the power jack, both over the board's edge */}
    <Box s={[0.32, 0.22, 0.24]} p={[ux(1.8), PCB + 0.11, uz(38.1)]} c="#c9ccd2" m={METAL} />
    <Box s={[0.28, 0.22, 0.18]} p={[ux(5.2), PCB + 0.11, uz(7.6)]} c="#141416" />
    <Rod a={0.05} h={0.02} p={[ux(-1.9), PCB + 0.11, uz(7.6)]} r={X} c="#2a2a2e" />
    {/* the ATmega328 in its socket, the USB chip, the crystal, the reset button, the regulator's capacitors */}
    <Box s={[0.74, 0.05, 0.2]} p={[ux(45), PCB + 0.025, uz(13)]} c="#26262a" />
    <Box s={[0.7, 0.07, 0.15]} p={[ux(45), PCB + 0.07, uz(13)]} c="#141416" />
    <Box s={[0.14, 0.03, 0.14]} p={[ux(17), PCB + 0.015, uz(36)]} c="#141416" />
    <Box s={[0.13, 0.06, 0.05]} p={[ux(26), PCB + 0.03, uz(29)]} c="#c9ccd2" m={METAL} />
    <Box s={[0.12, 0.06, 0.12]} p={[ux(5.5), PCB + 0.03, uz(49)]} c="#c9ccd2" m={METAL} />
    <Rod a={0.035} h={0.03} p={[ux(5.5), PCB + 0.075, uz(49)]} c="#141416" />
    {[13, 17].map((x) => (
      <Rod key={x} a={0.06} h={0.13} p={[ux(x), PCB + 0.065, uz(15)]} c="#2a2a2e" />
    ))}
    {/* ICSP header */}
    <Box s={[0.1, 0.12, 0.15]} p={[ux(64.5), PCB + 0.06, uz(27)]} c="#141416" />
  </group>
);

/* ---------------- L298N motor driver ---------------- */
// 43 x 43 mm. OUT1 and OUT2 on the -x edge, OUT3 and OUT4 on the +x edge, the power terminal (12V, GND, 5V) and the
// logic pins (ENA, IN1-IN4, ENB) on the front (+z) edge, the heat sink at the back.
const logicX = (i) => 0.27 + (i - 2.5) * 0.0508;
const L298N_PINS = {
  OUT1: { p: [-0.44, 0.12, -0.2], d: [-1, 0, 0] },
  OUT2: { p: [-0.44, 0.12, 0.0], d: [-1, 0, 0] },
  OUT3: { p: [0.44, 0.12, -0.2], d: [1, 0, 0] },
  OUT4: { p: [0.44, 0.12, 0.0], d: [1, 0, 0] },
  "12V": { p: [-0.34, 0.12, 0.42], d: [0, 0, 1] },
  GND: { p: [-0.14, 0.12, 0.42], d: [0, 0, 1], step: [0.05, 0, 0] },
  "5V": { p: [0.06, 0.12, 0.42], d: [0, 0, 1] },
  ...Object.fromEntries(["ENA", "IN1", "IN2", "IN3", "IN4", "ENB"].map((k, i) => [k, { p: [logicX(i), 0.2, 0.37], d: [0, 1, 0], plug: true }])),
};
const Terminal = ({ p, s, n, axis }) => (
  <group position={p}>
    <Box s={s} p={[0, 0, 0]} c={MID} m={{ roughness: 0.45 }} />
    {Array.from({ length: n }, (_, i) => {
      const o = (i - (n - 1) / 2) * 0.2;
      const at = axis === "x" ? [o, s[1] / 2 + 0.008, 0] : [0, s[1] / 2 + 0.008, o];
      return <Rod key={i} a={0.055} h={0.016} p={at} c="#c9ccd2" m={METAL} />;
    })}
  </group>
);
const L298N = () => (
  <group>
    <Box s={[0.86, PCB, 0.86]} p={[0, PCB / 2, 0]} c={BOARD} m={{ roughness: 0.5 }} />
    {/* heat sink: a plate with fins behind it */}
    <Box s={[0.5, 0.5, 0.05]} p={[0, PCB + 0.27, -0.2]} c="#141416" />
    {[-0.21, -0.14, -0.07, 0, 0.07, 0.14, 0.21].map((x) => (
      <Box key={x} s={[0.026, 0.5, 0.17]} p={[x, PCB + 0.27, -0.31]} c="#1f1f22" />
    ))}
    <Terminal p={[-0.33, PCB + 0.09, -0.1]} s={[0.2, 0.18, 0.4]} n={2} axis="z" />
    <Terminal p={[0.33, PCB + 0.09, -0.1]} s={[0.2, 0.18, 0.4]} n={2} axis="z" />
    <Terminal p={[-0.14, PCB + 0.09, 0.32]} s={[0.6, 0.18, 0.2]} n={3} axis="x" />
    {/* logic pins and the 5V jumper */}
    <Box s={[0.32, 0.05, 0.05]} p={[0.27, PCB + 0.025, 0.37]} c="#141416" />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <Box key={i} s={[0.014, 0.12, 0.014]} p={[logicX(i), PCB + 0.08, 0.37]} c={PIN} m={METAL} />
    ))}
    <Box s={[0.05, 0.1, 0.1]} p={[0.22, PCB + 0.05, 0.16]} c="#141416" />
    <Rod a={0.075} h={0.24} p={[0.3, PCB + 0.12, -0.02]} c="#26262a" />
    <Rod a={0.05} h={0.16} p={[0.14, PCB + 0.08, 0.1]} c="#26262a" />
    <Box s={[0.12, 0.12, 0.05]} p={[-0.02, PCB + 0.06, 0.12]} c="#141416" />
    <Box s={[0.04, 0.03, 0.04]} p={[-0.3, PCB + 0.015, 0.14]} c="#6e727d" />
  </group>
);

/* ---------------- DC gear motor and wheel ---------------- */
// The axle is the origin; the motor's can points to -z, its two leads at the end; the wheel on the `side` (-1 left).
const MOTOR_PINS = {
  A: { p: [-0.08, 0.05, -1.06], d: [0, 0.3, -1] },
  B: { p: [0.08, 0.05, -1.06], d: [0, 0.3, -1] },
};
const Motor = ({ side = -1 }) => {
  const w = side * 0.52;
  return (
    <group>
      <Box s={[0.45, 0.38, 0.74]} p={[0, 0, -0.22]} c={MID} m={{ roughness: 0.5 }} />
      <Rod a={0.2} h={0.42} p={[0, 0, -0.8]} r={Z} c="#c9ccd2" m={METAL} />
      <Rod a={0.17} h={0.04} p={[0, 0, -1.03]} r={Z} c="#e9e6df" />
      {[-0.08, 0.08].map((x) => (
        <Box key={x} s={[0.035, 0.09, 0.05]} p={[x, 0.05, -1.06]} c="#c9ccd2" m={METAL} />
      ))}
      <Rod a={0.035} h={0.3} p={[side * 0.3, 0, 0]} r={X} c="#e9e6df" />
      {/* tyre, then the rim and spokes on its outer face */}
      <Rod a={0.65} h={0.48} p={[w, 0, 0]} r={X} c="#19191b" n={36} m={{ roughness: 0.92 }} />
      <Rod a={0.47} h={0.485} p={[w, 0, 0]} r={X} c="#26262a" n={36} m={{ roughness: 0.9 }} />
      <mesh position={[w + side * 0.24, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <torusGeometry args={[0.44, 0.035, 8, 36]} />
        <meshStandardMaterial color={MID} roughness={0.5} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <Box key={i} s={[0.05, 0.06, 0.86]} p={[w + side * 0.22, 0, 0]} r={[(i * Math.PI) / 6, 0, 0]} c={MID} />
      ))}
      <Rod a={0.1} h={0.5} p={[w, 0, 0]} r={X} c={MID} />
    </group>
  );
};

/* ---------------- HC-05 ---------------- */
// A module on its breakout board; six pins at +x (EN, VCC, GND, TXD, RXD, STATE), the printed antenna at -x.
const hcZ = (i) => -0.127 + i * 0.0508;
const HC05_PINS = {
  ...Object.fromEntries(["EN", "VCC", "GND", "TXD", "RXD", "STATE"].map((k, i) => [k, { p: [0.56, 0.05, hcZ(i)], d: [1, 0, 0], plug: true }])),
  BT: { p: [-0.34, 0.09, 0], d: [0, 1, 0] },
};
const HC05 = () => (
  <group>
    <Box s={[0.88, PCB, 0.34]} p={[0, PCB / 2, 0]} c={BOARD_DARK} m={{ roughness: 0.5 }} />
    <Box s={[0.56, 0.03, 0.28]} p={[-0.12, PCB + 0.015, 0]} c={BOARD} m={{ roughness: 0.45 }} />
    <Box s={[0.2, 0.03, 0.18]} p={[-0.02, PCB + 0.04, 0]} c="#c9ccd2" m={METAL} />
    {/* the antenna, a zigzag trace */}
    {[-0.08, -0.03, 0.02, 0.07].map((z, i) => (
      <Box key={z} s={[0.012, 0.004, 0.09]} p={[-0.3 - (i % 2) * 0.04, PCB + 0.032, z]} c={PIN} m={METAL} />
    ))}
    {[-0.3, -0.34].map((x) => (
      <Box key={x} s={[0.012, 0.004, 0.2]} p={[x, PCB + 0.032, 0]} c={PIN} m={METAL} />
    ))}
    <Box s={[0.04, 0.03, 0.04]} p={[0.25, PCB + 0.015, -0.1]} c="#6e727d" />
    <Box s={[0.05, 0.05, 0.31]} p={[0.43, 0.05, 0]} c="#141416" />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <Box key={i} s={[0.12, 0.014, 0.014]} p={[0.5, 0.05, hcZ(i)]} c={PIN} m={METAL} />
    ))}
  </group>
);

/* ---------------- HC-SR04 ---------------- */
// Standing up, the two transducers facing -z; the four pins point down from the bottom edge, on a black bracket.
const srX = (i) => -0.076 + i * 0.0508;
const HCSR04_PINS = Object.fromEntries(["VCC", "TRIG", "ECHO", "GND"].map((k, i) => [k, { p: [srX(i), -0.12, 0.02], d: [0, -1, 0], plug: true }]));
const HCSR04 = () => (
  <group>
    <Box s={[0.9, 0.4, PCB]} p={[0, 0.2, 0]} c={BOARD_DARK} m={{ roughness: 0.5 }} />
    {[-0.25, 0.25].map((x) => (
      <group key={x}>
        <Rod a={0.16} h={0.24} p={[x, 0.2, -0.136]} r={Z} c="#c9ccd2" m={METAL} n={28} />
        <Rod a={0.13} h={0.012} p={[x, 0.2, -0.257]} r={Z} c="#3a3a40" n={28} m={{ roughness: 0.95 }} />
      </group>
    ))}
    <Box s={[0.12, 0.05, 0.04]} p={[0, 0.34, -0.035]} c="#c9ccd2" m={METAL} />
    {[-0.2, 0.15].map((x) => (
      <Box key={x} s={[0.16, 0.12, 0.02]} p={[x, 0.2, 0.026]} c="#141416" />
    ))}
    <Box s={[0.22, 0.05, 0.05]} p={[0, -0.02, 0.02]} c="#141416" />
    {[0, 1, 2, 3].map((i) => (
      <Box key={i} s={[0.014, 0.12, 0.014]} p={[srX(i), -0.07, 0.02]} c={PIN} m={METAL} />
    ))}
    {/* the bracket that holds it above the chassis */}
    <Box s={[0.5, 0.56, 0.035]} p={[0, -0.1, 0.075]} c="#26262a" />
    <Box s={[0.5, 0.035, 0.3]} p={[0, -0.38, 0.21]} c="#26262a" />
  </group>
);

/* ---------------- breadboards and resistors ---------------- */
// The 170-hole mini breadboard: 17 columns, rows a-e and f-j either side of the channel; a column of five is one net.
const colX = (i) => (i - 8) * 0.0508;
const rowZ = (j) => (j < 5 ? -0.29 + j * 0.0508 : 0.087 + (j - 5) * 0.0508);
const BB_TOP = 0.17;
const hole = (col, row = 0) => ({ p: [colX(col), BB_TOP, rowZ(row)], d: [0, 1, 0], plug: true, step: [0, 0, 0.0508] });
const BANDS = { "1k": ["#6b3a1e", "#111113", "#c62828"], "2k": ["#c62828", "#111113", "#c62828"], "10k": ["#6b3a1e", "#111113", "#e8771c"] };
const Resistor = ({ from, to, row, value }) => {
  const x1 = colX(from);
  const x2 = colX(to);
  const z = rowZ(row);
  const mid = (x1 + x2) / 2;
  const y = BB_TOP + 0.09;
  return (
    <group>
      <Rod a={0.042} h={0.2} p={[mid, y, z]} r={X} c="#d9c7a0" />
      {[...BANDS[value], GOLD].map((c, i) => (
        <Rod key={i} a={0.045} h={0.016} p={[mid - 0.07 + i * (i === 3 ? 0.05 : 0.035), y, z]} r={X} c={c} />
      ))}
      {[x1, x2].map((x) => (
        <group key={x}>
          <Box s={[Math.abs(mid - x) - 0.08, 0.01, 0.01]} p={[(x + (x < mid ? mid - 0.1 : mid + 0.1)) / 2, y, z]} c="#b9bcc4" m={METAL} />
          <Box s={[0.01, y - BB_TOP + 0.01, 0.01]} p={[x, (y + BB_TOP) / 2, z]} c="#b9bcc4" m={METAL} />
        </group>
      ))}
    </group>
  );
};
const Holes = () => {
  const mesh = useMemo(() => {
    const geo = new THREE.BoxGeometry(0.022, 0.004, 0.022);
    const mat = new THREE.MeshStandardMaterial({ color: "#3a3a40", roughness: 0.9 });
    const m = new THREE.InstancedMesh(geo, mat, 170);
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < 17; i++)
      for (let j = 0; j < 10; j++) {
        o.position.set(colX(i), BB_TOP + 0.001, rowZ(j));
        o.updateMatrix();
        m.setMatrixAt(k++, o.matrix);
      }
    m.userData.keep = true;
    m.raycast = () => null;
    return m;
  }, []);
  useEffect(() => () => {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }, [mesh]);
  return <primitive object={mesh} />;
};
const Breadboard = ({ children }) => (
  <group>
    <Box s={[0.94, BB_TOP, 0.7]} p={[0, BB_TOP / 2, 0]} c="#f1f1ee" m={{ roughness: 0.75 }} />
    <Box s={[0.94, 0.004, 0.05]} p={[0, BB_TOP + 0.001, 0]} c="#cfcfca" />
    <Holes />
    {children}
  </group>
);
// the rover's: D3 row (column 2), junction (6), GND (10), 5V (14); 1 kΩ from D3 to the junction, 2 kΩ on to GND
const BB_PINS = { D3: hole(2), J: hole(6), GND: hole(10), "5V": hole(14) };
const RoverBoard = () => (
  <Breadboard>
    <Resistor from={2} to={6} row={3} value="1k" />
    <Resistor from={6} to={10} row={4} value="2k" />
  </Breadboard>
);
// the glove's: junction (column 5) and GND (11), joined by the 10 kΩ
const GBB_PINS = { J: hole(5), GND: hole(11) };
const GloveBoard = () => (
  <Breadboard>
    <Resistor from={5} to={11} row={4} value="10k" />
  </Breadboard>
);

/* ---------------- batteries ---------------- */
const AA_PINS = {
  "+": { p: [0.5, 0.12, 0.6], d: [0, 0.2, 1] },
  "-": { p: [0.36, 0.12, 0.6], d: [0, 0.2, 1] },
};
const AAPack = () => (
  <group>
    <Box s={[1.24, 0.04, 1.12]} p={[0, 0.02, 0]} c="#141416" />
    {[-0.6, 0.6].map((x) => (
      <Box key={x} s={[0.04, 0.26, 1.12]} p={[x, 0.13, 0]} c="#141416" />
    ))}
    {[-0.54, 0.54].map((z) => (
      <Box key={z} s={[1.24, 0.26, 0.04]} p={[0, 0.13, z]} c="#141416" />
    ))}
    {[0, 1, 2, 3].map((i) => {
      const up = i % 2 ? 1 : -1;
      return (
        <group key={i} position={[-0.44 + i * 0.293, 0.19, 0]}>
          <Rod a={0.142} h={0.72} p={[0, 0, 0.12 * up]} r={Z} c={MID} m={{ metalness: 0.25, roughness: 0.4 }} />
          <Rod a={0.142} h={0.28} p={[0, 0, -0.36 * up]} r={Z} c="#33302e" m={{ roughness: 0.4 }} />
          <Rod a={0.05} h={0.04} p={[0, 0, 0.5 * up]} r={Z} c="#c9ccd2" m={METAL} />
        </group>
      );
    })}
  </group>
);
const NINE_PINS = {
  "+": { p: [-0.1, 0.175, 0.62], d: [0, 0.2, 1] },
  "-": { p: [0.1, 0.175, 0.62], d: [0, 0.2, 1] },
};
const NineVolt = () => (
  <group>
    <Box s={[0.53, 0.35, 0.7]} p={[0, 0.175, -0.135]} c="#55555c" m={{ roughness: 0.35 }} />
    <Box s={[0.532, 0.352, 0.27]} p={[0, 0.175, 0.35]} c={MID} m={{ roughness: 0.35 }} />
    <Box s={[0.4, 0.16, 0.12]} p={[0, 0.175, 0.545]} c="#141416" />
  </group>
);

/* ---------------- the glove's FSR ---------------- */
// Round head at the origin, lying flat; the tail runs to +z and ends in two pins.
const FSR_PINS = {
  1: { p: [-0.05, 0.004, 1.34], d: [0, 0, 1], plug: true },
  2: { p: [0.05, 0.004, 1.34], d: [0, 0, 1], plug: true },
};
const FSR = () => (
  <group>
    <Rod a={0.19} h={0.012} p={[0, 0.006, 0]} c="#2a2a2e" n={32} m={{ roughness: 0.4 }} />
    <Rod a={0.13} h={0.014} p={[0, 0.007, 0]} c="#55555c" n={32} m={{ roughness: 0.35 }} />
    <Box s={[0.14, 0.01, 1.1]} p={[0, 0.005, 0.72]} c="#b4b1a6" m={{ roughness: 0.4 }} />
    {[-0.035, 0.035].map((x) => (
      <Box key={x} s={[0.02, 0.012, 1.1]} p={[x, 0.006, 0.72]} c="#c9ccd2" m={METAL} />
    ))}
    {[-0.05, 0.05].map((x) => (
      <Box key={x} s={[0.02, 0.02, 0.1]} p={[x, 0.004, 1.3]} c="#c9ccd2" m={METAL} />
    ))}
  </group>
);

/* ---------------- the laptop ---------------- */
// Drawn smaller than life (it is the hub, not a part); USB on the left side, the radio at the top of the lid.
const LID_TILT = -0.26;
const lidTop = [0, 0.1 + 2 * Math.cos(LID_TILT), -1.05 + 2 * Math.sin(LID_TILT)];
const LAPTOP_PINS = {
  USB: { p: [-1.51, 0.05, 0.3], d: [-1, 0, 0], housing: "usb" },
  BT: { p: [lidTop[0], lidTop[1] + 0.02, lidTop[2]], d: [0, 1, 0] },
};
const Screen = ({ dark }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 640;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);
  useEffect(() => {
    const x = tex.image.getContext("2d");
    const paint = () => {
      x.fillStyle = "#0e0e10";
      x.fillRect(0, 0, 1024, 640);
      // two camera views side by side, the active one framed: what the laptop shows while it drives Junior
      [
        [56, "CAM 0", true],
        [532, "CAM 1", false],
      ].forEach(([left, name, on]) => {
        x.fillStyle = "#1c1c21";
        x.fillRect(left, 96, 436, 300);
        x.strokeStyle = on ? "#d5d6db" : "#4a4a54";
        x.lineWidth = on ? 6 : 2;
        x.strokeRect(left, 96, 436, 300);
        x.fillStyle = on ? "#d5d6db" : "#92929c";
        x.font = '500 34px "JetBrains Mono", ui-monospace, monospace';
        x.fillText(on ? `${name}  ACTIVE` : name, left, 72);
      });
      x.fillStyle = "#d5d6db";
      x.font = '500 40px "JetBrains Mono", ui-monospace, monospace';
      x.fillText("M,200,200", 56, 476);
      x.fillStyle = "#92929c";
      x.font = '400 32px "JetBrains Mono", ui-monospace, monospace';
      x.fillText("FSR=0   BT CONNECTED", 56, 532);
      tex.needsUpdate = true;
    };
    paint();
    if (document.fonts) document.fonts.load('500 34px "JetBrains Mono"').then(paint, () => {});
  }, [tex, dark]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={[0, 1.0, 0.036]} userData={{ keep: true }}>
      <planeGeometry args={[2.8, 1.75]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};
const Laptop = ({ dark }) => (
  <group>
    <Box s={[3.0, 0.1, 2.1]} p={[0, 0.05, 0]} c="#b9bcc4" m={{ metalness: 0.45, roughness: 0.4 }} />
    <Box s={[2.6, 0.006, 0.95]} p={[0, 0.103, -0.3]} c="#2a2a2e" />
    <Box s={[0.95, 0.006, 0.55]} p={[0, 0.103, 0.62]} c="#a9acb5" m={{ metalness: 0.4, roughness: 0.35 }} />
    <Box s={[0.05, 0.05, 0.14]} p={[-1.49, 0.05, 0.3]} c="#26262a" />
    <group position={[0, 0.1, -1.05]} rotation={[LID_TILT, 0, 0]}>
      <Box s={[3.0, 2.0, 0.06]} p={[0, 1.0, 0]} c="#b9bcc4" m={{ metalness: 0.45, roughness: 0.4 }} />
      <Box s={[2.92, 1.92, 0.004]} p={[0, 1.0, 0.031]} c="#141416" />
      <Screen dark={dark} />
      <Rod a={0.025} h={0.01} p={[0, 1.93, 0.034]} r={Z} c="#3a3a40" />
    </group>
  </group>
);

/* ---------------- context: the chassis and the glove ---------------- */
// Not parts with wires, so they cannot be picked; they show where the parts sit.
const plateShape = () => {
  const q = new THREE.Shape();
  q.moveTo(-1.1, -2.2).quadraticCurveTo(0, -2.5, 1.1, -2.2).lineTo(1.3, -1.6).lineTo(1.3, 1.9);
  q.quadraticCurveTo(0, 2.45, -1.3, 1.9).lineTo(-1.3, -1.6).closePath();
  return q;
};
export const Chassis = () => {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(plateShape(), { depth: 0.06, bevelEnabled: false, curveSegments: 16 }), []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group>
      <mesh geometry={geo} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.92, 0]} userData={{ keep: true }} raycast={() => null}>
        <meshStandardMaterial color="#cfd8e2" transparent opacity={0.3} roughness={0.12} depthWrite={false} />
      </mesh>
      {/* the ball caster at the front */}
      <Rod a={0.1} h={0.5} p={[0, 0.6, -1.7]} c="#b9bcc4" m={METAL} />
      <mesh position={[0, 0.16, -1.7]} castShadow>
        <sphereGeometry args={[0.16, 16, 12]} />
        <meshStandardMaterial color="#c9ccd2" {...METAL} />
      </mesh>
    </group>
  );
};

const GLOVE = "#8c909b";
export const Glove = () => {
  const palm = useMemo(() => {
    const q = new THREE.Shape();
    const w = 0.85;
    const h = 1.0;
    const r = 0.34;
    q.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h);
    q.lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
    return new THREE.ExtrudeGeometry(q, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 10 });
  }, []);
  useEffect(() => () => palm.dispose(), [palm]);
  const fingers = [
    [-0.6, 1.25, 0.06],
    [-0.2, 1.45, 0.02],
    [0.2, 1.4, -0.02],
    [0.58, 1.15, -0.07],
  ];
  return (
    <group>
      <mesh geometry={palm} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={GLOVE} roughness={0.95} />
      </mesh>
      {fingers.map(([x, len, a]) => (
        <mesh key={x} position={[x + a * 2, 0.19, -1.0 - len / 2]} rotation={[Math.PI / 2, 0, a]} castShadow receiveShadow>
          <capsuleGeometry args={[0.17, len, 4, 10]} />
          <meshStandardMaterial color={GLOVE} roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[1.12, 0.19, -0.35]} rotation={[Math.PI / 2, 0, 0.75]} castShadow receiveShadow>
        <capsuleGeometry args={[0.19, 0.85, 4, 10]} />
        <meshStandardMaterial color={GLOVE} roughness={0.95} />
      </mesh>
      {/* knitted cuff */}
      <Box s={[1.82, 0.4, 0.95]} p={[0, 0.2, 1.48]} c="#6e727d" m={{ roughness: 1 }} />
      {[1.1, 1.3, 1.5, 1.7, 1.9].map((z) => (
        <Box key={z} s={[1.84, 0.405, 0.03]} p={[0, 0.2, z]} c="#5d616b" m={{ roughness: 1 }} />
      ))}
    </group>
  );
};

// every part: its model, its pins and the box to point at ([size], [centre])
export const MODELS = {
  uno: { Model: Uno, pins: unoPins(), hit: [[1.6, 0.36, 1.12], [-0.08, 0.15, 0]] },
  guno: { Model: Uno, pins: unoPins(), hit: [[1.6, 0.36, 1.12], [-0.08, 0.15, 0]] },
  l298n: { Model: L298N, pins: L298N_PINS, hit: [[0.96, 0.6, 0.96], [0, 0.28, 0]] },
  motorL: { Model: () => <Motor side={-1} />, pins: MOTOR_PINS, hit: [[1.1, 1.32, 1.75], [-0.3, 0, -0.2]] },
  motorR: { Model: () => <Motor side={1} />, pins: MOTOR_PINS, hit: [[1.1, 1.32, 1.75], [0.3, 0, -0.2]] },
  hc05: { Model: HC05, pins: HC05_PINS, hit: [[1.05, 0.2, 0.4], [0.05, 0.05, 0]] },
  hcsr04: { Model: HCSR04, pins: HCSR04_PINS, hit: [[0.92, 0.85, 0.6], [0, 0.0, 0.05]] },
  bb: { Model: RoverBoard, pins: BB_PINS, hit: [[0.96, 0.3, 0.72], [0, 0.13, 0]] },
  gbb: { Model: GloveBoard, pins: GBB_PINS, hit: [[0.96, 0.3, 0.72], [0, 0.13, 0]] },
  aa: { Model: AAPack, pins: AA_PINS, hit: [[1.26, 0.36, 1.2], [0, 0.17, 0]] },
  nine: { Model: NineVolt, pins: NINE_PINS, hit: [[0.56, 0.38, 1.12], [0, 0.18, 0.05]] },
  fsr: { Model: FSR, pins: FSR_PINS, hit: [[0.5, 0.12, 1.65], [0, 0.03, 0.55]] },
  laptop: { Model: Laptop, pins: LAPTOP_PINS, hit: [[3.0, 2.1, 2.4], [0, 1.0, -0.4]] },
};
