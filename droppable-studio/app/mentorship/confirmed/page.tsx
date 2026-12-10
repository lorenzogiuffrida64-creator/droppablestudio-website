import type { Metadata } from "next";
import Reveals from "@/components/Reveals";
import { MtFoot, MtHead, MtHeader, MtVideo } from "@/components/mentorship/Parts";
import {
  BEFORE_CALL,
  CONFIRM_VIDEO,
  DISCLAIMER,
  HOW_IT_WORKS,
  PROOF,
  RESULTS,
  TOPICS,
} from "@/config/mentorship";

export const metadata: Metadata = {
  title: "You're booked — Droppable Studio mentorship",
  description: "Your call is confirmed. Watch this before we speak.",
  robots: { index: false, follow: false },
};

export default function MentorshipConfirmedPage() {
  return (
    <>
      <MtHeader step="Your call is confirmed" />
      <main className="mt mt-flow">
        {/* 1 · the urgency video */}
        <section className="wrap mt-confirm-hero">
          <MtHead
            as="h1"
            eyebrow="Your call is confirmed"
            title="You're booked."
            accent="Lorenzo is expecting you."
          >
            <p className="mt-lede">
              Watch this video before anything else. It&apos;s 2 minutes and tells
              you exactly what happens on the call and what to have ready.
            </p>
          </MtHead>
          <div className="mt-hero-media">
            <MtVideo slot={CONFIRM_VIDEO} />
          </div>
          <p className="mt-note mt-center">
            The call link is in your email. The answers to what you&apos;re about
            to Google are below.
          </p>
        </section>

        {/* 2 · common questions */}
        <section className="mt-section">
          <div className="wrap">
            <MtHead eyebrow="Common questions" title="Worth knowing" accent="before the call." />
            <ul className="mt-grid3">
              {TOPICS.map((t, i) => (
                <li key={t.title} className={`mt-topic rv d${(i % 3) + 1}`}>
                  <MtVideo slot={t.video} />
                  <h3>{t.title}</h3>
                  <p>{t.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 3 · student results */}
        <section className="mt-section mt-dark dark">
          <div className="wrap">
            <MtHead eyebrow="Student results" title="The full picture," accent="not the highlight reel." />
            <ul className="mt-grid3">
              {RESULTS.map((r, i) => (
                <li key={r.tag} className={`mt-topic rv d${i + 1}`}>
                  <span className="mt-tag">{r.tag}</span>
                  <MtVideo slot={r.video} />
                  <p>{r.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4 · check us yourself */}
        <section className="mt-section">
          <div className="wrap">
            <MtHead eyebrow="Don't take our word for it" title="Check us" accent="yourself." />
            <ul className="mt-grid3">
              {PROOF.map((p, i) => (
                <li key={p.title} className={`mt-card mt-proof rv d${i + 1}`}>
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5 · the commitment in plain terms */}
        <section className="mt-section mt-tint">
          <div className="wrap mt-narrow">
            <MtHead
              eyebrow="The commitment, in plain terms"
              title="How “we hand you a client”"
              accent="actually works."
            />
            <dl className="mt-terms rv">
              {HOW_IT_WORKS.map((r) => (
                <div key={r.k}>
                  <dt>{r.k}</dt>
                  <dd>{r.v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-fine mt-center">
              A service commitment, not an income promise. You&apos;ll see the full
              terms before you pay anything.
            </p>
          </div>
        </section>

        {/* 6 · before the call */}
        <section className="mt-section">
          <div className="wrap">
            <MtHead title="Three things to do" accent="before the call." />
            <ol className="mt-days">
              {BEFORE_CALL.map((s, i) => (
                <li key={s.title} className={`mt-card rv d${i + 1}`}>
                  <span className="mt-num">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
            <p className="mt-note mt-center">
              We&apos;ll remind you 24 hours, 2 hours and 10 minutes before.
              Can&apos;t make it? Reschedule from the confirmation email.
            </p>
          </div>
        </section>
      </main>
      <MtFoot note={DISCLAIMER} />
      <Reveals />
    </>
  );
}
