import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Eyebrow, Placeholder, StepHeader } from "@/components/funnel";

export const Route = createFileRoute("/confirmation")({
  head: () => ({
    meta: [
      { title: "You're booked — Droppable Studio" },
      { name: "description", content: "Your call is confirmed. Watch this before we speak." },
      { property: "og:title", content: "You're booked — Droppable Studio" },
      { property: "og:description", content: "Your call is confirmed. Watch this before we speak." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Confirmation,
});

const h2 = "m-0 font-display text-[clamp(24px,3vw,34px)] font-bold leading-[1.15] text-heading";
const h3 = "m-0 font-display text-[19px] font-bold text-heading";

function Card({ children }: { children: ReactNode }) {
  return <div className="flex flex-[1_1_280px] flex-col gap-3 rounded-[14px] border border-border bg-card p-5">{children}</div>;
}

const topics = [
  ["[VIDEO · 2 min]", "Why It Costs [PRICE], and How You Can Pay", "The price, the instalment option, and what the money covers."],
  ["[VIDEO · 3 min]", "How the Day-90 Client Handover Works", "Where the client comes from, who introduces you, and what the project is worth."],
  ["[VIDEO · 3 min]", "What If I Do the Work and It Doesn't Happen?", "The worst case, in plain terms, and what we do about it."],
  ["[VIDEO · 2 min]", "What's Required of You Each Week", "Hours, calls, outreach and posting volume, around a job or studies."],
  ["[VIDEO · 3 min]", "Our Real Numbers", "How many students have signed a client, how many haven't, and why."],
  ["[VIDEO · 2 min]", "How to Check Us Out Properly", "Where to look, what you'll find if you search us, and how to read it."],
] as const;

const results = [
  ["THE BIG WIN", "[VIDEO INTERVIEW — best student result]", "[NAME, starting point, result, timeframe]"],
  ["THE TYPICAL RESULT", "[VIDEO INTERVIEW — an average student]", "[NAME, starting point, result, timeframe]"],
  ["WHEN IT WENT SLOWER", "[VIDEO INTERVIEW — a student who took longer or fell short]", "[NAME, what happened, what they still got from it]"],
] as const;

const steps = [
  ["01", "Watch the videos above", "Cost and the handover first. Bring whatever is still unclear."],
  ["02", "Send your three best pieces", "Reply to the confirmation message with links. Lorenzo reviews them first."],
  ["03", "Bring your decision-maker", "If a partner or parent has a say, have them on the call."],
] as const;

function Confirmation() {
  return (
    <div className="min-h-screen">
      <StepHeader label="YOUR CALL IS CONFIRMED" />
      <main className="mx-auto flex max-w-[980px] flex-col gap-14 px-6 pt-6 pb-20">
        <section className="flex flex-col items-center gap-4 text-center">
          <Eyebrow>Call booked · [DATE, TIME, TIMEZONE]</Eyebrow>
          <h1 className="m-0 font-display text-[clamp(28px,4vw,46px)] font-bold leading-[1.1] text-heading">
            You're Booked. Watch This Before We Speak.
          </h1>
          <p className="m-0 max-w-[660px]">
            You're going to research us before the call. Good. This page gives you everything, including the parts most
            programmes hide, so you arrive knowing whether this is for you.
          </p>
          <Placeholder className="aspect-video w-full rounded-2xl">
            [MAIN CONFIRMATION VIDEO — Lorenzo and Matteo, 3 to 5 min: thanks, how to research us, the real risks, what's below]
          </Placeholder>
          <p className="m-0 text-[15px] text-muted-foreground">
            The call link is in your email and WhatsApp. The answers to the questions you're about to Google are below.
          </p>
        </section>

        <section className="flex flex-col gap-[22px]">
          <div className="flex flex-col gap-2.5 text-center">
            <Eyebrow>Common questions</Eyebrow>
            <h2 className={h2}>Important Topics Before Our Call</h2>
          </div>
          <div className="flex flex-wrap gap-[18px]">
            {topics.map(([v, t, d]) => (
              <Card key={t}>
                <Placeholder className="aspect-video">{v}</Placeholder>
                <h3 className={h3}>{t}</h3>
                <p className="m-0 text-[15px]">{d}</p>
              </Card>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-[22px]">
          <div className="flex flex-col items-center gap-2.5 text-center">
            <Eyebrow>Student results</Eyebrow>
            <h2 className={h2}>The Full Picture, Not the Highlight Reel</h2>
          </div>
          <div className="flex flex-wrap gap-[18px]">
            {results.map(([k, v, d]) => (
              <Card key={k}>
                <div className="font-display text-[13px] font-semibold tracking-[0.14em] text-link">{k}</div>
                <Placeholder className="aspect-video">{v}</Placeholder>
                <p className="m-0 text-[15px]">{d}</p>
              </Card>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-[22px]">
          <div className="flex flex-col gap-2.5 text-center">
            <Eyebrow>Don't take our word for it</Eyebrow>
            <h2 className={h2}>Check Us Yourself</h2>
          </div>
          <div className="flex flex-wrap gap-[18px]">
            <Placeholder className="min-h-[130px] flex-[1_1_280px]">[PAYMENT DISPUTE / REFUND RATE — processor screenshot]</Placeholder>
            <Placeholder className="min-h-[130px] flex-[1_1_280px]">[BRAND CLIENTS — logos, with their sign-off]</Placeholder>
            <Placeholder className="min-h-[130px] flex-[1_1_280px]">[PUBLIC REVIEWS — link to where students post unprompted]</Placeholder>
          </div>
        </section>

        <section className="flex flex-col gap-3.5 rounded-2xl border border-primary bg-highlight p-8">
          <Eyebrow>The commitment, in plain terms</Eyebrow>
          <h2 className="m-0 font-display text-[clamp(22px,2.8vw,30px)] font-bold leading-[1.2] text-heading">
            How "We Hand You a Client" Actually Works
          </h2>
          <ul className="m-0 flex list-disc flex-col gap-2.5 pl-5 text-base">
            <li><strong className="text-heading">What you do:</strong> the calls, the portfolio work, the outreach plan and your recorded sales calls, for 90 days.</li>
            <li><strong className="text-heading">What we do:</strong> on day 90, introduce you to a brand for a paid project worth at least [MINIMUM PROJECT VALUE].</li>
            <li><strong className="text-heading">Why we can:</strong> the studio sells campaigns to brands every month. [HOW HANDOVER CLIENTS ARE SOURCED]</li>
            <li><strong className="text-heading">If we can't deliver on time:</strong> [WHAT HAPPENS — written into your agreement]</li>
          </ul>
          <p className="m-0 text-sm text-muted-foreground">
            A service commitment, not an income promise. You'll see the full terms before you pay anything.
          </p>
        </section>

        <section className="flex flex-col gap-[22px]">
          <h2 className={`${h2} text-center`}>Three Things to Do Before the Call</h2>
          <div className="flex flex-wrap gap-[18px]">
            {steps.map(([n, t, d]) => (
              <Card key={n}>
                <div className="font-display text-[15px] font-bold text-link">{n}</div>
                <h3 className={h3}>{t}</h3>
                <p className="m-0 text-[15px]">{d}</p>
              </Card>
            ))}
          </div>
          <p className="m-0 text-center text-[15px]">
            We'll remind you 24 hours, 2 hours and 10 minutes before. Can't make it? Reschedule from the confirmation email.
          </p>
        </section>

        <p className="m-0 text-center text-[13px] text-muted-foreground">
          Results are not typical and depend on individual effort. The client introduction is subject to the programme terms. © 2026 Droppable Studio.
        </p>
      </main>
    </div>
  );
}
