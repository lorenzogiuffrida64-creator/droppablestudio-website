import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Marquee from "@/components/Marquee";
import Nav from "@/components/Nav";
import PageCta from "@/components/PageCta";
import Reveals from "@/components/Reveals";

export const metadata: Metadata = {
  title: "Studio — Droppable Studio",
  description:
    "Droppable Studio is an AI marketing agency. Rendered by AI, directed by humans.",
};

export default function StudioPage() {
  return (
    <div className="page">
      <Nav />
      <main>
        <header className="studio-hero">
          <img
            src="/posters/studio-hero.webp"
            alt="A rider on horseback at sunset, from one of our films"
          />
          <div className="wide">
            <h1>Rendered by AI, directed by humans.</h1>
          </div>
        </header>

        <section className="wide studio-say">
          <p className="big rv">
            <span>Generating is easy.</span> Taste is the job. Every frame is
            art-directed and finished by hand: lighting, skin, fabric, product.
          </p>
          <ul className="tags rv d1" aria-label="What we finish by hand">
            <li>Lighting</li>
            <li>Skin</li>
            <li>Fabric</li>
            <li>Product</li>
          </ul>
        </section>

        <section className="wide founder">
          <img
            className="rv"
            src="/mentorship/lorenzo-1400.webp"
            srcSet="/mentorship/lorenzo-800.webp 800w, /mentorship/lorenzo-1400.webp 1400w"
            sizes="(max-width: 860px) 100vw, 45vw"
            width={1400}
            height={1750}
            loading="lazy"
            alt="Lorenzo Giuffrida working on his laptop outdoors at sunset"
          />
          <div className="rv d1">
            <h2>Lorenzo Giuffrida</h2>
            <p className="founder-role">
              Founder of Droppable Studio &amp; AI visual director
            </p>
            <p>
              Lorenzo came to AI through content: faceless pages, then UGC, then
              posting AI work on a page with zero followers, just because he
              liked it. Five months later it had 10k followers and its first
              clients.
            </p>
            <Link className="link-arrow" href="/work">
              See the work
            </Link>
          </div>
        </section>

        <h2 className="wide small-title">Brands we&rsquo;ve worked with</h2>
        <Marquee />
        <PageCta title="Make something people watch." />
      </main>
      <Footer />
      <Reveals />
    </div>
  );
}
