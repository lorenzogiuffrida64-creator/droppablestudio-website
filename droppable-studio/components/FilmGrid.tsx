"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import ReelViewer from "@/components/ReelViewer";
import { FILMS, FILM_GROUPS, type Film, type FilmGroup } from "@/config/films";

/* One film container. Still by default; it plays while pointed at, or on touch
   screens while it is the one in the middle of the screen. */
export function FilmCard({ film, onOpen }: { film: Film; onOpen: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const play = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ref.current?.play().catch(() => {});
  };
  const stop = () => ref.current?.pause();

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(hover: hover)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), {
      rootMargin: "-35% 0px -35% 0px",
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <button
      type="button"
      className="film"
      style={{ "--ar": film.aspect } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === "mouse" && play()}
      onPointerLeave={(e) => e.pointerType === "mouse" && stop()}
      onFocus={play}
      onBlur={stop}
      onClick={onOpen}
      aria-label={`${film.title} ${film.kind}`}
    >
      <video ref={ref} src={film.video} poster={film.poster} muted loop playsInline preload="none" />
      <span className="film-cap">
        <b>{film.title}</b>
        <span>{film.kind}</span>
      </span>
    </button>
  );
}

/** A plain row of containers, used under the call to action. */
export function FilmRow({ films }: { films: Film[] }) {
  const [viewer, setViewer] = useState<number | null>(null);
  return (
    <>
      <div className="film-row">
        {films.map((f, i) => (
          <FilmCard key={f.id} film={f} onOpen={() => setViewer(i)} />
        ))}
      </div>
      {viewer !== null && (
        <ReelViewer films={films} start={viewer} onClose={() => setViewer(null)} />
      )}
    </>
  );
}

/** Every film, filterable. Rows keep one height while each film keeps its shape. */
export default function FilmGrid() {
  const [group, setGroup] = useState<FilmGroup | "All">("All");
  const [viewer, setViewer] = useState<number | null>(null);
  const films = group === "All" ? FILMS : FILMS.filter((f) => f.group === group);

  return (
    <>
      <div className="filters" role="group" aria-label="Filter films">
        {(["All", ...FILM_GROUPS] as const).map((g) => (
          <button
            key={g}
            type="button"
            className="chip"
            aria-pressed={g === group}
            onClick={() => setGroup(g)}
          >
            {g}
          </button>
        ))}
      </div>
      <div className="film-grid">
        {films.map((f, i) => (
          <FilmCard key={f.id} film={f} onOpen={() => setViewer(i)} />
        ))}
        <span className="film-fill" aria-hidden="true" />
      </div>
      {viewer !== null && (
        <ReelViewer films={films} start={viewer} onClose={() => setViewer(null)} />
      )}
    </>
  );
}
