import React, { useEffect, useRef, useState } from "react";
import { useMotionOn, usePrefersReducedMotion } from "../../utils";

// Large text that rises in when it arrives on screen: by word, or by letter (letters also lift under the pointer).
// Without motion, or without JavaScript, the text is simply there. Screen readers get it whole.
const BigText = ({ as: Tag = "p", text, by = "word", className = "", ...rest }) => {
  const el = useRef(null);
  const motionSetting = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const live = motionSetting && !reduced;
  const [state, setState] = useState("still");
  useEffect(() => {
    if (!live) {
      setState("still");
      return undefined;
    }
    // what is already on screen stays; the rest waits for its turn
    const seen = el.current.getBoundingClientRect().top < window.innerHeight * 0.92;
    setState(seen ? "in" : "wait");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setState("in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    io.observe(el.current);
    return () => io.disconnect();
  }, [live]);
  let n = 0;
  return (
    <Tag ref={el} className={`bt is-${state} by-${by} ${className}`} {...rest}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((w, i) => (
          <React.Fragment key={i}>
            {i > 0 && " "}
            <span className="bt-w">
              {by === "word" ? (
                <span className="bt-i" style={{ "--n": n++ }}>
                  {w}
                </span>
              ) : (
                [...w].map((c, k) => (
                  <span key={k} className="bt-i" style={{ "--n": n++ }}>
                    {c}
                  </span>
                ))
              )}
            </span>
          </React.Fragment>
        ))}
      </span>
    </Tag>
  );
};

export default BigText;
