import React, { useEffect, useRef, useState } from "react";
import { withBase } from "../../utils";

// A phone playing app screens one after another: each clip runs once, then the next slides in.
// The clips are upright (720 x 1556) and the phone keeps that shape, so nothing is cropped.
const PhoneMockup = ({ clips, playing = true }) => {
  const [at, setAt] = useState(0);
  const els = useRef([]);
  const count = clips.length;
  const box = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    els.current.forEach((v, i) => {
      if (!v) return;
      if (i === at && playing && seen) {
        v.currentTime = 0;
        v.play().catch(() => {});
      } else v.pause();
    });
  }, [at, playing, seen]);

  return (
    <div ref={box} className="phone-body" aria-hidden="true">
      <div className="phone-screen">
        {clips.map((c, i) => (
          <video
            key={c}
            ref={(el) => {
              els.current[i] = el;
            }}
            data-pos={i === at ? "now" : i === (at + count - 1) % count ? "before" : "next"}
            src={withBase(c)}
            poster={withBase(c.replace(".mp4", "-poster.jpg"))}
            preload={seen && i === at ? "auto" : "none"}
            loop={count === 1}
            muted
            playsInline
            tabIndex={-1}
            onEnded={() => setAt((n) => (n === i ? (i + 1) % count : n))}
          />
        ))}
      </div>
    </div>
  );
};

export default PhoneMockup;
