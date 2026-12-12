import type { Metadata } from "next";
import { MtHead, MtHeader } from "@/components/mentorship/Parts";
import BookingEmbed from "@/components/mentorship/BookingEmbed";

export const metadata: Metadata = {
  title: "Book your call — Droppable Studio mentorship",
  description: "Pick a time to speak with Matteo and Lorenzo about your 90 days.",
  robots: { index: false, follow: false },
};

export default function MentorshipBookPage() {
  return (
    <>
      <MtHeader step="Step 2 of 2 · Book your call" />
      <main className="mt mt-flow">
        <div className="wrap mt-book-col">
          <MtHead
            as="h1"
            eyebrow="Application received"
            title="One step left:"
            accent="pick a time with Matteo and Lorenzo."
            underline="own-line"
          >
            <p className="mt-lede">
              45 minutes. We look at your work, map your 90 days, and tell you
              straight whether we can hand you a client.
            </p>
          </MtHead>
          <BookingEmbed />
        </div>
      </main>
    </>
  );
}
