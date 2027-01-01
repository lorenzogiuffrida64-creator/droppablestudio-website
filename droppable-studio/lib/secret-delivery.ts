/**
 * What leaves after the Droppable Secrets quiz: the welcome email (Resend) and
 * the "quizCompleted" event that starts the email sequence (Loops).
 * The two are independent: one failing never stops the other.
 *
 * Env: RESEND_API_KEY, INQUIRY_FROM (sender on our verified domain),
 * LOOPS_API_KEY. Server-only.
 */
import "server-only";
import { LEGAL } from "@/config/legal";
import { SECRETS, type SecretNo } from "@/config/secrets";

export type Delivery = {
  email: string;
  firstName: string;
  no: SecretNo;
  /** same submission = same id, also on retries, so nothing is sent twice */
  id: string;
};

/* retry: might work later · stop: will fail the same way every time */
type Outcome = "ok" | "retry" | "stop";

const INQUIRY = "https://www.droppablestudio.com/inquiry";
const TIMEOUT = 6000;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/* The same words for both versions; only the name and the two links differ. */
const words = (firstName: string, no: SecretNo, openSecret: string, ps: string) => `Hey ${firstName},

Thanks for telling me about your content.

From your answers, this is the first thing to fix:
Secret ${no}: ${SECRETS[no].title}

${openSecret}

What's inside:
BEFORE: what you should have already solved, so you know you're at the right stage
NOW: the problem you have, and how to solve it
AFTER: the next problem you'll need to solve

There are five Secrets, and the order matters. You got this one because the next ones won't help much until it's solved.

So open it, and use it on the very next thing you make.

Enjoy,
- Lorenzo

P.S. If you'd rather have us make the content for you, ${ps}`;

/* Looks like an email typed by hand: the html is only <p>, <br> and <a>, no
   styling. The text version is the backup for apps that don't show html. No
   line may start with ">": Gmail reads it as quoted text and hides the rest. */
function welcome(firstName: string, no: SecretNo) {
  const { title, url } = SECRETS[no];
  const text = words(
    firstName,
    no,
    `Open your Secret here:\n${url}`,
    `tell us about your brand here: ${INQUIRY}`,
  );
  const html = words(
    escapeHtml(firstName),
    no,
    `<a href="${url}">Open Secret ${no}: ${title}</a>`,
    `<a href="${INQUIRY}">tell us about your brand here</a>.`,
  )
    .split("\n\n")
    .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
    .join("\n");
  return { subject: "Your free AI Content Blueprint for Brands is here", html, text };
}

async function post(
  label: string,
  url: string,
  key: string | undefined,
  id: string,
  body: unknown,
  /* the service says this id was already handled: it went out before */
  alreadyDone: (status: number, text: string) => boolean,
): Promise<Outcome> {
  if (!key) {
    console.error(`[secrets] ${label}: API key not set`);
    return "stop";
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "Idempotency-Key": id,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (res.ok) return "ok";
    const text = await res.text();
    if (alreadyDone(res.status, text)) return "ok";
    console.error(`[secrets] ${label} failed`, res.status, text.slice(0, 500));
    return [408, 409, 425, 429].includes(res.status) || res.status >= 500 ? "retry" : "stop";
  } catch (err) {
    console.error(`[secrets] ${label} request error`, err);
    return "retry";
  }
}

export function sendWelcomeEmail(d: Delivery): Promise<Outcome> {
  const from = process.env.INQUIRY_FROM;
  if (!from) {
    console.error("[secrets] welcome email: INQUIRY_FROM not set");
    return Promise.resolve("stop");
  }
  return post(
    "welcome email",
    "https://api.resend.com/emails",
    process.env.RESEND_API_KEY,
    d.id,
    { from, to: [d.email], reply_to: LEGAL.email, ...welcome(d.firstName, d.no) },
    (status, text) => status === 409 && text.includes("invalid_idempotent_request"),
  );
}

export function sendQuizCompleted(d: Delivery): Promise<Outcome> {
  const { title, url } = SECRETS[d.no];
  return post(
    "Loops event",
    "https://app.loops.so/api/v1/events/send",
    process.env.LOOPS_API_KEY,
    d.id,
    {
      email: d.email,
      firstName: d.firstName,
      eventName: "quizCompleted",
      /* all three are text properties in Loops, the number too */
      eventProperties: { secretNumber: String(d.no), secretName: title, secretUrl: url },
    },
    (status) => status === 409,
  );
}

/** repeats a send while it might still work, waiting a bit longer each time */
export async function retry(first: Outcome, send: () => Promise<Outcome>, waits: number[]) {
  let out = first;
  for (const ms of waits) {
    if (out !== "retry") break;
    await wait(ms);
    out = await send();
  }
  return out;
}
