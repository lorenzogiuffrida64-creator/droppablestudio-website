import Link from "next/link";
import WorkStrip from "@/components/WorkStrip";
import { LINKS } from "@/config/links";
import { STRIP_FILMS } from "@/config/films";

export default function WorkGrid() {
  return (
    <section className="work work--strip" id="work">
      <div className="wide">
        <div className="page-split">
          <h2 className="rv">Selected campaigns</h2>
          <p className="rv d1">
            One studio, every industry. Each film is fully AI-produced, built
            to stop the scroll and move the numbers.
          </p>
        </div>
        <WorkStrip films={STRIP_FILMS} />
        <div className="work-foot rv">
          <Link className="link-arrow" href="/work">
            See all work
          </Link>
          <a className="link-arrow" href={LINKS.instagram} target="_blank" rel="noopener">
            @droppablestudio
          </a>
        </div>
      </div>
    </section>
  );
}
