"use client";

import Link from "next/link";
import type { PointerEvent } from "react";
import { LINKS } from "@/config/links";

/* The hero's one action. On hover the brand blue fills the button from the
   exact point where the cursor came in, so it clearly answers the visitor.
   Keyboard focus gets the same fill, from the centre. */
export default function HeroCta() {
  const from = (e: PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <Link className="hero-btn" href={LINKS.inquiry} onPointerEnter={from} onPointerLeave={from}>
      <span>Start a project</span>
      <i aria-hidden="true">→</i>
    </Link>
  );
}
