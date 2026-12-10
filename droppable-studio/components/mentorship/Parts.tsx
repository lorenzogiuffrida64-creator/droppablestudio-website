import Link from "next/link";
import type { ReactNode } from "react";
import type { VideoSlot } from "@/config/mentorship";

/* slim header: logo left, a CTA or the current step right */
export function MtHeader({ step, cta }: { step?: string; cta?: boolean }) {
  return (
    <header className="mt-head">
      <Link href="/" className="brand">
        <img src="/logo-blue.png" alt="Droppable Studio logo" />
        Droppable&nbsp;Studio
      </Link>
      {step && <span className="mt-step">{step}</span>}
      {cta && (
        <Link href="/mentorship/apply" className="btn mt-head-btn">
          Apply
        </Link>
      )}
    </header>
  );
}

/* centered section heading: eyebrow, title, serif accent */
export function MtHead({
  eyebrow,
  title,
  accent,
  children,
  as: H = "h2",
}: {
  eyebrow?: string;
  title: string;
  accent?: string;
  children?: ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <div className="mt-sechead">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <H>
        {title}
        {accent && (
          <>
            {" "}
            <em>{accent}</em>
          </>
        )}
      </H>
      {children}
    </div>
  );
}

/* a video (or photo) slot — shows a branded placeholder until `src` is set */
export function MtVideo({
  slot,
  ratio = "wide",
  photo,
}: {
  slot: VideoSlot;
  ratio?: "wide" | "portrait";
  photo?: boolean;
}) {
  const cls = `mt-video${ratio === "portrait" ? " mt-video--portrait" : ""}`;
  if (slot.wistia) {
    return (
      <div className={cls}>
        <iframe
          src={`https://fast.wistia.net/embed/iframe/${slot.wistia}?seo=true&videoFoam=false&playerColor=355070`}
          title={slot.label}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }
  if (slot.src) {
    return (
      <div className={cls}>
        {photo ? (
          <img src={slot.src} alt={slot.label} loading="lazy" decoding="async" />
        ) : (
          <video
            src={slot.src}
            poster={slot.poster}
            controls
            playsInline
            preload="metadata"
            aria-label={slot.label}
          />
        )}
      </div>
    );
  }
  return (
    <div className={`${cls} mt-video--empty`} role="img" aria-label={`${slot.label} (coming soon)`}>
      {!photo && (
        <span className="mt-play" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M8 5.5v13l11-6.5z" />
          </svg>
        </span>
      )}
      <span className="mt-video-label">{slot.label}</span>
    </div>
  );
}

export function ApplyButton({ children = "Apply now" }: { children?: ReactNode }) {
  return (
    <Link href="/mentorship/apply" className="btn mt-cta">
      {children} <span className="arr" aria-hidden="true">→</span>
    </Link>
  );
}

/* quiet footer for the funnel pages */
export function MtFoot({ note }: { note: string }) {
  return (
    <footer className="mt-foot">
      <div className="wrap">
        <p>{note}</p>
        <nav aria-label="Legal">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/">droppablestudio.com</Link>
        </nav>
        <p className="mt-foot-c">© 2026 Droppable Studio</p>
      </div>
    </footer>
  );
}
