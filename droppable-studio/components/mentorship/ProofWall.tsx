import type { CSSProperties } from "react";
import type { ProofShot } from "@/config/mentorship";

const DEV = process.env.NODE_ENV === "development";

/* tiles share one height; the width follows the screenshot, clamped so a thin
   chat strip doesn't stretch across the screen (it's letterboxed on its own bg)
   and a tall phone capture doesn't shrink to a sliver (it's cropped from the top) */
const MIN_RATIO = 0.75;
const MAX_RATIO = 4;
const ratio = (s: ProofShot) => (s.w && s.h ? s.w / s.h : 0);
const tall = (s: ProofShot) => ratio(s) > 0 && ratio(s) < MIN_RATIO;
const tile = (s: ProofShot): CSSProperties | undefined =>
  s.src && ratio(s)
    ? {
        aspectRatio: String(Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio(s)))),
        ...(s.bg ? { background: s.bg } : {}),
      }
    : undefined;

/* rows of screenshots drifting sideways, alternate rows the other way.
   Each row's list is doubled so the -50% slide loops with no seam. */
export default function ProofWall({
  shots,
  rows = 2,
  placeholders = false,
  label = "Payments, chats and member wins",
}: {
  shots: ProofShot[];
  rows?: number;
  placeholders?: boolean; // show empty tiles in production too
  label?: string;
}) {
  const visible = shots.filter((s) => s.src || DEV || placeholders);
  if (visible.length === 0) return null;

  const n = Math.max(1, Math.min(rows, Math.ceil(visible.length / 3)));
  const lines: ProofShot[][] = Array.from({ length: n }, () => []);
  visible.forEach((s, i) => lines[i % n].push(s));

  return (
    <div className="mt-proofwall" role="region" aria-label={label}>
      {lines.map((line, r) => (
        <div key={r} className={`mt-proofrow${r % 2 ? " is-rev" : ""}`}>
          <ul className="mt-proofrow-track" style={{ animationDuration: `${Math.max(28, line.length * 9)}s` }}>
            {[...line, ...line].map((s, i) => {
              const dup = i >= line.length;
              return (
                <li
                  key={i}
                  className={`mt-proofshot${tall(s) ? " is-tall" : ""}`}
                  style={tile(s)}
                  {...(dup ? { "aria-hidden": true } : {})}
                >
                  {s.src ? (
                    <img
                      src={s.src}
                      alt={dup ? "" : s.alt}
                      width={s.w}
                      height={s.h}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="mt-proofshot--empty">
                      <span className="mt-tag">{s.kind}</span>
                      <span>{s.alt}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
