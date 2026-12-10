import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { submitApplication } from "@/lib/apply.functions";
import { StepHeader } from "@/components/funnel";

export const Route = createFileRoute("/apply")({
  head: () => ({
    meta: [
      { title: "Apply — Droppable Studio" },
      { name: "description", content: "Two minutes. Apply for Droppable Studio and pick a call time." },
      { property: "og:title", content: "Apply — Droppable Studio" },
      { property: "og:description", content: "Two minutes. Apply for Droppable Studio and pick a call time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Apply,
});

const label = "flex flex-col gap-2 font-display text-[15px] font-semibold text-heading";
const hint = "font-sans text-[13px] font-normal text-muted-foreground";

function Select({
  title,
  name,
  help,
  options,
  required,
  onChange,
}: {
  title: string;
  name: string;
  help?: ReactNode;
  options: string[];
  required?: boolean;
  onChange?: () => void;
}) {
  return (
    <label className={label}>
      {title}
      {help && <span className={hint}>{help}</span>}
      <select className="field" name={name} required={required} defaultValue={required ? "" : undefined} onChange={onChange}>
        {required && (
          <option value="" disabled>
            Choose one
          </option>
        )}
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

function Apply() {
  const navigate = useNavigate();
  const submit = useServerFn(submitApplication);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const sendPartial = () => {
    if (!formRef.current) return;
    const fd = Object.fromEntries(new FormData(formRef.current)) as Record<string, string>;
    submit({ data: { ...fd, status: "partial" } as never }).catch(() => {});
  };
  return (
    <div className="min-h-screen">
      <StepHeader label="STEP 1 OF 2 · APPLICATION" width="max-w-[760px]" />
      <main className="mx-auto flex max-w-[760px] flex-col gap-7 px-6 pt-6 pb-20">
        <div className="flex flex-col gap-2.5">
          <h1 className="m-0 font-display text-[clamp(28px,4vw,40px)] font-bold leading-[1.12] text-heading">
            Apply for Droppable Studio
          </h1>
          <p className="m-0">Two minutes. Honest answers get you a better call. We read every one before we speak to you.</p>
        </div>
        <form
          ref={formRef}
          onSubmit={(e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
            setSending(true);
            setError(null);
            submit({ data: { ...fd, status: "complete" } as never })
              .then((r) => {
                if (r.ok) void navigate({ to: "/book" });
                else setError("Something went wrong sending your application. Please try again.");
              })
              .catch(() => setError("Please check your name and email, then try again."))
              .finally(() => setSending(false));
          }}
          className="flex flex-col gap-[22px] rounded-2xl border border-border bg-card p-8"
        >
          <div className="flex flex-wrap gap-[18px]">
            <label className={`${label} flex-[1_1_240px]`}>
              Full name
              <input className="field" type="text" name="name" autoComplete="name" required />
            </label>
            <label className={`${label} flex-[1_1_240px]`}>
              Email
              <input className="field" type="email" name="email" autoComplete="email" required />
            </label>
          </div>
          <div className="flex flex-wrap gap-[18px]">
            <label className={`${label} flex-[1_1_240px]`}>
              WhatsApp number
              <input className="field" type="tel" name="phone" autoComplete="tel" />
            </label>
            <label className={`${label} flex-[1_1_240px]`}>
              Instagram or portfolio link
              <input className="field" type="url" name="portfolio" placeholder="https://" />
            </label>
          </div>
          <Select
            title="Where are you right now?"
            name="stage"
            options={[
              "I make AI visuals but have never been paid for them",
              "I've done a few small paid jobs",
              "I have clients but can't get past low prices",
              "I earn from another creative or marketing skill and want to add AI",
              "I haven't started with AI tools yet",
            ]}
          />
          <Select
            title="What do you earn from AI creative work in a typical month?"
            name="income"
            options={["Nothing yet", "Under $500", "$500 to $2,000", "Over $2,000"]}
          />
          <Select
            title="If the mentorship turns out to be the right fit, are you in a position to invest around $3k over 3 months?"
            name="invest"
            required
            onChange={sendPartial}
            options={["Yes", "Yes, with a payment plan", "Not right now"]}
          />
          <Select
            title="If you're accepted, how soon could you start?"
            name="timeline"
            required
            options={["This week", "Within two weeks", "Within 30 days", "I'm just researching"]}
          />
          <Select
            title="How many hours a week can you commit for the next 90 days?"
            name="hours"
            options={["Under 5", "5 to 10", "10 to 20", "20 or more"]}
          />
          <label className={label}>
            What's stopping you from signing clients today?
            <span className={hint}>Outreach, pricing, sales calls, positioning, confidence. Be specific.</span>
            <textarea className="field" name="bottleneck" rows={4} />
          </label>
          <Select
            title="If we're a fit, does anyone else need to agree before you invest in this?"
            name="decision"
            help="A partner, parent or co-founder. If yes, bring them to the call."
            options={["No, it's my decision", "Yes, and they can join the call", "Yes, and they can't join the call"]}
          />
          {error && <div role="alert" className="text-center text-[14px] text-red-400">{error}</div>}
          <button type="submit" disabled={sending} className="cta cursor-pointer disabled:opacity-60">
            {sending ? "Sending…" : "Submit and Pick a Call Time"}
          </button>
          <div className={`${hint} text-center`}>
            We only use your details to review this application and contact you about it. <a href="/">Privacy Policy</a>
          </div>
        </form>
      </main>
    </div>
  );
}
