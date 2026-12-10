import type { Metadata } from "next";
import { MtHeader } from "@/components/mentorship/Parts";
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
              Apply for the <em>mentorship.</em>
            </h1>
            <p className="mt-lede">
              Two minutes. Honest answers get you a better call. We read every
              one before we speak to you.
            </p>
          </div>
          <MentorshipForm />
        </div>
      </main>
    </>
  );
}
