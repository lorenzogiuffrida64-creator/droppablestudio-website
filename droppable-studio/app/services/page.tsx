import type { Metadata } from "next";
import Footer from "@/components/Footer";
import { FilmRow } from "@/components/FilmGrid";
import Nav from "@/components/Nav";
import PageCta from "@/components/PageCta";
import Reveals from "@/components/Reveals";
import { HOW, SERVICES } from "@/config/services";
import { filmById } from "@/config/films";

export const metadata: Metadata = {
  title: "Services — Droppable Studio",
  description:
    "Brand campaigns, fashion films, product commercials, music visuals and hook variations, produced with AI and directed by humans.",
};

export default function ServicesPage() {
  return (
    <div className="page">
      <Nav />
      <main>
        <header className="page-head wide page-split">
          <h1>Services</h1>
          <p>
            One studio, from the first idea to the final cut. Tell us what the
            brand needs and we shape the production around it.
          </p>
        </header>

        <section className="wide svc-list" aria-label="What we make">
          {SERVICES.map((s) => {
            const film = filmById(s.film);
            return (
              <article className="svc rv" key={s.title}>
                <h2>{s.title}</h2>
                <div>
                  <p>{s.body}</p>
                  <p className="svc-tags">{s.tags.join(" · ")}</p>
                </div>
                {film && <FilmRow films={[film]} />}
              </article>
            );
          })}
        </section>

        <section className="how">
          <div className="wide">
            <h2 className="rv">How it works</h2>
            <ol className="how-list">
              {HOW.map((h) => (
                <li className="rv" key={h.title}>
                  <h3>{h.title}</h3>
                  <p>{h.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <PageCta title="Let’s build your next campaign." />
      </main>
      <Footer />
      <Reveals />
    </div>
  );
}
