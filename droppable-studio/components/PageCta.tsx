import Link from "next/link";
import { LINKS } from "@/config/links";

/* The closing ask on /work, /services and /studio. */
export default function PageCta({ title }: { title: string }) {
  return (
    <section className="page-cta">
      <div className="wide">
        <h2 className="rv">{title}</h2>
        <p className="rv d1">Tell us about your brand, your audience and your goal.</p>
        <Link className="btn rv d2" href={LINKS.inquiry}>
          Start a project <span className="arr">→</span>
        </Link>
      </div>
    </section>
  );
}
