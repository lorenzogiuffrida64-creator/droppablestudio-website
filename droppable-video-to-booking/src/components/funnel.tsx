import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import logo from "@/assets/droppable-mark-cream.png.asset.json";

export function Brand() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-3 font-display text-xl font-bold tracking-[0.18em] text-heading no-underline hover:text-heading"
    >
      <img src={logo.url} alt="" width={23} height={44} className="h-11 w-auto" />
      DROPPABLE STUDIO
    </Link>
  );
}

export function StepHeader({ label, width = "max-w-[980px]" }: { label: string; width?: string }) {
  return (
    <header className={`mx-auto flex flex-wrap items-center justify-between gap-4 px-6 py-[22px] ${width}`}>
      <Brand />
      <div className="font-display text-[13px] font-medium tracking-[0.12em] text-muted-foreground">{label}</div>
    </header>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`font-display text-[13px] font-semibold uppercase tracking-[0.2em] text-link ${className}`}>
      {children}
    </div>
  );
}

export function Placeholder({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`flex items-center justify-center rounded-xl border border-dashed border-border-strong bg-card p-3.5 text-center text-[13px] text-muted-foreground ${className}`}
    >
      {children}
    </div>
  );
}

export const h2 = "m-0 font-display font-bold leading-[1.15] text-heading text-[clamp(28px,3.6vw,42px)]";
