import React, { useEffect, useRef } from "react";
import { withBase } from "../../utils";

// A phone playing one upright recording of an app, while it is on screen.
const PhoneMockup = ({ clip, poster, playing = true }) => {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && playing ? v.play().catch(() => {}) : v.pause()));
    io.observe(v);
    return () => io.disconnect();
  }, [playing]);

  return (
    <div className="phone-body" aria-hidden="true">
      <div className="phone-screen">
        <video ref={ref} src={withBase(clip)} poster={withBase(poster)} preload="none" loop muted playsInline tabIndex={-1} />
      </div>
    </div>
  );
};

export default PhoneMockup;
