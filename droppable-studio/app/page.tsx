import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import Manifesto from "@/components/Manifesto";
import WorkGrid from "@/components/WorkGrid";
import WhyLedger from "@/components/WhyLedger";
// import Testimonials from "@/components/Testimonials"; // hidden for now
import InquiryCta from "@/components/InquiryCta";
import Academy from "@/components/Academy";
import Faq from "@/components/Faq";
import { FilmRow } from "@/components/FilmGrid";
import Footer from "@/components/Footer";
import { FILMS } from "@/config/films";
import Reveals from "@/components/Reveals";

export default function Home() {
  return (
    <>
      <Nav />
      <Hero />
      <Marquee />
      <Manifesto />

      {/* dark band: work + why AI */}
      <div className="dark dark--split">
        <WorkGrid />
        <WhyLedger />
        {/* <Testimonials /> hidden for now */}
      </div>

      <InquiryCta />
      {/* four 4:3 films, so the row stays level with nothing cropped */}
      <section className="wide cta-films rv" aria-label="More films">
        <FilmRow films={FILMS.filter((f) => f.aspect === 4 / 3).slice(0, 4)} />
      </section>
      <Academy />
      <Faq />
      <Footer />
      <Reveals />
    </>
  );
}
