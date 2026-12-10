"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { TRACKING_ON } from "@/config/features";
import { isValidDialCode } from "@/config/countryCodes";
import CountryCodeField from "@/components/CountryCodeField";
import Skel from "@/components/Skel";
import Marquee from "@/components/Marquee";
import ReelCarousel from "@/components/ReelCarousel";
import { LINKS } from "@/config/links";
import { WORK } from "@/config/work";
import { INQUIRY_TYPES, type InquiryType } from "@/config/inquiry";
import { attribution, track, visitorId } from "@/lib/track";

/* the welcome screen's proof: every live reel, then the brands behind them */
const SHOWCASE = WORK.filter((w) => Boolean(w.video));

/* budget tiers — kept exactly as the original form */
const BUDGETS = ["400-1.5k$", "1.5k-5k$", "5k-20k$", "20k-50k$"];

/* ---------- the climax: one small question per screen ----------
   `name` == the exact label in the notification email, so the Resend
   notification (app/api/inquiry/route.ts) reproduces the brief in order.
   The sequence is a deliberate climb: frictionless entry → self-persuasion →
   future-pacing → qualification → the "why us" peak, contact asked late. */
type Step = (
  | {
      kind: "choice";
      name: string;
      q: ReactNode;
      variant: "seg" | "chips";
      options: string[];
      required: boolean;
      /* an optional aside revealed only when a given option is selected —
         e.g. steering long-horizon leads away from booking a call now */
      note?: { when: string; text: ReactNode };
    }
  | {
      kind: "text";
      name: string;
      q: ReactNode;
      placeholder: string;
      multiline?: boolean;
      required: boolean;
    }
  | { kind: "contact"; q: ReactNode }
  | { kind: "call"; q: ReactNode }
) & {
  /* kept in the sequence but not shown — flip off to bring the step back */
  hidden?: boolean;
};

/* the 1–10 scales render as compact wrapping chips */
const SCALE = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];

const ALL_STEPS: Step[] = [
  {
    kind: "choice",
    name: "Industry",
    q: (
      <>
        What are we putting in the <em>feed?</em>
      </>
    ),
    variant: "chips",
    options: [
      "Skincare",
      "Fashion",
      "Real Estate",
      "Music",
      "Hospitality",
      "Enterprise",
      "Other",
    ],
    required: true,
  },
  {
    kind: "text",
    name: "What does your brand do, and who is it for?",
    q: (
      <>
        What does your brand do, and who&apos;s it <em>for?</em>
      </>
    ),
    placeholder: "A few words on what you make and exactly who it's for",
    required: true,
  },
  {
    kind: "choice",
    name: "#1 result wanted from this campaign",
    q: (
      <>
        What&apos;s the #1 result you want from <em>this campaign?</em>
      </>
    ),
    variant: "chips",
    options: [
      "More sales",
      "Brand awareness",
      "Launch a new product",
      "Beat a competitor",
      "Other",
    ],
    required: true,
  },
  {
    kind: "text",
    name: "What changes in the business in 90 days if this works",
    q: (
      <>
        If this works exactly how you picture it, what changes in your business
        in <em>90 days?</em>
      </>
    ),
    placeholder: "Paint the picture, where's the brand once this lands?",
    multiline: true,
    required: true,
  },
  {
    kind: "text",
    name: "What they've already tried, and why it didn't work",
    q: (
      <>
        What have you already tried to get there, and why{" "}
        <em>didn&apos;t it land?</em>
      </>
    ),
    placeholder: "Agencies, in-house, ads, creators… what fell short?",
    multiline: true,
    required: true,
  },
  {
    kind: "choice",
    name: "Urgency (1–10)",
    q: (
      <>
        How urgent is fixing this <em>right now?</em>
      </>
    ),
    variant: "chips",
    options: SCALE,
    required: true,
  },
  {
    kind: "text",
    name: "Why AI, and why now?",
    q: (
      <>
        Why AI, <em>why now</em>, what made you look this way?
      </>
    ),
    placeholder: "Your answer here…",
    required: true,
  },
  {
    kind: "choice",
    name: "What they're prepared to invest",
    q: (
      <>
        To make this actually happen, what are you prepared to <em>invest?</em>
      </>
    ),
    variant: "chips",
    options: BUDGETS,
    required: true,
    /* prices off the form for the moment */
    hidden: true,
  },
  {
    kind: "choice",
    name: "When are you ready to start?",
    q: (
      <>
        When are you ready to start <em>scaling the brand?</em>
      </>
    ),
    variant: "seg",
    options: ["Immediately", "This week", "This month"],
    required: true,
  },
  {
    kind: "contact",
    q: (
      <>
        Who&apos;s the studio <em>replying to?</em>
      </>
    ),
  },
  {
    kind: "text",
    name: "Why Droppable specifically?",
    q: (
      <>
        Last one that matters, why <em>Droppable</em> specifically? What made
        you stop scrolling on us?
      </>
    ),
    placeholder: "Be honest, what pulled you in?",
    multiline: true,
    required: true,
  },
  {
    kind: "call",
    q: (
      <>
        Work with <em>us</em>
      </>
    ),
  },
];

