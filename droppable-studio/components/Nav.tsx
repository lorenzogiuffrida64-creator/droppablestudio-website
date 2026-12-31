"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LINKS } from "@/config/links";
import { SCHOOL_ON } from "@/config/features";

const MAIN = [
  { href: "/work", label: "Work" },
  { href: "/services", label: "Services" },
  { href: "/studio", label: "Studio" },
  { href: SCHOOL_ON ? LINKS.school : "/#academy", label: "Academy" },
];
const MORE = [
  { href: "/", label: "Home" },
  ...MAIN,
  { href: "/#why", label: "Why AI" },
  { href: "/#faq", label: "FAQ" },
];

/* Floating boxes: the mark, the menu (which opens downwards from its own box)
   and the one action. Same on every page, readable over film, sage and blue. */
export default function Nav() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btn.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className={`dock${open ? " open" : ""}`} id="nav" ref={ref}>
      <Link href="/" className="dock-box dock-logo" aria-label="Droppable Studio, home">
        <img src="/logo-blue.png" alt="" />
        <span>Droppable</span>
      </Link>

      <div className="dock-box dock-menu">
        <div className="dock-row">
          <nav className="dock-links" aria-label="Main">
            {MAIN.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            ref={btn}
            className="dock-dots"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="dock-panel"
            onClick={() => setOpen((o) => !o)}
          >
            <i /><i /><i /><i />
          </button>
        </div>
      </div>

      <Link className="dock-box dock-cta" href={LINKS.inquiry}>
        Start a project
      </Link>

      <div className="dock-panel" id="dock-panel" hidden={!open}>
        <nav aria-label="All pages" onClick={() => setOpen(false)}>
          {MORE.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <p>
          <a href={LINKS.instagram} target="_blank" rel="noopener">Instagram</a>
          <a href={LINKS.youtube} target="_blank" rel="noopener">YouTube</a>
        </p>
      </div>
    </header>
  );
}
