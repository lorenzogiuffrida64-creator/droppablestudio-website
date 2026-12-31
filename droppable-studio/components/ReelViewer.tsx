"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Film } from "@/config/films";

/* Full-screen player: one film at a time in its own shape, moving on to the
   next when it ends. A native <dialog>, so focus trapping, Esc and focus
   return are the browser's. Mount it only while open. */
export default function ReelViewer({
  films,
  start,
  onClose,
}: {
  films: Film[];
  start: number;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(start);
  const film = films[i];
  const step = useCallback(
    (d: number) => setI((n) => (n + d + films.length) % films.length),
    [films.length],
  );

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal();
    const root = document.documentElement;
    root.classList.add("viewer-open");
    return () => {
      root.classList.remove("viewer-open");
      if (d.open) d.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-label="Film viewer"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="viewer-bar">
        <p aria-live="polite">
          <b>{film.title}</b> <span>{film.kind}</span>
        </p>
        <button type="button" className="chip" onClick={onClose}>
          Close
        </button>
      </div>
      <video
        key={film.id}
        className="viewer-film"
        src={film.video}
        poster={film.poster}
        style={{ aspectRatio: film.aspect, "--ar": film.aspect } as CSSProperties}
        autoPlay
        muted
        playsInline
        controls
        onEnded={() => step(1)}
      />
      <div className="viewer-bar">
        <button type="button" className="chip" onClick={() => step(-1)}>
          Previous
        </button>
        <span className="viewer-count">
          {String(i + 1).padStart(2, "0")} / {films.length}
        </span>
        <button type="button" className="chip" onClick={() => step(1)}>
          Next
        </button>
      </div>
    </dialog>
  );
}
