"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CountryPicker from "@/components/CountryPicker";
import { isValidDialCode } from "@/config/countryCodes";
import { BOTTLENECK, DECISION, QUESTIONS, type Question } from "@/config/mentorship";

const isEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);

type Errors = Record<string, string>;

/* one question as a column of tappable rows (radio buttons underneath) */
function Choice({ q, n, error }: { q: Question; n: number; error?: string }) {
  return (
    <fieldset className={`mt-q${error ? " invalid" : ""}`} data-field={q.name}>
      <legend>
        <span className="mt-q-n">{String(n).padStart(2, "0")}</span>
        {q.title}
        {q.required && <span className="req" aria-label="required">*</span>}
      </legend>
      {q.help && <p className="mt-help">{q.help}</p>}
      <div className="mt-opts">
        {q.options.map((o) => (
          <label key={o} className="mt-optrow">
            <input type="radio" name={q.name} value={o} />
            <span>{o}</span>
          </label>
        ))}
      </div>
      {error && <p className="field-error">{error}</p>}
    </fieldset>
  );
}

export default function MentorshipForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [waCode, setWaCode] = useState("+39");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => String(fd.get(k) ?? "").trim();

    const next: Errors = {};
    if (!get("Full name")) next["Full name"] = "Required";
    if (!isEmail(get("Email"))) next["Email"] = "Enter a valid email";
    if (!isValidDialCode(waCode)) next["WhatsApp"] = "Choose your country";
    else if (get("WhatsApp number").replace(/\D/g, "").length < 6)
      next["WhatsApp"] = "Enter your WhatsApp number";
    for (const q of QUESTIONS) if (q.required && !get(q.name)) next[q.name] = "Pick one";
    setErrors(next);

    const first = Object.keys(next)[0];
    if (first) {
      form
        .querySelector(`[data-field="${first}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    // one line in the email: "WhatsApp: +39 333 123 4567"
    fd.set("WhatsApp", `${waCode} ${get("WhatsApp number")}`);
    fd.delete("WhatsApp number");

    setSending(true);
    setFailed(false);
    try {
      const res = await fetch("/api/mentorship", { method: "POST", body: fd });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      router.push("/mentorship/book");
    } catch (err) {
      console.error(err);
      setFailed(true);
      setSending(false);
    }
  }

  let n = 0;
  return (
    <form className="mt-form" onSubmit={onSubmit} noValidate>
      {/* honeypot — hidden from people, bots fill it */}
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="sr-only" aria-hidden="true" />

      <div className="mt-form-block">
        <h2 className="mt-form-label">About you</h2>
        <div className="inq-fields">
          <div className={`field${errors["Full name"] ? " invalid" : ""}`} data-field="Full name">
            <label htmlFor="mt-name">Full name<span className="req">*</span></label>
            <input id="mt-name" name="Full name" autoComplete="name" />
            {errors["Full name"] && <p className="field-error">{errors["Full name"]}</p>}
          </div>
          <div className={`field${errors["Email"] ? " invalid" : ""}`} data-field="Email">
            <label htmlFor="mt-email">Email<span className="req">*</span></label>
            <input id="mt-email" name="Email" type="email" autoComplete="email" />
            {errors["Email"] && <p className="field-error">{errors["Email"]}</p>}
          </div>
          <div className={`field${errors["WhatsApp"] ? " invalid" : ""}`} data-field="WhatsApp">
            <label htmlFor="mt-phone">WhatsApp<span className="req">*</span></label>
            <div className="phone-row">
              <CountryPicker
                id="mt-phone-code"
                value={waCode}
                onChange={setWaCode}
                invalid={!!errors["WhatsApp"]}
              />
              <input id="mt-phone" name="WhatsApp number" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="333 123 4567" />
            </div>
            {errors["WhatsApp"] && <p className="field-error">{errors["WhatsApp"]}</p>}
          </div>
          <div className="field">
            <label htmlFor="mt-portfolio">Instagram or portfolio<span className="opt">Optional</span></label>
            <input id="mt-portfolio" name="Portfolio" placeholder="@handle or https://" />
          </div>
        </div>
      </div>

      <div className="mt-form-block">
        <h2 className="mt-form-label">Where you are</h2>
        {QUESTIONS.map((q) => (
          <Choice key={q.name} q={q} n={++n} error={errors[q.name]} />
        ))}

        <div className="mt-q">
          <label className="mt-q-legend" htmlFor="mt-bottleneck">
            <span className="mt-q-n">{String(++n).padStart(2, "0")}</span>
            {BOTTLENECK.title}
          </label>
          <p className="mt-help">{BOTTLENECK.help}</p>
          <div className="field mt-textarea">
            <textarea id="mt-bottleneck" name={BOTTLENECK.name} rows={4} />
          </div>
        </div>

        <Choice q={DECISION} n={++n} />
      </div>

      <div className="mt-submit">
        <button type="submit" className="btn mt-cta" disabled={sending}>
          {sending ? "Sending…" : "Submit and pick a call time"}{" "}
          {!sending && <span className="arr" aria-hidden="true">→</span>}
        </button>
        {failed && (
          <p className="mt-error" role="alert">
            Something went wrong sending your application. Please try again.
          </p>
        )}
        <p className="mt-help">
          We only use your details to review this application and contact you
          about it. <Link href="/privacy">Privacy policy</Link>
        </p>
      </div>
    </form>
  );
}
