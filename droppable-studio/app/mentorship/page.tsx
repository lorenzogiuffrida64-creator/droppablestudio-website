import type { Metadata } from "next";
import Marquee from "@/components/Marquee";
import Reveals from "@/components/Reveals";
import {
  ApplyButton,
  MtFoot,
  MtHead,
  MtHeader,
  MtVideo,
  Scribble,
} from "@/components/mentorship/Parts";
import ProofWall from "@/components/mentorship/ProofWall";
import {
  COMMITMENT,
  DAYS,
  DISCLAIMER,
  FIT,
  FORK,
  HERO,
  PROOF_WALL,
  RECEIPTS,
  STORY,
} from "@/config/mentorship";

const title = "Build your AI creative agency — Droppable Studio";
const description =
  "Build your AI creative agency inside a working studio. On day 90, we personally hand you a client.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function MentorshipPage() {
  return (
    <>
      <MtHeader cta />

      <main className="mt">
        {/* 1 · hero + intro film */}
        <section className="mt-hero" id="top">
          <div className="wrap">
            <p className="eyebrow mt-center">{HERO.eyebrow}</p>
            <h1>
              {HERO.headline}{" "}
              <Scribble italic block>{HERO.accent}</Scribble>
            </h1>
            <p className="mt-lede">{HERO.sub}</p>
            <div className="mt-hero-media">
              <MtVideo slot={HERO.video} />
            </div>
            <div className="mt-hero-cta">
              <ApplyButton>{HERO.cta}</ApplyButton>
            </div>
          </div>
        </section>

        {/* 2 · the 90 days */}
        <section className="mt-section" id="how">
          <div className="wrap">
            <MtHead eyebrow="The 90 days" title="Direct, sell and" accent="get handed a client." underline />
            <ol className="mt-days">
              {DAYS.map((d, i) => (
                <li
                  key={d.when}
                  className={`mt-card rv d${i + 1}${i === DAYS.length - 1 ? " is-hi" : ""}`}
                >
                  <span className="mt-tag">{d.when}</span>
                  <h3>{d.title}</h3>
                  <p>{d.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 3 · the receipts */}
        <section className="mt-section mt-dark dark">
          <div className="wrap">
            <MtHead
              eyebrow="The receipts"
              title="We can hand you clients because we have them."
              oneLine
            />
          </div>
          <div className="mt-logos">
            <Marquee />
          </div>
          <div className="wrap">
            <ul className={`mt-grid3${RECEIPTS.length === 1 ? " is-single" : ""}`}>
              {RECEIPTS.map((r, i) => (
                <li key={r.video.label} className={`mt-receipt rv d${i + 1}`}>
                  <MtVideo slot={r.video} />
                  <h3>{r.title}</h3>
                </li>
              ))}
            </ul>
          </div>
          <ProofWall shots={PROOF_WALL.filter((s) => s.landing)} />
          <div className="wrap">
            <p className="mt-fine mt-center">
              Student results are real examples of what&apos;s possible, not
              guarantees. Outcomes depend on individual effort.
            </p>
            <div className="mt-center-row">
              <ApplyButton />
            </div>
          </div>
        </section>

        {/* 4 · is it for you */}
        <section className="mt-section">
          <div className="wrap">
            <MtHead eyebrow="Is this for you?" title="Selective," accent="for a reason." underline>
              <p className="mt-lede">We put our name on every creative we introduce to a brand.</p>
            </MtHead>
            <div className="mt-fit">
              <div className="mt-card is-hi rv d1">
                <h3>This is for you if</h3>
                <ul className="mt-list mt-list--yes">
                  {FIT.yes.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-card rv d2">
                <h3>This is not for you if</h3>
                <ul className="mt-list mt-list--no">
                  {FIT.no.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 5 · Lorenzo's story */}
        <section className="mt-section mt-tint">
          <div className="wrap mt-story">
            <div className="mt-story-media rv">
              <MtVideo slot={STORY.photo} ratio="portrait" photo />
            </div>
            <div className="mt-story-text rv d1">
              <p className="eyebrow">My story</p>
              <h2>
                <Scribble>{STORY.title}</Scribble>
              </h2>
              <p>{STORY.paras[0]}</p>
              <blockquote>“{STORY.quote}”</blockquote>
              <p>{STORY.paras[1]}</p>
              <p className="mt-strong">{STORY.paras[2]}</p>
              <p className="mt-sign">Lorenzo</p>
            </div>
          </div>
        </section>

        {/* 6 · the commitment */}
        <section className="mt-section">
          <div className="wrap mt-narrow">
            <MtHead eyebrow="The commitment" title="Do the 90 days." accent="We hand you a client." underline="own-line">
              <p className="mt-lede">{COMMITMENT.lead}</p>
            </MtHead>
            <div className="mt-card is-hi mt-commit rv">
              <h3>Your side of it</h3>
              <ul className="mt-list mt-list--yes">
                {COMMITMENT.yourSide.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <p className="mt-commit-promise">
                {COMMITMENT.promise}
              </p>
            </div>
            <p className="mt-fine mt-center">{COMMITMENT.fine}</p>
          </div>
        </section>

        {/* 7 · the fork + final CTA */}
        <section className="mt-section mt-dark dark mt-final">
          <div className="wrap">
            <MtHead
              eyebrow="Ninety days from now"
              title="You'll be in"
              accent="one of two places."
              underline
            />
            <div className="mt-fork">
              {FORK.map((f, i) => (
                <div key={f.tag} className={`mt-card rv d${i + 1}${i === 1 ? " is-hi" : ""}`}>
                  <span className="mt-tag">{f.tag}</span>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-center-row">
              <ApplyButton>Apply for the mentorship</ApplyButton>
            </div>
          </div>
        </section>
      </main>

      <MtFoot note={DISCLAIMER} />
      <Reveals />
    </>
  );
}
