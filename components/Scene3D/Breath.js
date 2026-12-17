import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { withBase } from "../../utils";
import { ease, faceGeo, roundRect, useTex } from "./Props";

// Unobravo: the redesign's breathing exercise, Respiro 4-7-8, as a thing on the table. The Medita mark (two petals
// and a dot) in soft matte plastic: it fills for 4 seconds, holds for 7, empties for 8. The dot rests between the
// petals and rises and sinks with them. The phone lies in front of it on the same exercise, in step with it.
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
    t.anisotropy = 4;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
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

// one petal: an egg turned on a lathe, fuller low down, pressed flat to a pebble
const petal = (w, h, depth) => {
  const pts = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI;
    const up = -Math.cos(a);
    pts.push(new THREE.Vector2(Math.max(1e-4, (w / 2) * Math.sin(a) * (1 - 0.12 * up)), (h / 2) * (1 + up)));
  }
  return new THREE.LatheGeometry(pts, 64).scale(1, 1, depth / w);
};

// the mark's proportions: two upright pebbles leaning a little apart and overlapping by about two thirds, the left
// one in front; the dot between their tops
const PW = 1.5;
const PH = 2.1;
const DEPTH = 0.5;
const TILT = 0.06;
const APART = 0.36;
const DZ = 0.14;
const R = 0.22;
// how much the form fills and empties: across, and in depth
const GROW = 0.055;
const SWELL = 0.16;
const RUST = "#b73a0a";
const PEACH = "#eba27f";
const DOT = "#a4341f";
// soft-touch: matte, with a faint velvet at the edges. Under the night torch a light colour would burn to white:
// past full brightness it keeps its hue instead
const soft = (color, edge) => {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.8, sheen: 0.5, sheenRoughness: 0.7, sheenColor: edge });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight /= max(1.0, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)));\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "keep-hue";
  return m;
};

const useForm = () =>
  useMemo(() => {
    const geos = [1, -1].map((side) => petal(PW, PH, DEPTH).rotateZ(side * TILT).translate(-side * APART, 0, side * DZ));
    // standing on a flat foot: lifted so it sits a little into the table, and cut there
    let low = Infinity;
    geos.forEach((g) => {
      g.computeBoundingBox();
      low = Math.min(low, g.boundingBox.min.y);
    });
    geos.forEach((g) => {
      g.translate(0, -low - 0.07, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);
    });
    // where the dot comes to rest between the petals, when they are empty and when they are full: it is let down
    // from above until it touches them
    const pts = [];
    geos.forEach((g) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > PH * 0.55) pts.push(p.getX(i), p.getY(i), p.getZ(i));
    });
    const rest = (k) => {
      const sx = 1 + GROW * (2 * k - 1);
      const sz = 1 + SWELL * (2 * k - 1);
      const clear = (y) => {
        for (let i = 0; i < pts.length; i += 3) {
          const dx = pts[i] * sx;
          const dy = pts[i + 1] * sx - y;
          const dz = pts[i + 2] * sz;
          if (dx * dx + dy * dy + dz * dz < R * R) return false;
        }
        return true;
      };
      let y = PH * 1.3;
      while (y > 0 && clear(y - 0.04)) y -= 0.04;
      while (y > 0 && clear(y - 0.004)) y -= 0.004;
      return y;
    };
    return { geos, rest: [rest(0), rest(1)] };
  }, []);

// the phone, smaller than the standing ones, put down flat in front of the form
const PH_H = 1.6;
const PH_W = (PH_H * 720) / 1556;

export const Respiro = ({ live, hot, api }) => {
  const [clip, ctl] = useBreathClip(live, hot, api);
  const { geos, rest } = useForm();
  const g = useRef();
  const body = useRef();
  const dot = useRef();
  const t = useRef(START);
  const mats = useMemo(() => [soft(RUST, "#f2b391"), soft(PEACH, "#fbe0cf"), soft(DOT, "#e88a66")], []);
  const [phone, screen] = useMemo(
    () => [
      new THREE.ExtrudeGeometry(roundRect(PH_W + 0.08, PH_H + 0.08, 0.19), { depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.05),
      faceGeo(roundRect(PH_W, PH_H, 0.16), PH_W, PH_H),
    ],
    []
  );
  useEffect(
    () => () => {
      geos.forEach((x) => x.dispose());
      mats.forEach((x) => x.dispose());
      phone.dispose();
      screen.dispose();
    },
    [geos, mats, phone, screen]
  );
  useFrame((_, dt) => {
    if (live) t.current = (t.current + dt) % CYCLE;
    const c = live ? t.current : START;
    const k = fill(c);
    const sx = 1 + GROW * (2 * k - 1);
    body.current.scale.set(sx, sx, 1 + SWELL * (2 * k - 1));
    dot.current.position.y = rest[0] + (rest[1] - rest[0]) * k;
    // pointed at, it turns a little, to show it is round
    g.current.rotation.y = ease(g.current.rotation.y, hot && live ? 0.4 : 0, live ? dt : 1, 4);
    if (ctl.current) ctl.current.steer(c);
  });
  return (
    <group ref={g}>
      <group ref={body}>
        <mesh geometry={geos[0]} material={mats[0]} castShadow receiveShadow />
        <mesh geometry={geos[1]} material={mats[1]} castShadow receiveShadow />
      </group>
      <mesh ref={dot} position={[0, rest[0], 0]} material={mats[2]} castShadow receiveShadow>
        <sphereGeometry args={[R, 40, 28]} />
      </mesh>
      <group position={[0.05, 0.075, 1.4]} rotation={[-Math.PI / 2, 0, 0.25]}>
        <mesh geometry={phone} castShadow receiveShadow>
          <meshStandardMaterial color="#2b292e" roughness={0.32} metalness={0.5} />
        </mesh>
        <mesh geometry={screen} position={[0, 0, 0.058]}>
          <meshBasicMaterial key={clip.uuid} map={clip} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};