const STEPS = ALL_STEPS.filter((s) => !s.hidden);

const CONTACT_REQUIRED = [
  "First Name",
  "Last Name",
  "Email",
  "Phone Number",
  "Company (preferred)",
];

type Answers = Record<string, string>;
type Errors = Record<string, string>;
type Status = "idle" | "submitting" | "done" | "error";

const isEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);

/* a stable, readable name per step for analytics (the audit's drop-off table) */
const stepName = (s: Step) =>
  s.kind === "contact"
    ? "Contact details"
    : s.kind === "call"
      ? "Book a call"
      : s.name;

/* sandbox runs (/inquiry?sandbox=1) never reach the audit */
const inSandbox = () =>
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("sandbox");

function ftrack(event: string, props: Record<string, string | number | boolean | undefined>) {
  if (TRACKING_ON && !inSandbox()) track(event, props);
}

/* the same brief without its Calendly step — for the hidden /brief page we
   send by hand to leads whose call is already on the calendar */
const STEPS_NO_CALL = STEPS.filter((s) => s.kind !== "call");

export default function InquiryForm({
  callBooked = false,
  type,
}: {
  /* the call was booked outside this form, so skip the Calendly step */
  callBooked?: boolean;
  type?: InquiryType;
} = {}) {
  const steps = callBooked ? STEPS_NO_CALL : STEPS;
  const contactIndex = steps.findIndex((s) => s.kind === "contact");
  const [started, setStarted] = useState(false);

  /* analytics: one random id per form fill (in memory only, never stored on
     the device) ties the step events together so the audit can tell where
     each fill stopped; timers measure time per step and in total */
  const fsRef = useRef<string | null>(null);
  const fs = () => (fsRef.current ||= crypto.randomUUID());
  const startedAt = useRef(0);
  const stepShownAt = useRef(0);
  const inquiryType = type ? INQUIRY_TYPES[type] : "Brand project";

  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    ftrack("form_open", { fs: fs(), type: inquiryType, brief: callBooked });
  }, []);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({ "Phone Code": "+39" });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  /* the Calendly booking's API URIs — sent with the inquiry so the server can
     fold the call details into the same notification email */
  const [booking, setBooking] = useState<{
    event: string;
    invitee: string;
  } | null>(null);
  const booked = booking !== null;

  /* sandbox: /inquiry?sandbox=1 runs the real flow (Calendly included) but
     never POSTs the brief, and adds a bar to jump straight to the booked
     screen — for testing without emailing the studio. "fail" fakes a
     failed send so the retry path can be checked too. */
  const [sandbox, setSandbox] = useState(false);
  const sandboxFail = useRef(false);
  useEffect(() => {
    setSandbox(new URLSearchParams(window.location.search).has("sandbox"));
  }, []);

  function simulateBooking(fail: boolean) {
    sandboxFail.current = fail;
    setStarted(true);
    setBooking({ event: "", invitee: "" });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* Calendly's own page height — its "Enter details" screen is taller than
     the date picker, so a fixed-height iframe clips it and traps scrolling */
  const [calendlyHeight, setCalendlyHeight] = useState<number | null>(null);

  /* Calendly posts "calendly.page_height" as its content resizes, and
     "calendly.event_scheduled" once a slot is booked, carrying the
     scheduled event + invitee URIs */
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== "https://calendly.com") return;
      if (e.data?.event === "calendly.page_height") {
        const h = parseInt(String(e.data.payload?.height ?? ""), 10);
        /* mid-transition it briefly reports ~2–26px; ignore those so the
           iframe never collapses between screens */
        if (h >= 400) setCalendlyHeight(h);
      } else if (e.data?.event === "calendly.event_scheduled") {
        ftrack("call_booked", { fs: fs() });
        setBooking({
          event: String(e.data.payload?.event?.uri ?? ""),
          invitee: String(e.data.payload?.invitee?.uri ?? ""),
        });
        /* the Calendly embed is tall — bring the booked screen into view */
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  /* booking the call IS the send: the call step is last, so the moment
     Calendly confirms a slot the inquiry goes out — Calendly's "Schedule"
     is the only button the visitor needs, and leaving right after loses nothing */
  useEffect(() => {
    if (booking && status === "idle") void submit();
  }, [booking]);

  const total = steps.length;
  const current = steps[step];
  const isLast = step === total - 1;

  /* a "choice" whose selected option is "Other" reveals a free-text field so
     the visitor can name what "Other" is (only the Industry step has it today) */
  const showOther =
    current.kind === "choice" && answers[current.name] === "Other";

  const stepRef = useRef<HTMLDivElement>(null);

  /* step_view each time a new screen of the brief shows */
  useEffect(() => {
    if (!started || booked || status === "done") return;
    stepShownAt.current = Date.now();
    ftrack("form_step_view", {
      fs: fs(),
      step: step + 1,
      step_name: stepName(steps[step]),
      total,
    });
  }, [step, started]);

  /* move focus into each new screen so keyboard + screen-reader users land
     on the first control; the aria-live counter announces the new step */
  useEffect(() => {
    const el = stepRef.current?.querySelector<HTMLElement>(
      "input:not([type=radio]), textarea, [data-step-focus]",
    );
    el?.focus();
  }, [step]);

  /* when "Other" is picked, drop focus straight into the specify field */
  useEffect(() => {
    if (showOther) {
      stepRef.current
        ?.querySelector<HTMLInputElement>(".inq-other input")
        ?.focus();
    }
  }, [showOther]);

  const set = (name: string, value: string) =>
    setAnswers((a) => ({ ...a, [name]: value }));

  function validateStep(i: number): Errors {
    const s = steps[i];
    const e: Errors = {};
    if (s.kind === "contact") {
      for (const k of CONTACT_REQUIRED) {
        if (!(answers[k] ?? "").trim()) e[k] = "Required";
      }
      const email = (answers["Email"] ?? "").trim();
      if (email && !isEmail(email)) e["Email"] = "Enter a valid email";
      if (!isValidDialCode(answers["Phone Code"] ?? ""))
        e["Phone Code"] = "Add your country code";
    } else if (s.kind === "choice") {
      if (s.required && !(answers[s.name] ?? "").trim()) e[s.name] = "Required";
      if (
        answers[s.name] === "Other" &&
        !(answers[`${s.name} — other`] ?? "").trim()
      ) {
        e[`${s.name} — other`] = "Please specify";
      }
    } else if (s.kind === "text" && s.required) {
      if (!(answers[s.name] ?? "").trim()) e[s.name] = "Required";
    }
    return e;
  }

  function goNext() {
    const e = validateStep(step);
    setErrors(e);
    if (Object.keys(e).length) {
      ftrack("form_error", {
        fs: fs(),
        step: step + 1,
        step_name: stepName(current),
        fields: Object.keys(e).join(", ").slice(0, 200),
      });
      return;
    }
    /* the call step only sends once Calendly confirms a booking */
    if (current.kind === "call" && !booked) return;
    ftrack("form_step_complete", {
      fs: fs(),
      step: step + 1,
      step_name: stepName(current),
      total,
      ms: Date.now() - stepShownAt.current,
      /* multiple-choice answers only — never free text */
      answer: current.kind === "choice" ? answers[current.name] : undefined,
    });
    if (contactIndex >= 0 && step >= contactIndex) savePartial(step + 1);
    if (isLast) void submit();
    else setStep((s) => s + 1);
  }

  function goBack() {
    setErrors({});
    ftrack("form_back", { fs: fs(), step: step + 1, step_name: stepName(current) });
    setStep((s) => Math.max(0, s - 1));
  }

  /* from the contact step on, each Next saves the brief so far as a
     "partial" lead (the contact step tells the visitor) — a fill that stops
     before sending still reaches the studio */
  function savePartial(completedStep: number) {
    if (!TRACKING_ON || inSandbox()) return;
    const next = steps[completedStep];
    const code = answers["Phone Code"] ?? "";
    const number = (answers["Phone Number"] ?? "").trim();
    void fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        answers: {
          ...answers,
          "Phone Number": `${code} ${number}`.trim(),
          "Inquiry type": inquiryType,
          _fs: fs(),
          _vid: visitorId(),
          _attr: attribution(),
        },
        step: completedStep + 1,
        step_name: next ? stepName(next) : "Sent",
        total,
      }),
    }).catch(() => {});
  }

  function onFormSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    goNext();
  }

  async function submit() {
    setStatus("submitting");

    /* fold the country code into the single "Phone Number" value so the
       notification reads "Phone Number: +39 328 827 3008" */
    const payload: Answers = {
      ...answers,
      "Inquiry type": inquiryType,
      "Strategy call": booked
        ? "Booked via Calendly"
        : callBooked
          ? "Already booked (brief sent via private link)"
          : "Not booked",
      ...(booking && {
        _calendlyEvent: booking.event,
        _calendlyInvitee: booking.invitee,
      }),
    };

    /* fold any "Other" free-text into its choice value, then drop the helper
       key — so the notification reads e.g. "Industry: Other — Pet care" */
    for (const k of Object.keys(payload)) {
      if (!k.endsWith(" — other")) continue;
      const base = k.slice(0, -" — other".length);
      const detail = (payload[k] ?? "").toString().trim();
      if (payload[base] === "Other" && detail) {
        payload[base] = `Other — ${detail}`;
      }
      delete payload[k];
    }

    const code = (payload["Phone Code"] ?? "").toString();
    const number = (payload["Phone Number"] ?? "").toString().trim();
    payload["Phone Number"] = `${code} ${number}`.trim();
    delete payload["Phone Code"];

    if (sandbox) {
      console.info("[sandbox] brief not sent", payload);
      await new Promise((r) => setTimeout(r, 900));
      if (sandboxFail.current) {
        sandboxFail.current = false; // the retry succeeds
        setStatus("error");
      } else {
        setStatus("done");
      }
      return;
    }

    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          /* analytics links: form fill id, consenting visitor id, source */
          _fs: fs(),
          _vid: visitorId(),
          _attr: attribution(),
        }),
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      setStatus("done");
      ftrack("form_submit", {
        fs: fs(),
        type: inquiryType,
        booked: booked || callBooked,
        total_ms: startedAt.current ? Date.now() - startedAt.current : undefined,
      });
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (err) {
      console.error(err);
      ftrack("form_submit_error", { fs: fs(), msg: String(err).slice(0, 120) });
      setStatus("error");
    }
  }

  const sandboxBar = sandbox && (
    <div className="inq-sandbox" role="region" aria-label="Sandbox controls">
      <span>Sandbox · nothing is sent</span>
      <button type="button" onClick={() => simulateBooking(false)}>
        Simulate booking
      </button>
      <button type="button" onClick={() => simulateBooking(true)}>
        Booking + failed send
      </button>
    </div>
  );

  if (!started) {
    /* one screen: the work on top, the ask in the middle, the brands below */
    return (
      <div className="inq-start">
        <section className="inq-start-reels" aria-label="Selected work">
          <ReelCarousel items={SHOWCASE} />
        </section>

        <section className="inquiry inq-start-main">
          <div className="wrap">
            <div className="inq-welcome">
              <h1>
                We&apos;d love to get to know <em>more about you.</em>
              </h1>
              <p>
                Take 3 minutes. The more we understand you, the better we can
                help.
              </p>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  startedAt.current = Date.now();
                  ftrack("form_start", { fs: fs(), type: inquiryType });
                  setStarted(true);
                }}
              >
                Start <span className="arr">→</span>
              </button>
            </div>
          </div>
        </section>

        <section className="inq-clients">
          <div className="wrap">
            <p className="eyebrow">Brands we&rsquo;ve worked with</p>
          </div>
          <Marquee />
        </section>
        {sandboxBar}
      </div>
    );
  }

  /* the moment Calendly confirms a slot, the visitor lands on the booked
     screen with Lorenzo's video — shown immediately, independent of the
     brief's send, so a slow or failed request never hides it. /brief leads
     (call booked elsewhere) get the same screen once their brief is in. */
  if (booked || (callBooked && status === "done")) {
    return (
      <>
        <BookedScreen status={status} onRetry={() => void submit()} />
        {sandboxBar}
      </>
    );
  }

  if (status === "done") {
    return (
      <section className="inquiry">
        <div className="wrap">
          <div className="inq-done">
            <img
              className="inq-king"
              src="/logo-blue.png"
              alt=""
              aria-hidden="true"
            />
            <p className="eyebrow">Submitted</p>
            <h2>
              We&apos;ll be <em>in touch.</em>
            </h2>
            <p>Thank you, your inquiry just landed with the studio.</p>
            <Link className="btn" href="/">
              Back to site
            </Link>
          </div>
        </div>
        {sandboxBar}
      </section>
    );
  }

  return (
    <section className="inquiry">
      <div className="wrap">
        <div className="inq-col">
          {/* progress */}
          <div className="inq-progress">
            <div className="inq-progress-bar" aria-hidden="true">
              <span style={{ transform: `scaleX(${(step + 1) / total})` }} />
            </div>
            <p className="inq-count" aria-live="polite">
              {step + 1} <span>/ {total}</span>
            </p>
          </div>

          <form noValidate onSubmit={onFormSubmit}>
            {/* honeypot — hidden from humans; bots that fill it are dropped server-side */}
            <input
              type="text"
              name="_gotcha"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={answers["_gotcha"] ?? ""}
              onChange={(e) => set("_gotcha", e.target.value)}
              style={{
                position: "absolute",
                left: "-9999px",
                width: 1,
                height: 1,
                opacity: 0,
              }}
            />

            <div className="inq-step" key={step} ref={stepRef}>
              <h1 className="inq-q">{current.q}</h1>

              {current.kind === "text" && (
                <div className="inq-answer">
                  <TextControl
                    name={current.name}
                    value={answers[current.name] ?? ""}
                    onChange={(v) => set(current.name, v)}
                    placeholder={current.placeholder}
                    multiline={current.multiline}
                    required={current.required}
                    error={errors[current.name]}
                  />
                </div>
              )}

              {current.kind === "choice" && (
                <div className="inq-answer">
                  <div
                    className={`${current.variant === "seg" ? "seg" : "chips"}${
                      errors[current.name] ? " invalid" : ""
                    }`}
                    role="radiogroup"
                    aria-label="Choose one"
                  >
                    {current.options.map((opt) =>
                      current.variant === "seg" ? (
                        <label key={opt}>
                          <input
                            type="radio"
                            name={current.name}
                            value={opt}
                            checked={answers[current.name] === opt}
                            onChange={() => set(current.name, opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ) : (
                        <label key={opt} className="chip">
                          <input
                            type="radio"
                            name={current.name}
                            value={opt}
                            checked={answers[current.name] === opt}
                            onChange={() => set(current.name, opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ),
                    )}
                  </div>
                  {errors[current.name] && (
                    <span className="field-error">{errors[current.name]}</span>
                  )}
                  {answers[current.name] === "Other" && (
                    <div className="inq-other">
                      <TextControl
                        name={`${current.name} — other`}
                        value={answers[`${current.name} — other`] ?? ""}
                        onChange={(v) => set(`${current.name} — other`, v)}
                        placeholder="Tell us more"
                        required
                        error={errors[`${current.name} — other`]}
                      />
                    </div>
                  )}
                  {current.note &&
                    answers[current.name] === current.note.when && (
                      <p className="inq-note" role="note">
                        {current.note.text}
                      </p>
                    )}
                </div>
              )}

              {current.kind === "call" && (
                <div className="inq-answer inq-call">
                  <p className="inq-note">
                    {booked
                      ? "You're booked, the invite is in your inbox. Sending your brief to the studio…"
                      : "Pick a slot for your 1:1 strategy call. Booking it sends your brief to the studio."}
                  </p>
                  <div className="inq-calendly-wrap">
                    <Skel light />
                    <iframe
                      className="inq-calendly"
                      /* aria-label, not title: a title shows as a hover
                         tooltip over Calendly's own form */
                      aria-label="Book a 1:1 strategy call"
                      src={calendlySrc(answers)}
                      style={
                        calendlyHeight ? { height: calendlyHeight } : undefined
                      }
                      loading="lazy"
                      data-step-focus
                    />
                  </div>
                </div>
              )}

              {current.kind === "contact" && (
                <div className="inq-answer inq-contact">
                  <TextControl
                    label="First Name"
                    name="First Name"
                    value={answers["First Name"] ?? ""}
                    onChange={(v) => set("First Name", v)}
                    placeholder="Jane"
                    required
                    error={errors["First Name"]}
                  />
                  <TextControl
                    label="Last Name"
                    name="Last Name"
                    value={answers["Last Name"] ?? ""}
                    onChange={(v) => set("Last Name", v)}
                    placeholder="Doe"
                    required
                    error={errors["Last Name"]}
                  />
                  <TextControl
                    label="Email"
                    name="Email"
                    type="email"
                    value={answers["Email"] ?? ""}
                    onChange={(v) => set("Email", v)}
                    placeholder="jane@brand.com"
                    required
                    full
                    error={errors["Email"]}
                  />
                  <div
                    className={`field full${
                      errors["Phone Number"] || errors["Phone Code"]
                        ? " invalid"
                        : ""
                    }`}
                  >
                    <label htmlFor="phone-number">
                      Phone Number
                      <span className="req" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <div className="phone-row">
                      <CountryCodeField
                        id="phone-code"
                        name="Phone Code"
                        value={answers["Phone Code"] ?? "+39"}
                        onChange={(c) => set("Phone Code", c)}
                        invalid={!!errors["Phone Code"]}
                        describedBy={
                          errors["Phone Code"] ? "phone-code-err" : undefined
                        }
                      />
                      <input
                        id="phone-number"
                        name="Phone Number"
                        type="tel"
                        inputMode="tel"
                        placeholder="333 123 4567"
                        value={answers["Phone Number"] ?? ""}
                        onChange={(e) => set("Phone Number", e.target.value)}
                        aria-required
                        aria-invalid={errors["Phone Number"] ? true : undefined}
                        aria-describedby={
                          errors["Phone Number"]
                            ? "phone-number-err"
                            : undefined
                        }
                      />
                    </div>
                    {errors["Phone Code"] && (
                      <span className="field-error" id="phone-code-err">
                        {errors["Phone Code"]}
                      </span>
                    )}
                    {errors["Phone Number"] && (
                      <span className="field-error" id="phone-number-err">
                        {errors["Phone Number"]}
                      </span>
                    )}
                  </div>
                  <TextControl
                    label="Company"
                    name="Company (preferred)"
                    value={answers["Company (preferred)"] ?? ""}
                    onChange={(v) => set("Company (preferred)", v)}
                    placeholder="Acme Inc"
                    required
                    full
                    error={errors["Company (preferred)"]}
                  />
                  <TextControl
                    label="Website"
                    name="Website"
                    value={answers["Website"] ?? ""}
                    onChange={(v) => set("Website", v)}
                    placeholder="acme.com"
                    full
                    error={errors["Website"]}
                  />
                  <TextControl
                    label="Instagram profile or other social media"
                    name="Instagram / social media"
                    value={answers["Instagram / social media"] ?? ""}
                    onChange={(v) => set("Instagram / social media", v)}
                    placeholder="@acme"
                    full
                    error={errors["Instagram / social media"]}
                  />
                  {TRACKING_ON && (
                  <p className="inq-privacy">
                    We use these details only to reply to your inquiry. From
                    here on your answers are saved as you go, so nothing gets
                    lost. <Link href="/privacy-policy">Privacy policy</Link>
                  </p>
                  )}
                </div>
              )}
            </div>

            {/* navigation */}
            <div className="inq-nav">
              {step > 0 && !booked ? (
                <button type="button" className="inq-prev" onClick={goBack}>
                  <span className="arr" aria-hidden="true">
                    ←
                  </span>{" "}
                  Back
                </button>
              ) : (
                <span />
              )}

              <div className="inq-nav-right">
                {current.kind === "choice" && !current.required && (
                  <button
                    type="button"
                    className="inq-skip"
                    onClick={() => {
                      ftrack("form_skip", { fs: fs(), step: step + 1, step_name: stepName(current) });
                      setStep((s) => s + 1);
                    }}
                  >
                    Skip
                  </button>
                )}
                {/* on the call step Calendly's "Schedule" is the send, a call
                    is required: no form button, except a retry if the
                    auto-send failed */}
                {current.kind === "call" && status !== "error" ? (
                  status === "submitting" && (
                    <span className="inq-skip" role="status">
                      Sending…
                    </span>
                  )
                ) : (
                  <button
                    className="btn"
                    type="submit"
                    disabled={status === "submitting"}
                  >
                    {status === "submitting" ? (
                      "Sending…"
                    ) : status === "error" && current.kind === "call" ? (
                      <>
                        Try again <span className="arr">→</span>
                      </>
                    ) : isLast ? (
                      <>
                        Send it to the studio <span className="arr">→</span>
                      </>
                    ) : (
                      <>
                        Next <span className="arr">→</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="inq-foot">
              <span className="inq-reassure">
                No retainers · NDA on request
              </span>
              {status === "error" && (
                <p className="inq-error" role="alert">
                  Something went wrong sending your inquiry. Please try again in
                  a moment.
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
      {sandboxBar}
    </section>
  );
}

/* shown right after a call is booked: Lorenzo's message (captions burned
   in). It tries to play with sound — the Calendly click usually counts as the
   user gesture — and falls back to muted autoplay with a "tap for sound"
   pill when the browser blocks audio. Reduced motion: no autoplay, the
   poster + native controls wait for a tap. */
function BookedScreen({
  status,
  onRetry,
}: {
  status: Status;
  onRetry: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [needsSound, setNeedsSound] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.muted = false;
    v.play().catch(() => {
      v.muted = true;
      setNeedsSound(true);
      v.play().catch(() => {
        /* autoplay fully blocked (e.g. low-power mode): poster + controls */
      });
    });
  }, []);

  function playWithSound() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.currentTime = 0;
    void v.play().catch(() => {});
    setNeedsSound(false);
  }

  return (
    <section className="inquiry">
      <div className="wrap">
        <div className="inq-done inq-booked">
          <p className="eyebrow">You&apos;re booked</p>
          <h2>
            One thing before <em>the call.</em>
          </h2>
          <p>The invite is in your inbox. Watch this first.</p>

          <figure className="inq-booked-media">
            <video
              ref={videoRef}
              className="inq-booked-video"
              src="/booked/c0286.mp4"
              poster="/booked/c0286-poster.jpg"
              controls
              playsInline
              preload="auto"
              width={1280}
              height={720}
              aria-label="A message from Lorenzo before your strategy call"
              onVolumeChange={(e) => {
                if (!e.currentTarget.muted) setNeedsSound(false);
              }}
            />
            {needsSound && (
              <button
                type="button"
                className="inq-booked-sound"
                onClick={playWithSound}
              >
                <span aria-hidden="true">♪</span> Tap for sound
              </button>
            )}
          </figure>

          <p className="inq-booked-status" role="status">
            {status === "submitting" || status === "idle"
              ? "Sending your brief to the studio…"
              : status === "done"
                ? "Your brief is with the studio."
                : "Your call is booked, but your brief didn't send."}
          </p>
          {status === "error" ? (
            <button type="button" className="btn" onClick={onRetry}>
              Send the brief again <span className="arr">→</span>
            </button>
          ) : (
            <Link className="btn" href="/">
              Back to site
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

/* inline Calendly embed, prefilled with the contact step's name + email and
   tinted to the brand (colors apply on Calendly paid plans, ignored otherwise) */
function calendlySrc(answers: Answers) {
  const params = new URLSearchParams({
    embed_type: "Inline",
    embed_domain:
      typeof window !== "undefined"
        ? window.location.host
        : "droppablestudio.com",
    hide_gdpr_banner: "1",
    background_color: "cfd7c7",
    text_color: "1b2c40",
    primary_color: "355070",
    name: `${answers["First Name"] ?? ""} ${answers["Last Name"] ?? ""}`.trim(),
    email: (answers["Email"] ?? "").trim(),
  });
  return `${LINKS.calendly}?${params}`;
}

const idFor = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function TextControl({
  label,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  required,
  full,
  multiline,
  error,
}: {
  label?: string;
  name: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  full?: boolean;
  multiline?: boolean;
  error?: string;
}) {
  const id = idFor(name);
  const errId = error ? `${id}-err` : undefined;
  const shared = {
    id,
    name,
    placeholder,
    value,
    "aria-required": required || undefined,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": errId,
  };
  return (
    <div
      className={`field${full ? " full" : ""}${error ? " invalid" : ""}${
        label ? "" : " field-bare"
      }`}
    >
      {label && (
        <label htmlFor={id}>
          {label}
          {required ? (
            <span className="req" aria-hidden="true">
              *
            </span>
          ) : (
            <span className="opt">optional</span>
          )}
        </label>
      )}
      {multiline ? (
        <textarea
          {...shared}
          rows={4}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={type}
          {...shared}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {error && (
        <span className="field-error" id={errId}>
          {error}
        </span>
      )}
    </div>
  );
}
