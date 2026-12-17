import { useEffect, useRef, useState } from "react";
import { withBase, useMotionOn, usePrefersReducedMotion } from "../../utils";

// A still that moves by itself: a short silent loop shown in place of an image, with no player,
// title or buttons. The page is built with the still, which stays when the visitor's motion setting
// is off or the system asks for reduced motion; the loop starts on the still's frame and plays
// only while it is on screen.
export default function LoopImage({ src, loop, alt }) {
  const motionOn = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(false);
  const ref = useRef(null);
  useEffect(() => setMounted(true), []);
  const moving = Boolean(mounted && motionOn && !reduced && loop?.src);

  useEffect(() => {
    const v = ref.current;
    if (!moving || !v) return undefined;
    v.muted = true;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.1 });
    io.observe(v);
    return () => io.disconnect();
  }, [moving]);

  if (!moving) return <img src={withBase(src)} alt={alt} fetchpriority="high" />;
  return (
    <video
      ref={ref}
      role="img"
      aria-label={alt}
      poster={withBase(src)}
      muted
      loop
      playsInline
      preload="auto"
      style={{ display: "block", width: "100%", height: "auto", aspectRatio: loop.width && loop.height ? `${loop.width} / ${loop.height}` : undefined }}
    >
      {loop.webm && <source src={withBase(loop.webm)} type="video/webm" />}
      <source src={withBase(loop.src)} type="video/mp4" />
    </video>
  );
}
