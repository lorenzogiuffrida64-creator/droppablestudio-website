"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import ReelViewer from "@/components/ReelViewer";
import { FILMS, type Film } from "@/config/films";

/* The film containers: a row of tall rounded windows, one of them open.

   Every card is laid out at its film's full native size and never resized.
   A closed card is clipped to a narrow window on the subject; the open one is
   not clipped at all, so the film shows whole: no bars, no crop. Only
   `transform` and `clip-path` change, so opening a card costs no layout.

   Below 900px (and before JS) the same cards are a plain swipe row. */
const GAP = 10;
const EVERY = 4200;
const WIDE = "(min-width: 900px)";

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function WorkStrip({ films }: { films: Film[] }) {
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(0);
  const [wide, setWide] = useState(false);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);

  const place = useCallback(() => {
    const el = strip.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    if (!window.matchMedia(WIDE).matches) {
      cards.forEach((c) => c.removeAttribute("style"));
      cards.forEach((c, i) => c.style.setProperty("--ar", String(films[i].aspect)));
      return;
    }
    const W = el.clientWidth;
    const H = el.clientHeight;
    const openW = H * films[on].aspect;
    const slot = (W - openW - GAP * (films.length - 1)) / (films.length - 1);
    const r = Math.min(slot / 2, 44);
    let x = 0;
    cards.forEach((c, i) => {
      const full = H * films[i].aspect;
      const w = i === on ? openW : slot;
      const cut =
        i === on ? 0 : Math.max(0, Math.min(full - w, full * films[i].focus - w / 2));
      c.style.width = `${full}px`;
      c.style.transform = `translate3d(${x - cut}px,0,0)`;
      c.style.clipPath = `inset(0 ${full - cut - w}px 0 ${cut}px round ${r}px)`;
      x += w + GAP;
    });
  }, [films, on]);

  useIsoLayoutEffect(place, [place, wide]);

  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [place]);

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), {
      threshold: 0.2,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* moves on by itself until the visitor points at, or tabs into, the block */
  useEffect(() => {
    if (!wide || held || !seen || viewer !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setOn((n) => (n + 1) % films.length), EVERY);
    return () => window.clearTimeout(t);
  }, [wide, held, seen, viewer, on, films.length]);

  /* phones: the card nearest the middle of the swipe row is the open one */
  useEffect(() => {
    const el = strip.current;
    if (!el || wide) return;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) setOn(Array.from(el.children).indexOf(e.target));
        }),
      { root: el, threshold: 0.7 },
    );
    Array.from(el.children).forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [wide]);

  /* one film plays at a time; the rest hold their still */
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.querySelectorAll("video").forEach((v, i) => {
      if (i === on && seen && !calm && viewer === null) v.play().catch(() => {});
      else v.pause();
    });
  }, [on, seen, viewer]);

  return (
    <div
      ref={root}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !root.current?.contains(e.relatedTarget) && setHeld(false)}
    >
      <ol className="film-index rv d2">
        {films.map((f, i) => (
          <li key={f.id}>
            <button
              type="button"
              className={i === on ? "on" : undefined}
              onPointerEnter={() => setOn(i)}
              onFocus={() => setOn(i)}
              onClick={() => setViewer(i)}
              aria-label={`Watch ${f.title}, ${f.kind}`}
            >
              {f.title}
            </button>
          </li>
        ))}
      </ol>

      <div className={`strip${wide ? " strip--live" : ""}`} ref={strip}>
        {films.map((f, i) => (
          <button
            key={f.id}
            type="button"
            className={`strip-card${i === on ? " on" : ""}`}
            style={{ "--ar": f.aspect } as CSSProperties}
            onPointerEnter={(e) => e.pointerType === "mouse" && wide && setOn(i)}
            onClick={() => (wide && i !== on ? setOn(i) : setViewer(i))}
            /* the numbered list above is the keyboard and screen-reader path */
            tabIndex={-1}
            aria-hidden="true"
          >
            <video src={f.video} poster={f.poster} muted loop playsInline preload="none" />
            <span className="strip-cap">
              <b>{f.title}</b>
              <span>{f.kind}</span>
            </span>
          </button>
        ))}
      </div>

      {viewer !== null && (
        <ReelViewer films={FILMS} start={viewer} onClose={() => setViewer(null)} />
      )}
    </div>
  );
}
