import React from "react";
import Link from "next/link";
import Seo from "../components/Seo";
import Header from "../components/Header";
import Footer from "../components/Footer";
import BigText from "../components/BigText";
import portfolioData from "../data/portfolio.json";
import { withBase } from "../utils";

// every live-coding project on one page, newest first
const IDS = ["14", "10", "5"];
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
    };
  });
  return { props: { items } };
}

const LiveCoding = ({ items }) => (
  <div className="pj min-h-screen bg-bone text-ink">
    <Seo title="Live coding | Alice Picco" description="Live-coded visuals by Alice Picco: performances and a workshop." path="/live-coding/" />
    <Header />
    <main id="main-content" tabIndex={-1}>
      <div className="pj-top">
        <BigText as="h1" text="Live coding" />
        <p className="pj-lead">I write code in front of people, and the code makes the pictures. Everyone can see it change.</p>
      </div>
      {items.map((p) => (
        <article key={p.id} className="lc">
          <section className="pj-sec">
            <h2 className="pj-h2">{p.title}</h2>
            <div className="pj-body">
              <p>{p.text}</p>
              <p className="lc-meta">
                {p.when}
                {p.with.length > 0 && `, with ${p.with.join(", ")}`}
                <Link href={`/projects/${p.id}`}>
                  Read more<span className="sr-only"> about {p.title}</span>
                </Link>
              </p>
            </div>
          </section>
          <figure className="pj-wide">
            {p.embed ? (
              <div style={{ position: "relative", aspectRatio: p.aspect }}>
                <iframe src={p.embed} title={`${p.title}: the recording`} className="absolute inset-0 h-full w-full" loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen />
              </div>
            ) : (
              <img src={withBase(p.image)} alt="" loading="lazy" />
            )}
          </figure>
        </article>
      ))}
    </main>
    <Footer />
  </div>
);

export default LiveCoding;
