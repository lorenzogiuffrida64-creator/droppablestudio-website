import type { Metadata } from "next";
import { MtHeader, Scribble } from "@/components/mentorship/Parts";
import MentorshipForm from "@/components/mentorship/MentorshipForm";

export const metadata: Metadata = {
  title: "Apply — Droppable Studio mentorship",
  description: "Two minutes. Apply for the Droppable Studio mentorship and pick a call time.",
  robots: { index: false, follow: false },
};

export default function MentorshipApplyPage() {
  return (
    <>
      <MtHeader step="Step 1 of 2 · Application" />
      <main className="mt mt-flow">
        <div className="wrap mt-form-col">
          <div className="mt-flow-head">
            <h1>
              Apply for the <Scribble>mentorship.</Scribble>
            </h1>
            <p className="mt-lede">
              It takes 2 minutes. The more honest the answers, the better the
              call. Talk soon.
            </p>
          </div>
          <MentorshipForm />
        </div>
      </main>
    </>
  );
}
