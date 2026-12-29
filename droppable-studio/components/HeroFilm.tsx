"use client";

import { useEffect, useRef, useState } from "react";
import ReelViewer from "@/components/ReelViewer";
import { FILMS } from "@/config/films";

/* The hero's moving background plus its two controls. The poster is painted by
   CSS (landscape or portrait cut), so the first screen never waits for the
   video. Under reduced motion or data saver only the poster shows until the
   visitor presses play. The video stops whenever the hero is out of view. */
export default function HeroFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const wants = useRef(false);
  const visible = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);

  const load = () => {
    const v = ref.current;
    if (!v || v.src) return;
    if (window.matchMedia("(max-aspect-ratio: 4/5)").matches) {
      v.src = "/hero/hero-phone.mp4";
      return;
    }
    // sharp screens get the 1440p cut, unless the connection is slow
    const { effectiveType = "4g" } =
      (navigator as Navigator & { connection?: { effectiveType?: string } }).connection ?? {};
    const sharp = window.innerWidth * window.devicePixelRatio > 2000 && effectiveType === "4g";
    v.src = sharp ? "/hero/hero-1440.mp4" : "/hero/hero-1080.mp4";
  };

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection?.saveData;
    if (!saver && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      wants.current = true;
      load();
      v.play().catch(() => {});
    }
    const sync = () => {
      if (wants.current && visible.current && !document.hidden)
        v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      sync();
    });
    io.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (open) v.pause();
    else if (wants.current && visible.current) v.play().catch(() => {});
  }, [open]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    wants.current = v.paused;
    if (v.paused) {
      load();
      v.play().catch(() => {});
    } else v.pause();
  };

  return (
    <>
      <div className="hero-media" aria-hidden="true">
        <video
          ref={ref}
          muted
          loop
          playsInline
          preload="none"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
      </div>
      <div className="hero-ctrl">
        <button type="button" className="link-arrow" onClick={() => setOpen(true)}>
          Play reel
        </button>
        <button
          type="button"
          className="hero-pause"
          onClick={toggle}
          aria-label={playing ? "Pause background video" : "Play background video"}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {playing ? <path d="M8 5v14M16 5v14" /> : <path d="M8 5l11 7-11 7z" />}
          </svg>
        </button>
      </div>
      {open && <ReelViewer films={FILMS} start={0} onClose={() => setOpen(false)} />}
    </>
  );
}
