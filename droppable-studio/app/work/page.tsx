import type { Metadata } from "next";
import FilmGrid from "@/components/FilmGrid";
import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import PageCta from "@/components/PageCta";
import Reveals from "@/components/Reveals";

export const metadata: Metadata = {
  title: "Work — Droppable Studio",
  description:
    "AI films by Droppable Studio: fashion, luxury, commercials, art and music.",
};

export default function WorkPage() {
  return (
    <div className="page page--blu">
      <Nav />
      <main>
        <header className="page-head wide page-split">
          <h1>Work</h1>
          <p>
            Every film here is fully AI-produced and directed by humans. Open
            one to watch it in full.
          </p>
        </header>
        <section className="wide" aria-label="Films">
          <FilmGrid />
        </section>
        <PageCta title="Your brand could be next." />
      </main>
      <Footer />
      <Reveals />
    </div>
  );
}
