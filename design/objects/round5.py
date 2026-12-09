import os, subprocess
from PIL import Image
D = "C:/Users/awlic/Downloads/"
O = "public/images/projects/opc/"
os.makedirs(O, exist_ok=True)
# the videos from Downloads, silent and at their own size; the long one cut to its first 30 seconds
VIDS = [("Video_2.mov", "opc-tall", None), ("Video_1.mov", "opc-1", 30), ("Video_3.mov", "opc-2", None), ("Video_4.mov", "opc-3", None), ("Video.mov", "opc-4", None)]
for src, name, cut in VIDS:
    args = ["ffmpeg", "-v", "error", "-y", "-i", D + src] + (["-t", str(cut)] if cut else []) + ["-an", "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", O + name + ".mp4"]
    subprocess.run(args, check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "1", "-i", O + name + ".mp4", "-frames:v", "1", O + name + ".png"], check=True)
    Image.open(O + name + ".png").save(O + name + ".webp", quality=82); os.remove(O + name + ".png")
    print(name, os.path.getsize(O + name + ".mp4") // 1024, "KB", Image.open(O + name + ".webp").size)
for src, name in [("image0(1).jpeg", "opc-photo-green"), ("image1(1).jpeg", "opc-photo-yellow")]:
    Image.open(D + src).convert("RGB").save(O + name + ".webp", quality=88); print(name, os.path.getsize(O + name + ".webp") // 1024, "KB")

p = "pages/live-coding.js"
s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, a; s = s.replace(a, b)
rep('import React from "react";', 'import React, { useEffect, useRef } from "react";')
rep('import { withBase } from "../utils";', 'import { useMotionOn, usePrefersReducedMotion, withBase } from "../utils";')
rep('''  with: [],
  page: false,
};''', '''  with: [],
  page: false,
  // small recordings, so they are shown at about their own size, not stretched
  media: [
    { src: "opc-tall.mp4", alt: "A laptop in the dark, its screen full of yellow and black swirls", tall: true },
    { src: "opc-1.mp4", alt: "Green, then pink patterns on the laptop screen while the code is typed" },
    { src: "opc-2.mp4", alt: "Green and red shapes on the laptop screen while the code is typed" },
    { src: "opc-photo-green.webp", alt: "Rows of blue shapes on a green screen, with the code down the side" },
    { src: "opc-3.mp4", alt: "Close-up of the screen: pink and violet texture under a line of code" },
    { src: "opc-4.mp4", alt: "Close-up of the screen: a brown and grey texture with code at the top" },
    { src: "opc-photo-yellow.webp", alt: "Yellow and black swirls on the laptop screen" },
  ],
};
const M = "/images/projects/opc/";

// a silent loop that plays only while it is on screen; with motion off it waits on its first frame, with a play button
const Clip = ({ m }) => {
  const v = useRef(null);
  const reduced = usePrefersReducedMotion();
  const motion = useMotionOn() && !reduced;
  useEffect(() => {
    const el = v.current;
    if (!motion) {
      el.pause();
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.play().catch(() => {}) : el.pause()), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [motion]);
  return (
    <video
      ref={v}
      className={m.tall ? "is-tall" : undefined}
      src={withBase(M + m.src)}
      poster={withBase(M + m.src.replace(".mp4", ".webp"))}
      aria-label={m.alt}
      muted
      loop
      playsInline
      preload="none"
      controls={!motion}
    />
  );
};''')
rep('''          {(p.embed || p.image) && (''', '''          {p.media && (
            <div className="pj-wide lc-grid">
              {p.media.map((m) =>
                m.src.endsWith(".mp4") ? <Clip key={m.src} m={m} /> : <img key={m.src} src={withBase(M + m.src)} alt={m.alt} loading="lazy" />
              )}
            </div>
          )}
          {(p.embed || p.image) && (''')
open(p, "w", encoding="utf-8", newline="").write(s)
open("styles/pages.css", "a", encoding="utf-8").write('''
.lc-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-flow: dense; gap: 12px; }
.lc-grid > * { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; background: #0e0e10; }
.lc-grid > .is-tall { grid-row: span 2; height: 100%; aspect-ratio: auto; }
@media (max-width: 760px) { .lc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } }
''')
