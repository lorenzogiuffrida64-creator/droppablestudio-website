import { createFileRoute, Link } from "@tanstack/react-router";
import { Eyebrow, Placeholder, StepHeader } from "@/components/funnel";

export const Route = createFileRoute("/book")({
  head: () => ({
    meta: [
      { title: "Book your call — Droppable Studio" },
      { name: "description", content: "Pick a time to speak with Matteo about your 90 days at Droppable Studio." },
      { property: "og:title", content: "Book your call — Droppable Studio" },
      { property: "og:description", content: "Pick a time to speak with Matteo about your 90 days at Droppable Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Book,
});

function Book() {
  return (
    <div className="min-h-screen">
      <StepHeader label="STEP 2 OF 2 · BOOK YOUR CALL" />
      <main className="mx-auto flex max-w-[980px] flex-col gap-8 px-6 pt-6 pb-[72px]">
        <div className="flex flex-col items-center gap-3 text-center">
          <Eyebrow>Application received</Eyebrow>
          <h1 className="m-0 font-display text-[clamp(28px,4vw,44px)] font-bold leading-[1.1] text-heading">
            One Step Left: Pick a Time to Speak With Matteo
          </h1>
          <p className="m-0 max-w-[620px]">
            45 minutes. We look at your work, map your 90 days, and tell you straight whether we can hand you a client.
          </p>
        </div>
        <Placeholder className="min-h-[520px] rounded-2xl p-6 text-sm">
          [CALENDAR EMBED — next 3 days only, 45-min slots. On booking, redirect to the confirmation page]
        </Placeholder>
        <div className="text-center text-sm">
          <Link to="/confirmation">Preview the confirmation page</Link>
        </div>
      </main>
    </div>
  );
}
