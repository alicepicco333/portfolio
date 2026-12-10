import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import A11yControls from "../A11yControls";
import BigText from "../BigText";
import data from "../../data/portfolio.json";

// The end of every page: one giant word, then ways to write, the display settings and the menu again
const Footer = () => {
  const { pathname } = useRouter();
  return (
    <footer id="contact" className="br-foot">
      {pathname !== "/contact" && (
        <Link href="/contact" className="br-huge">
          <BigText as="span" by="letter" text="contact" />
        </Link>
      )}
      <div className="br-row">
        <a href={`mailto:${data.email}`}>{data.email}</a>
        <nav aria-label="Elsewhere">
          {data.socials.map((s) => (
            <a key={s.id} href={s.link} target="_blank" rel="noreferrer">
              {s.title} ↗
            </a>
          ))}
        </nav>
      </div>
      <div className="br-row">
        <A11yControls compact />
        <nav aria-label="Footer">
          <a href="#top">top</a>
          <Link href="/">work</Link>
          <Link href="/live-coding">live coding</Link>
          <Link href="/resume">cv</Link>
          <Link href="/accessibility">accessibility</Link>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
