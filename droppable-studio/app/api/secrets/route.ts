/**
 * Droppable Secrets for Brands (/droppable-secrets): picks the guide that fits
 * the answers (config/secrets.ts) and emails that PDF with Resend.
 *
 * Env: RESEND_API_KEY, INQUIRY_FROM, and SUPABASE_URL / SUPABASE_SECRET_KEY
 * for the PDFs, which sit in the private "droppable-secrets" storage bucket
 * (secret-1.pdf … secret-5.pdf). To change a guide, replace the file there.
 */
import { createHash } from "node:crypto";
import { after } from "next/server";
import { TRACKING_ON } from "@/config/features";
import { LEGAL } from "@/config/legal";
import {
  ORDER_NOTE,
  SECRETS,
  SECRET_QUESTIONS,
  answersComplete,
  matchSecret,
  type SecretAnswers,
  type SecretMatch,
} from "@/config/secrets";
import { dbInsert, dbSelect } from "@/lib/db";
import { leadRow } from "@/lib/leads";
import { requestContext } from "@/lib/request-context";
import { secretPdf } from "@/lib/secret-files";

export const runtime = "nodejs";

const LEAD_TYPE = "Droppable Secrets";
const DAILY_LIMIT = 5; // guides one address can receive in 24 hours
const SITE = "https://droppablestudio.com";
const TRY_AGAIN = "We couldn't send your guide. Please try again in a minute.";

const fail = (error: string, status: number) => Response.json({ error }, { status });

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* The name goes into an email to an address anyone can type, so it can only
   be a name: letters, spaces, hyphens and apostrophes. No links, no symbols. */
const cleanName = (v: unknown) =>
  typeof v === "string"
    ? v.replace(/[^\p{L}\p{M} '’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40)
    : "";

function emailBody(name: string, m: SecretMatch) {
  const hi = name ? `Hi ${name},` : "Hi,";
  const heading = `Secret ${m.no}: ${m.title}`;
  const inquiry = `${SITE}/inquiry`;
  const lines = [
    hi,
    "Thanks for answering our questions. Here's where to start:",
    m.why,
    ...(m.more ? [ORDER_NOTE] : []),
    "Your guide is attached as a PDF. It has short videos inside, so keep it open while you work.",
  ];
  const text = [
    lines[0], lines[1], heading, ...lines.slice(2),
    `Want us to make it with you? Tell us about your brand: ${inquiry}`,
    "Lorenzo\nDroppable Studio",
  ].join("\n\n");

  const p = (s: string) => `<p style="margin:0 0 16px">${esc(s)}</p>`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#CFD7C7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#CFD7C7"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#F8FBF5;border-radius:18px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#1B2C40">
<tr><td style="background:#1B2C40;padding:26px 30px;font-size:25px;line-height:1.2;font-weight:700;letter-spacing:-0.03em;color:#EAF0E3">${esc(heading)}</td></tr>
<tr><td style="padding:28px 30px 8px">
${lines.map(p).join("\n")}
</td></tr>
<tr><td style="padding:4px 30px 30px">
<p style="margin:0 0 16px">Want us to make it with you?</p>
<a href="${inquiry}" style="display:inline-block;background:#355070;color:#EAF0E3;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:999px">Tell us about your brand</a>
<p style="margin:26px 0 0">Lorenzo<br>Droppable Studio</p>
</td></tr></table>
<p style="margin:18px 0 0;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#355070">You got this email because someone entered this address at droppablestudio.com/droppable-secrets.</p>
</td></tr></table></body></html>`;
  return { subject: `Your Droppable Secret: ${m.title}`, text, html };
}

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
  const answers = (data.answers ?? {}) as SecretAnswers;
  if (!answersComplete(answers)) return fail("Answer every question to get your guide.", 400);

  const match = matchSecret(answers);

  /* honeypot: bots fill the hidden field — look successful, send nothing */
  if (typeof data._gotcha === "string" && data._gotcha.trim()) return Response.json({ match });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.INQUIRY_FROM;
  if (!apiKey || !from) {
    console.error("[secrets] RESEND_API_KEY / INQUIRY_FROM not set");
    return fail(TRY_AGAIN, 503);
  }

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

  const pdf = await secretPdf(SECRETS[match.no].file);
  if (!pdf) return fail(TRY_AGAIN, 502);

  const name = cleanName(data.name);
  const body = JSON.stringify({
    from,
    to: [email],
    reply_to: LEGAL.email,
    ...emailBody(name, match),
    attachments: [
      { filename: `Droppable Secrets - Secret ${match.no}, ${match.title}.pdf`, content: pdf },
    ],
  });
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        /* a double click or a retry never sends the same email twice */
        "Idempotency-Key": `secret-${createHash("sha256").update(`${data._fs}|${body}`).digest("hex")}`,
      },
      body,
    });
    if (!res.ok) {
      console.error("[secrets] Resend send failed", res.status, await res.text());
      return fail(
        res.status === 422 ? "That email doesn't look right. Go back and check it." : TRY_AGAIN,
        502,
      );
    }
  } catch (err) {
    console.error("[secrets] Resend request error", err);
    return fail(TRY_AGAIN, 502);
  }

  if (TRACKING_ON) {
    const now = new Date().toISOString();
    const lead = leadRow(
      {
        "Inquiry type": LEAD_TYPE,
        "First Name": name,
        Email: email,
        "Secret sent": `${match.no}: ${match.title}`,
        ...Object.fromEntries(SECRET_QUESTIONS.map((q) => [q.q, q.options[answers[q.id]].label])),
        _fs: data._fs,
        _vid: data._vid,
        _attr: data._attr,
      },
      ctx,
    );
    after(() =>
      dbInsert(
        "leads",
        { ...lead, status: "submitted", submitted_at: now, updated_at: now, last_step_name: "Sent" },
        "form_session",
      ),
    );
  }

  return Response.json({ match });
}
