"use client";

import { useEffect, useState, type ReactNode } from "react";

const KEY = "ds-confirm-done";

export type ConfirmStep = { title: string; body?: ReactNode; media?: ReactNode };

/* the /confirmed checklist: numbered steps, each with "Mark done",
   and a progress line on top. Ticks are kept in localStorage. */
export default function ConfirmChecklist({ steps }: { steps: ConfirmStep[] }) {
  const [done, setDone] = useState<boolean[]>(() => steps.map(() => false));

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) setDone(steps.map((_, i) => Boolean(saved[i])));
    } catch {}
  }, [steps.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (i: number) =>
    setDone((d) => {
      const next = d.map((v, j) => (j === i ? !v : v));
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

  const count = done.filter(Boolean).length;
  const all = count === steps.length;

  return (
    <div className="mt-checkwrap">
      <div className="mt-progress" role="status" aria-live="polite">
        <span className="mt-progress-bar" aria-hidden="true">
          <span style={{ transform: `scaleX(${count / steps.length})` }} />
        </span>
        <span className="mt-progress-label">
          {all ? "All done. See you on the call." : `${count} of ${steps.length} done`}
        </span>
      </div>
      <ol className="mt-checklist">
        {steps.map((s, i) => (
          <li key={s.title} className={`mt-check${done[i] ? " is-done" : ""}`}>
            <div className="mt-check-head">
              <span className="mt-check-n" aria-hidden="true">
                {done[i] ? (
                  <svg viewBox="0 0 24 24">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <div className="mt-check-text">
                <h3>{s.title}</h3>
                {s.body && <p>{s.body}</p>}
              </div>
              <button
                type="button"
                className="mt-markdone"
                aria-pressed={done[i]}
                onClick={() => toggle(i)}
              >
                <span className="mt-markdone-dot" aria-hidden="true" />
                {done[i] ? "Done" : "Mark done"}
              </button>
            </div>
            {s.media}
          </li>
        ))}
      </ol>
    </div>
  );
}

/* the caller's number with a Copy button (placeholder until a number is set) */
export function CopyNumber({ phone, placeholder }: { phone: string; placeholder: string }) {
  const [copied, setCopied] = useState(false);
  if (!phone)
    return (
      <span className="mt-phone-row">
        <span className="mt-phone">{placeholder}</span>
        <button type="button" className="mt-copy" disabled>
          Copy
        </button>
      </span>
    );
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  return (
    <span className="mt-phone-row">
      <a className="mt-phone" href={`tel:${phone.replace(/\s/g, "")}`}>
        {phone}
      </a>
      <button type="button" className="mt-copy" onClick={copy}>
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}
