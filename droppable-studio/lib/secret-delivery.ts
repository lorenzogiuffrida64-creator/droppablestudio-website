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

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function welcome(firstName: string, no: SecretNo) {
  const { title, url } = SECRETS[no];
  const secret = `Secret ${no}: ${title}`;
  const inside = [
    ["BEFORE", "what you should have already solved, so you know you're at the right stage"],
    ["NOW", "the problem you have, and how to solve it"],
    ["AFTER", "the next problem you'll need to solve"],
  ];
  const order =
    "There are five Secrets, and the order matters. You got this one because the next ones won't help much until it's solved.";
  const use = "So open it, and use it on the very next thing you make.";
  const ps = "P.S. If you'd rather have us make the content for you, tell us about your brand here:";

  const text = [
    `Hey ${firstName},`,
    "Thanks for telling me about your content.",
    `From your answers, this is the first thing to fix:\n${secret}`,
    `OPEN YOUR SECRET: ${url}`,
    `What's inside:\n${inside.map(([k, v]) => `${k}: ${v}`).join("\n")}`,
    order,
    use,
    "Enjoy,\n- Lorenzo",
    `${ps} ${INQUIRY}`,
  ].join("\n\n");

  const p = (html: string) => `<p style="margin:0 0 16px">${html}</p>`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#CFD7C7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#CFD7C7"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#F8FBF5;border-radius:18px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#1B2C40">
<tr><td style="padding:30px">
${p(`Hey ${esc(firstName)},`)}
${p("Thanks for telling me about your content.")}
<p style="margin:0 0 4px">From your answers, this is the first thing to fix:</p>
<p style="margin:0 0 20px;font-size:23px;line-height:1.25;font-weight:700;letter-spacing:-0.03em">${esc(secret)}</p>
<p style="margin:0 0 26px"><a href="${url}" style="display:inline-block;background:#355070;color:#EAF0E3;text-decoration:none;font-weight:700;padding:15px 28px;border-radius:999px">OPEN YOUR SECRET</a></p>
<p style="margin:0 0 6px">What's inside:</p>
${inside.map(([k, v], i) => `<p style="margin:0 0 ${i === 2 ? 16 : 6}px"><strong>${k}:</strong> ${esc(v)}</p>`).join("\n")}
${p(esc(order))}
${p(esc(use))}
${p("Enjoy,<br>- Lorenzo")}
<p style="margin:0">${esc(ps)} <a href="${INQUIRY}" style="color:#355070">${INQUIRY}</a></p>
</td></tr></table>
</td></tr></table></body></html>`;
  return { subject: "Your free AI Content Blueprint for Brands is here", text, html };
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
