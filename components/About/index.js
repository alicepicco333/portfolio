import React from "react";
import HydraPanel from "../HydraPanel";
import portfolioData from "../../data/portfolio.json";

// the blue About band, shared by the homepage and the objects homepage
const About = () => {
  const { about } = portfolioData;
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-16 bg-olive px-4 py-16 text-white fu-gutter tablet:py-24">
      <div className="grid gap-x-8 gap-y-10 laptop:grid-cols-4">
        <div className="flex flex-col gap-8">
          <h2 id="about-title" className="fu-reveal fu-section-title">About</h2>
          <HydraPanel className="hidden max-w-[320px] laptop:flex" />
        </div>
        <div className="flex flex-col gap-10 laptop:col-span-3">
          <p className="fu-reveal max-w-[980px] text-[28px] font-medium leading-[1.2] tracking-[-0.01em] tablet:text-phi2">{about.lead}</p>
          <div className="fu-reveal grid max-w-[980px] gap-6 text-[18px] leading-relaxed tablet:grid-cols-2">
            {about.paragraphs.map((text) => (
              <p key={text.slice(0, 20)}>{text}</p>
            ))}
          </div>
          {/* the five steps of the method, in the hero map's order: one ruled row each, the methods
              starting on the second paragraph's column */}
          <div className="fu-reveal flex max-w-[980px] flex-col gap-3">
            <p id="about-method" className="font-mono text-[14px] uppercase tracking-[0.12em]">How I work</p>
            <dl className="flex flex-col" aria-labelledby="about-method">
              {about.practice.map((p) => (
                <div key={p.title} className="grid gap-2 border-t border-white/25 py-4 first:border-t-0 tablet:grid-cols-2 tablet:gap-6">
                  <dt className="font-mono text-[14px] uppercase tracking-[0.12em] tablet:pt-1">{p.title}</dt>
                  <dd className="text-[18px] leading-snug">{p.items}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
