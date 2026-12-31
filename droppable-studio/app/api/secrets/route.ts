/**
 * Droppable Secrets for Brands (/droppable-secrets): picks the Secret that fits
 * the answers (config/secrets.ts), emails its link with Resend and tells Loops,
 * which runs the follow-up sequence (lib/secret-delivery.ts).
 *
 * The person always gets their result. A send that fails is logged and tried
 * again after the response; what still fails is written on the lead.
 */
import { createHash } from "node:crypto";
import { after } from "next/server";
import { TRACKING_ON } from "@/config/features";
import {
  SECRET_QUESTIONS,
  answersComplete,
  matchSecret,
  type SecretAnswers,
} from "@/config/secrets";
import { dbInsert, dbSelect, dbUpdate } from "@/lib/db";
import { leadRow } from "@/lib/leads";
import { requestContext } from "@/lib/request-context";
import { retry, sendQuizCompleted, sendWelcomeEmail } from "@/lib/secret-delivery";

export const runtime = "nodejs";
export const maxDuration = 60; // leaves room for the retries

const LEAD_TYPE = "Droppable Secrets";
const DAILY_LIMIT = 5; // guides one address can receive in 24 hours
const RETRY_WAITS = [2000, 5000, 15000];
const TRY_AGAIN = "We couldn't send your guide. Please try again in a minute.";

const fail = (error: string, status: number) => Response.json({ error }, { status });

/* The name goes into an email to an address anyone can type, so it can only
   be a name: letters, spaces, hyphens and apostrophes. No links, no symbols. */
const cleanName = (v: unknown) =>
  typeof v === "string"
    ? v.replace(/[^\p{L}\p{M} '’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40)
    : "";

export async function POST(req: Request) {
  const ctx = requestContext(req);
  if (ctx.bot) return fail(TRY_AGAIN, 403);

  let data: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 8192) return fail(TRY_AGAIN, 413);
    data = JSON.parse(raw);
    if (!data || typeof data !== "object") throw new Error("not an object");
  } catch {
    return fail(TRY_AGAIN, 400);
  }

  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (email.length > 200 || !/^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]{2,}$/.test(email)) {
    return fail("That email doesn't look right. Go back and check it.", 400);
  }
  const firstName = cleanName(data.name);
  if (!firstName) return fail("Enter your first name. Go back and check it.", 400);
  const answers = (data.answers ?? {}) as SecretAnswers;
  if (!answersComplete(answers)) return fail("Answer every question to get your guide.", 400);

  const match = matchSecret(answers);

  /* honeypot: bots fill the hidden field — look successful, send nothing */
  if (typeof data._gotcha === "string" && data._gotcha.trim()) return Response.json({ match, sent: true });

  /* nobody can use the form to flood someone else's inbox */
  if (TRACKING_ON) {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const recent = await dbSelect<unknown[]>(
      `leads?select=id&inquiry_type=eq.${encodeURIComponent(LEAD_TYPE)}` +
        `&email=eq.${encodeURIComponent(email)}&updated_at=gte.${since}&limit=${DAILY_LIMIT}`,
    );
    if (Array.isArray(recent) && recent.length >= DAILY_LIMIT) {
      return fail("We've already sent your guide to this email. Check your spam or promotions folder.", 429);
    }
  }

  /* a double click or a retry carries the same form id, so the same key */
  const id = `secret-${createHash("sha256").update(`${data._fs}|${email}|${match.no}`).digest("hex")}`;
  const delivery = { email, firstName, no: match.no, id };
  const sendEmail = () => sendWelcomeEmail(delivery);
  const sendEvent = () => sendQuizCompleted(delivery);

  /* both start now; only the email is waited for, to tell the person the truth */
  const event = sendEvent();
  const mail = await retry(await sendEmail(), sendEmail, [400]);

  after(async () => {
    const step = (m: string, e: string) =>
      [m !== "ok" && "Email not sent", e !== "ok" && "Loops not sent"].filter(Boolean).join(", ") ||
      "Sent";
    const firstEvent = await event;
    const now = new Date().toISOString();
    if (TRACKING_ON) {
      const lead = leadRow(
        {
          "Inquiry type": LEAD_TYPE,
          "First Name": firstName,
          Email: email,
          "Secret sent": `${match.no}: ${match.title}`,
          ...Object.fromEntries(SECRET_QUESTIONS.map((q) => [q.q, q.options[answers[q.id]].label])),
          _fs: data._fs,
          _vid: data._vid,
          _attr: data._attr,
        },
        ctx,
      );
      await dbInsert(
        "leads",
        {
          ...lead,
          status: "submitted",
          submitted_at: now,
          updated_at: now,
          last_step_name: step(mail, firstEvent),
        },
        "form_session",
      );
      if (mail === "ok" && firstEvent === "ok") return;
      const [m, e] = await Promise.all([
        retry(mail, sendEmail, RETRY_WAITS),
        retry(firstEvent, sendEvent, RETRY_WAITS),
      ]);
      if (lead.form_session && step(m, e) !== step(mail, firstEvent)) {
        await dbUpdate("leads", `form_session=eq.${encodeURIComponent(String(lead.form_session))}`, {
          last_step_name: step(m, e),
        });
      }
      return;
    }
    await Promise.all([
      retry(mail, sendEmail, RETRY_WAITS),
      retry(firstEvent, sendEvent, RETRY_WAITS),
    ]);
  });

  return Response.json({ match, sent: mail === "ok" });
}
