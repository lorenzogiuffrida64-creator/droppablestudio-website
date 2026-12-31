"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { TRACKING_ON } from "@/config/features";
import { LINKS } from "@/config/links";
import {
  ORDER_NOTE,
  SECRETS,
  SECRET_QUESTIONS,
  answersComplete,
  type SecretAnswers,
  type SecretMatch,
} from "@/config/secrets";
import { attribution, track, visitorId } from "@/lib/track";
import s from "./secrets.module.css";

type Screen = "name" | "email" | "questions" | "done";
const ORDER: Screen[] = ["name", "email", "questions", "done"];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

function Card({ n, className, eager }: { n: number; className: string; eager?: boolean }) {
  return (
    <div className={`${s.sheet} ${className}`}>
      <img
        src={`/secrets/secret-${n}.webp`}
        alt=""
        width={1200}
        height={922}
        loading={eager ? "eager" : "lazy"}
      />
    </div>
  );
}

export default function SecretsFlow() {
  const [screen, setScreen] = useState<Screen>("name");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [answers, setAnswers] = useState<SecretAnswers>({});
  const [trap, setTrap] = useState("");
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [match, setMatch] = useState<SecretMatch | null>(null);
  const [sent, setSent] = useState(true);
  const formId = useRef("");
  const busy = useRef(false); // set at once, before React re-renders the button
  const card = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const emailOk = EMAIL_RE.test(email.trim());
  const complete = answersComplete(answers);

  /* each new screen: bring the card into view and move focus into it */
  useEffect(() => {
    if (!moved.current) return;
    const el = card.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < 80) el.scrollIntoView({ block: "start" });
    (el.querySelector<HTMLElement>("[data-focus]"))?.focus({ preventScroll: true });
  }, [screen]);

  function go(to: Screen) {
    moved.current = true;
    setTried(false);
    setError("");
    setScreen(to);
    track("secrets_step", { step: to });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    if (screen === "name") return name.trim() ? go("email") : setTried(true);
    if (screen === "email") return emailOk ? go("questions") : setTried(true);
    if (!complete) {
      setTried(true);
      const missing = SECRET_QUESTIONS.find((q) => answers[q.id] === undefined);
      if (missing) document.getElementById(`sq-${missing.id}`)?.focus();
      return;
    }

    busy.current = true;
    setSending(true);
    setError("");
    formId.current ||= crypto.randomUUID();
    try {
      const res = await fetch("/api/secrets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          answers,
          _gotcha: trap,
          _fs: formId.current,
          _vid: visitorId(),
          _attr: attribution(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.match) {
        throw new Error(data.error || "We couldn't send your guide. Please try again in a minute.");
      }
      setMatch(data.match);
      setSent(data.sent !== false);
      track("secrets_sent", { secret: data.match.no });
      go("done");
    } catch (err) {
      /* fetch itself throws a TypeError when the connection drops */
      setError(
        err instanceof Error && !(err instanceof TypeError)
          ? err.message
          : "We couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  const back = ORDER[ORDER.indexOf(screen) - 1];
  const intro = screen === "name" || screen === "email";

  return (
    <main className={s.page}>
      <h1 className={s.title}>
        Get your free <em>Droppable Secret.</em>
      </h1>

      {intro && (
        <div className={s.fan} aria-hidden="true">
          <Card n={1} className={s.left} eager />
          <Card n={3} className={s.right} eager />
          <Card n={2} className={s.center} eager />
        </div>
      )}

      <div ref={card} className={s.card}>
        {screen === "done" && match ? (
          <div className={s.screen}>
            <h2 className={s.h2} tabIndex={-1} data-focus>
              {name.trim()}, start with Secret {match.no}: {match.title}
            </h2>
            <p className={s.text}>{match.why}</p>
            {match.more && <p className={s.text}>{ORDER_NOTE}</p>}
            <div className={s.resultSheet}>
              <img
                src={`/secrets/secret-${match.no}.webp`}
                alt={`Overview of Secret ${match.no}: ${match.title}`}
                width={1200}
                height={922}
              />
            </div>
            <p className={s.sent} role="status">
              {sent ? (
                <>
                  We&apos;ve sent your Secret to <strong>{email.trim()}</strong>. If you don&apos;t
                  see it in a few minutes, check your spam or promotions folder.
                </>
              ) : (
                <>
                  We couldn&apos;t email your Secret to <strong>{email.trim()}</strong> yet.{" "}
                  <a href={SECRETS[match.no].url}>Open it here</a>.
                </>
              )}
            </p>
            <Link href={LINKS.inquiry} className={`btn ${s.submit}`}>
              Tell us about your brand <span className="arr" aria-hidden="true">→</span>
            </Link>
            <button type="button" className={s.back} onClick={() => go("email")}>
              Wrong email? Change it
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <div className={s.screen} key={screen}>
              {screen === "name" && (
                <>
                  <h2 className={s.h2}>
                    <label htmlFor="s-name">What&apos;s your name?</label>
                  </h2>
                  <input
                    id="s-name"
                    className={s.input}
                    type="text"
                    autoComplete="given-name"
                    maxLength={40}
                    placeholder="First name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={tried && !name.trim()}
                    aria-describedby={tried && !name.trim() ? "s-err" : undefined}
                    data-focus
                  />
                  {tried && !name.trim() && (
                    <p id="s-err" className={s.err} role="alert">Enter your first name.</p>
                  )}
                </>
              )}

              {screen === "email" && (
                <>
                  <h2 className={s.h2}>
                    <label htmlFor="s-email">Where should we send your guide?</label>
                  </h2>
                  <input
                    id="s-email"
                    className={s.input}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={200}
                    placeholder="you@yourbrand.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={tried && !emailOk}
                    aria-describedby={tried && !emailOk ? "s-err" : undefined}
                    data-focus
                  />
                  {tried && !emailOk && (
                    <p id="s-err" className={s.err} role="alert">
                      Enter an email like you@yourbrand.com
                    </p>
                  )}
                </>
              )}

              {screen === "questions" && (
                <>
                  <h2 className={s.h2} tabIndex={-1} data-focus>
                    A few questions about your content
                  </h2>
                  <div className={s.questions}>
                    {SECRET_QUESTIONS.map((q) => {
                      const v = answers[q.id];
                      const missing = tried && v === undefined;
                      return (
                        <div key={q.id}>
                          <label htmlFor={`sq-${q.id}`} className={s.label}>{q.q}</label>
                          {/* the native select sits invisibly on top, so long
                              answers can wrap instead of being cut off */}
                          <div className={`${s.select} ${missing ? s.missing : ""}`}>
                            <span aria-hidden="true" className={v === undefined ? s.placeholder : ""}>
                              {v === undefined ? "Choose an answer" : q.options[v].label}
                            </span>
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="m6 9 6 6 6-6" />
                            </svg>
                            <select
                              id={`sq-${q.id}`}
                              value={v ?? ""}
                              aria-invalid={missing}
                              onChange={(e) =>
                                setAnswers((a) => ({ ...a, [q.id]: Number(e.target.value) }))
                              }
                            >
                              <option value="" disabled>Choose an answer</option>
                              {q.options.map((o, i) => (
                                <option key={o.label} value={i}>{o.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {tried && !complete && (
                    <p className={s.err} role="alert">Answer every question to get your guide.</p>
                  )}
                </>
              )}
            </div>

            {/* honeypot: real visitors never see or fill it */}
            <input
              className={s.trap}
              type="text"
              name="_gotcha"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={trap}
              onChange={(e) => setTrap(e.target.value)}
            />

            {error && <p className={s.err} role="alert">{error}</p>}

            <button type="submit" className={`btn ${s.submit}`} disabled={sending}>
              {screen === "name"
                ? "Let's start"
                : screen === "email"
                  ? "Continue"
                  : sending
                    ? "Sending your guide…"
                    : "Get my Secret"}
            </button>

            {back ? (
              <button type="button" className={s.back} onClick={() => go(back)} disabled={sending}>
                ← Previous
              </button>
            ) : (
              <p className={s.note}>Free. Takes about a minute.</p>
            )}

            {screen !== "name" && (
              <p className={s.legal}>
                You&apos;ll get your Secret plus a short series of emails. You can unsubscribe at
                any time.
                {TRACKING_ON && (
                  <>
                    {" "}See our <Link href="/privacy-policy">Privacy Policy</Link>.
                  </>
                )}
              </p>
            )}
          </form>
        )}
      </div>

      {screen !== "done" && (
        <ul className={s.points}>
          <li>Sent to your inbox straight away</li>
          <li>A free PDF with short video lessons</li>
        </ul>
      )}
    </main>
  );
}
