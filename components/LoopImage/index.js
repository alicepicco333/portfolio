import { useEffect, useRef, useState } from "react";
import { withBase, useMotionOn, usePrefersReducedMotion } from "../../utils";

// A still that moves by itself: a short silent loop shown in place of an image, with no player,
// title or buttons. The page is built with the still, which stays when the visitor's motion setting
// is off or the system asks for reduced motion; the loop starts on the still's frame and plays
// only while it is on screen. On a narrow screen `loop.narrow` can swap in another cut of the same
// loop (one phone instead of a row of three), with its own still.
const NARROW = "(max-width: 599px)";

export default function LoopImage({ src, loop, alt }) {
  const motionOn = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia(NARROW);
    const read = () => setNarrow(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);
  const cut = (narrow && loop?.narrow) || loop;
  const moving = Boolean(mounted && motionOn && !reduced && loop?.src);

  useEffect(() => {
    const v = ref.current;
    if (!moving || !v) return undefined;
    v.muted = true;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.1 });
    io.observe(v);
    return () => io.disconnect();
  }, [moving, cut?.src]);

  const corners = cut?.radius ? { borderRadius: cut.radius } : undefined;
  if (!moving)
    return (
      <picture>
        {loop?.narrow && <source media={NARROW} srcSet={withBase(loop.narrow.still)} />}
        <img src={withBase(src)} alt={alt} fetchpriority="high" style={corners} />
      </picture>
    );
  return (
    <video
      key={cut.src}
      ref={ref}
      role="img"
      aria-label={alt}
      poster={withBase(cut.still || src)}
      muted
      loop
      playsInline
      preload="auto"
      style={{ display: "block", width: "100%", height: "auto", aspectRatio: cut.width && cut.height ? `${cut.width} / ${cut.height}` : undefined, ...corners }}
    >
      {cut.webm && <source src={withBase(cut.webm)} type="video/webm" />}
      <source src={withBase(cut.src)} type="video/mp4" />
    </video>
  );
}
