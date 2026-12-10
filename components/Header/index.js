import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import GraphMark from "../GraphMark";

// The bar on every page: the graph mark and role, then the menu. It has no ground of its own and scrolls away.
const Header = ({ view, pick }) => {
  const { pathname } = useRouter();
  const home = Boolean(pick);
  const on = (p) => (pathname === p ? "page" : undefined);
  return (
    <header className="br-head">
      <Link href="/" className="br-mark" aria-label="Alice Picco, home">
        <GraphMark size={40} />
        <span aria-hidden="true">
          <b>{home ? "" : "alice picco"}</b> {home ? "HCI researcher and designer, Amsterdam" : ""}
        </span>
      </Link>
      <nav aria-label="Main">
        {home ? (
          <button type="button" onClick={() => pick(view === "list" ? "objects" : "list")}>
            {view === "list" ? "objects" : "list"}
          </button>
        ) : (
          <Link href="/#list">list</Link>
        )}
        {home ? <a href="#about">about</a> : <Link href="/#about">about</Link>}
        <Link href="/resume" aria-current={on("/resume")}>
          cv
        </Link>
        <Link href="/contact" aria-current={on("/contact")}>
          contact
        </Link>
      </nav>
    </header>
  );
};

export default Header;
