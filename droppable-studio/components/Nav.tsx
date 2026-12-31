"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LINKS } from "@/config/links";
import { SCHOOL_ON } from "@/config/features";

/* page="secrets": the same bar on /droppable-secrets, where the section links
   lead back to the home page */
export default function Nav({ page }: { page?: "secrets" }) {
  const home = page ? "/" : "";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`nav${scrolled ? " scrolled" : ""}`} id="nav">
      <a href={page ? "/" : "#top"} className="brand">
        <img src="/logo-blue.png" alt="Droppable Studio logo" />
        <span className="brand-name">Droppable&nbsp;Studio</span>
      </a>
      <nav className="nav-links" aria-label="Main">
        <a href={`${home}#work`}>Work</a>
        <a href={`${home}#why`}>Why AI</a>
        {SCHOOL_ON ? (
          <Link href={LINKS.school}>Academy</Link>
        ) : (
          <a href={`${home}#academy`}>Academy</a>
        )}
        <Link href={LINKS.secrets} aria-current={page === "secrets" ? "page" : undefined}>
          Droppable Secrets for Brands
        </Link>
      </nav>
      <Link className="btn" href={LINKS.inquiry}>
        Start a project
      </Link>
      {/* phones and tablets hide the links above, so this one gets its own row */}
      {!page && (
        <Link className="nav-secrets" href={LINKS.secrets}>
          Droppable Secrets for Brands <span aria-hidden="true">→</span>
        </Link>
      )}
    </header>
  );
}
