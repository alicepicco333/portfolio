import React, { useEffect, useRef } from "react";
import Link from "next/link";
import Seo from "../components/Seo";
import Header from "../components/Header";
import Footer from "../components/Footer";
import BigText from "../components/BigText";
import portfolioData from "../data/portfolio.json";
import { useMotionOn, usePrefersReducedMotion, withBase } from "../utils";

// every live-coding project on one page, newest first
const IDS = ["14", "10", "5"];
// not a portfolio project yet, so it has no page of its own
const TOOL = {
  id: "0pent0cl0se",
  title: "Hydra 0pent0cl0se",
  when: "Since Nov 2026, in progress",
  text: "An offline interface for long live-coding sets, built on the Hydra engine: it listens to the music through the sound card and calls each sketch by one word. To be shared as open source.",
  embed: null,
  image: "/images/projects/opc/opc-photo.webp",
  small: "/images/projects/opc/opc-photo-1000.webp",
  imageAlt: "Hands on the laptop keyboard, yellow swirls on the screen",
  with: [],
  page: false,
  // small recordings, so they are shown at about their own size, not stretched
  media: [
    {
      src: "opc-tall.mp4",
      alt: "A laptop in the dark, its screen full of yellow and black swirls",
      tall: true,
    },
    {
      src: "opc-1.mp4",
      alt: "Green, then pink patterns on the laptop screen while the code is typed",
    },
    {
      src: "opc-2.mp4",
      alt: "Green and red shapes on the laptop screen while the code is typed",
    },
    { src: "opc-5.mp4", alt: "The visuals projected large in a dark room" },
    {
      src: "opc-photo-green.webp",
      alt: "Rows of blue shapes on a green screen, with the code down the side",
    },
    {
      src: "opc-3.mp4",
      alt: "Close-up of the screen: pink and violet texture under a line of code",
    },
    {
      src: "opc-4.mp4",
      alt: "Close-up of the screen: a brown and grey texture with code at the top",
    },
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
    const io = new IntersectionObserver(
      ([e]) => (e.isIntersecting ? el.play().catch(() => {}) : el.pause()),
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [motion]);
  return (
    <video
      ref={v}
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
};
export async function getStaticProps() {
  const items = IDS.map((id) => {
    const p = portfolioData.projects.find((q) => q.id === id);
    return {
      id,
      title: p.title.replace(" - @THEVOID", " at THEVOID"),
      when: p.dateLabel || "",
      text: p.description,
      embed: p.embed || null,
      aspect: p.embedAspect || "16 / 9",
      image: p.highlightImage || p.imageSrc,
      with: p.collaborators || [],
      page: true,
    };
  });
  return { props: { items: [TOOL, ...items] } };
}

const LiveCoding = ({ items }) => (
  <div className="pj min-h-screen bg-bone text-ink">
    <Seo
      title="Live coding | Alice Picco"
      description="Live-coded visuals by Alice Picco: performances, a workshop and an interface for live coding."
      path="/live-coding/"
    />
    <Header />
    <main id="main-content" tabIndex={-1}>
      <div className="pj-top">
        <BigText as="h1" text="Live coding" />
        <p className="pj-lead">
          I write code in front of people, and the code makes the pictures.
          Everyone can see it change.
        </p>
      </div>
      {items.map((p) => (
        <div key={p.id} className="lc">
          <section className="pj-sec">
            <h2 className="pj-h2">{p.title}</h2>
            <div className="pj-body">
              <p>{p.text}</p>
              <p className="lc-meta">
                {p.when}
                {p.with.length > 0 && `, with ${p.with.join(", ")}`}
                {p.page && (
                  <Link href={`/projects/${p.id}`}>
                    Read more<span className="sr-only"> about {p.title}</span>
                  </Link>
                )}
              </p>
            </div>
          </section>
          {(p.embed || p.image) && (
            <figure className="pj-wide">
              {p.embed ? (
                <div style={{ position: "relative", aspectRatio: p.aspect }}>
                  <iframe
                    src={p.embed}
                    title={`${p.title}: the recording`}
                    className="absolute inset-0 h-full w-full"
                    loading="lazy"
                    allow="fullscreen; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <img
                  src={withBase(p.image)}
                  srcSet={
                    p.small
                      ? `${withBase(p.small)} 1000w, ${withBase(p.image)} 2016w`
                      : undefined
                  }
                  sizes={p.small ? "100vw" : undefined}
                  alt={p.imageAlt || ""}
                  loading="lazy"
                />
              )}
            </figure>
          )}
          {p.media && (
            <div className="pj-wide lc-grid">
              {p.media.map((m) =>
                m.tall ? (
                  <div key={m.src} className="is-tall">
                    <Clip m={m} />
                  </div>
                ) : m.src.endsWith(".mp4") ? (
                  <Clip key={m.src} m={m} />
                ) : (
                  <img
                    key={m.src}
                    src={withBase(M + m.src)}
                    alt={m.alt}
                    loading="lazy"
                  />
                ),
              )}
            </div>
          )}
        </div>
      ))}
    </main>
    <Footer />
  </div>
);

export default LiveCoding;
