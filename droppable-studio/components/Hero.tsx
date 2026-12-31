import HeroCta from "@/components/HeroCta";
import HeroFilm from "@/components/HeroFilm";
import TypeLine from "@/components/TypeLine";

/* Full-screen film with a light neutral shade, a small headline in the centre
   and the one action at the bottom, between the two film controls. */
export default function Hero() {
  return (
    <section className="hero hero--film" id="top">
      <HeroFilm />
      <div className="wrap">
        <h1>
          We make the internet <TypeLine />
        </h1>
        <p>
          Droppable Studio crafts cinematic, AI campaigns for
          skincare, fashion, real estate, music and global brands.
        </p>
      </div>
      <HeroCta />
    </section>
  );
}
