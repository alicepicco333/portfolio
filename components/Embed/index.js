import React, { useState } from "react";
import { withBase } from "../../utils";

// A recording hosted elsewhere (Odysee, Vimeo). With a poster it first shows our own sharp still and a play button:
// the host's preview is small and blurry, and its player is heavy, so it loads only when someone presses play.
const autoplay = (src) => `${src}${src.includes("?") ? "&" : "?"}${src.includes("vimeo") ? "autoplay=1" : "autoplay=true"}`;

const Embed = ({ src, title, aspect = "16 / 9", poster }) => {
  const [on, setOn] = useState(!poster);
  return (
    <div className="em" style={{ aspectRatio: aspect }}>
      {on ? (
        <iframe src={poster ? autoplay(src) : src} title={title} loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
      ) : (
        <button type="button" className="em-play" onClick={() => setOn(true)} aria-label={`Play: ${title}`}>
          <img src={withBase(poster)} alt="" loading="lazy" />
          <span className="em-btn" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="34" height="34">
              <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
};

export default Embed;
