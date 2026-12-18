import type { Metadata } from "next";
import Marquee from "@/components/Marquee";
import Reveals from "@/components/Reveals";
import ConfirmChecklist, { CopyNumber } from "@/components/mentorship/ConfirmChecklist";
import ProofWall from "@/components/mentorship/ProofWall";
import { MtFoot, MtHead, MtHeader, MtVideo } from "@/components/mentorship/Parts";
import {
  CALLER,
  CASE_STUDIES,
  CONFIRM_STEPS,
  CONFIRM_VIDEO,
  DISCLAIMER,
  PROOF_WALL,
  STUDIO_PROOF,
  TOPICS,
} from "@/config/mentorship";

export const metadata: Metadata = {
  title: "You're booked — Droppable Studio mentorship",
  description: "Your call is booked. Follow the steps to confirm it.",
  robots: { index: false, follow: false },
};

export default function MentorshipConfirmedPage() {
  // sections still waiting on real content stay hidden until it's filled in
  const hasMedia = (v: { src?: string; wistia?: string }) => Boolean(v.src || v.wistia);
  const caseStudiesReady = CASE_STUDIES.some((c) => hasMedia(c.video) && !c.title.includes("["));
  const tiersReady = STUDIO_PROOF.every((t) => hasMedia(t.shot));
  const { watch, accept, save, story } = CONFIRM_STEPS;

  const steps = [
    { title: watch.title, body: watch.body, media: <MtVideo slot={CONFIRM_VIDEO} /> },
    {
      title: accept.title,
      body: accept.body,
      media: (
        <div className="mt-invite">
          <img
            src={accept.shot.src}
            width={accept.shot.w}
            height={accept.shot.h}
            alt={accept.shot.alt}
            loading="lazy"
            decoding="async"
          />
          <span className="mt-invite-ring" aria-hidden="true" />
        </div>
      ),
    },
    {
      title: save.title,
      media: (
        <div className="mt-caller">
          <div className="mt-caller-shot">
            <img
              src={CALLER.whatsapp.src}
              width={CALLER.whatsapp.w}
              height={CALLER.whatsapp.h}
              alt={CALLER.whatsapp.alt}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="mt-caller-info">
            <span className="mt-tag">Who&apos;s calling you</span>
            <p className="mt-caller-name">{CALLER.name}</p>
            <p className="mt-caller-role">{CALLER.role}</p>
            <CopyNumber phone={CALLER.phone} placeholder="[MATTEO'S NUMBER]" />
            <p className="mt-caller-save">
              Save him as <strong>{CALLER.saveAs}</strong>
            </p>
            <p className="mt-caller-note">{save.body}</p>
          </div>
        </div>
      ),
    },
    { title: story.title, body: story.body, media: <MtVideo slot={story.video} /> },
  ];

  return (
    <>
      <MtHeader step="Almost there" />
      <main className="mt mt-flow">
        {/* 1 · the confirmation checklist */}
        <section className="wrap mt-confirm-hero">
          <MtHead
            as="h1"
            eyebrow="Almost there"
            title="Your call is booked."
            accent="Follow the steps below to confirm it."
            underline="own-line"
          >
            <p className="mt-lede">
              Watch Lorenzo&apos;s short video, confirm the calendar invite, save
              Matteo&apos;s number, and watch the story before you speak.
            </p>
          </MtHead>
          <ConfirmChecklist steps={steps} />
        </section>

        {/* 2 · proof we're who we say we are */}
        <section className="mt-section mt-dark dark">
          <div className="wrap">
            <MtHead
              eyebrow="Our own studio"
              title="Proof we sell"
              accent="what we teach."
              underline
            >
              {tiersReady && (
                <p className="mt-lede">
                  Small, average and big deals Lorenzo and Matteo closed themselves,
                  with the full numbers.
                </p>
              )}
            </MtHead>
            {tiersReady && (
            <ul className="mt-tiers">
              {STUDIO_PROOF.map((t, i) => (
                <li key={t.tag} className={`mt-tier rv d${i + 1}${t.hi ? " is-hi" : ""}`}>
                  <span className="mt-pill">{t.tag}</span>
                  <MtVideo slot={t.shot} photo />
                  {t.amount && !t.amount.includes("[") && <p className="mt-tier-amount">{t.amount}</p>}
                  <p className="mt-tier-what">{t.what}</p>
                </li>
              ))}
            </ul>
            )}
          </div>
          <div className="mt-logos mt-logos--tight">
            <p className="mt-tag mt-center">New clients</p>
            <Marquee />
          </div>
          <div className="wrap">
            <p className="mt-fine mt-center">
              Deals from the studio&apos;s own clients. Results vary and are not
              typical or guaranteed.
            </p>
          </div>
        </section>

        {/* 3 · short answers */}
        <section className="mt-section">
          <div className="wrap">
            <MtHead eyebrow="Your questions" title="Short answers" accent="before we speak." underline />
            <ul className="mt-grid3">
              {TOPICS.map((t, i) => (
                <li key={t.title} className={`mt-topic mt-topic--short rv d${(i % 3) + 1}`}>
                  <MtVideo slot={t.video} />
                  <h3>{t.title}</h3>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 4 · client case studies: hidden until a real video is in */}
        {caseStudiesReady && (
        <section className="mt-section mt-tint">
          <div className="wrap">
            <MtHead eyebrow="From our clients" title="Hear it from the brands" accent="who paid us." underline />
            <ul className="mt-grid3">
              {CASE_STUDIES.map((c, i) => (
                <li key={c.title} className={`mt-topic mt-topic--short rv d${i + 1}`}>
                  <MtVideo slot={c.video} />
                  <h3>{c.title}</h3>
                </li>
              ))}
            </ul>
            <p className="mt-fine mt-center">
              Real clients of the studio. Results vary and are not typical or guaranteed.
            </p>
          </div>
        </section>
        )}

        {/* 5 · member wins: the full gallery */}
        <section className="mt-section mt-dark dark mt-final">
          <div className="wrap">
            <MtHead eyebrow="Member wins" title="Real messages" accent="from real members." underline />
          </div>
          <ProofWall shots={PROOF_WALL} rows={3} placeholders />
          <div className="wrap">
            <p className="mt-fine mt-center">
              Screenshots from member chats, payments and invoices. Results vary,
              are not typical or guaranteed, and depend on effort and market conditions.
            </p>
          </div>
        </section>
      </main>
      <MtFoot note={DISCLAIMER} />
      <Reveals />
    </>
  );
}
