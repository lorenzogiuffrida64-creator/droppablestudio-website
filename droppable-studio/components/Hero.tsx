import Link from "next/link";
import HeroFilm from "@/components/HeroFilm";
import TypeLine from "@/components/TypeLine";
import { LINKS } from "@/config/links";
import { SCHOOL_ON } from "@/config/features";

/* Full-screen film, a brand-blue gradient, the headline in the centre. The film
   sits BEHIND the drop canvas (z-index -1), so the drop surfaces over the
   hero's bottom edge and leads the visitor down the page. */
export default function Hero() {
  return (
    <section className="hero hero--film" id="top">
      <HeroFilm />
      <div className="wrap">
        <p className="eyebrow">AI marketing agency — worldwide</p>
        <h1>
          We make the internet <TypeLine />
        </h1>
        <p>
          Droppable Studio crafts cinematic, AI campaigns for
          skincare, fashion, real estate, music and global brands.
        </p>
        <div className="hero-cta">
          <Link className="btn" href={LINKS.inquiry}>
            Start a project <span className="arr">→</span>
          </Link>
          {SCHOOL_ON && (
            <Link className="btn ghost" href={LINKS.school}>
              AI school <span className="arr">→</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
