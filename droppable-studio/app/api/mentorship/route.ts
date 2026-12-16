/**
 * Mentorship application endpoint (/mentorship/apply).
 *
 * The form (components/mentorship/MentorshipForm.tsx) POSTs form-data here and
 * we email it via Resend, like the hiring application (/api/apply).
 *
 * Env vars (see .env.example):
 *   RESEND_API_KEY · INQUIRY_FROM
 *   MENTORSHIP_TO (comma-separated) — falls back to INQUIRY_TO
 */

import { after } from "next/server";
import { BOTTLENECK, DECISION, QUESTIONS } from "@/config/mentorship";
import { TRACKING_ON } from "@/config/features";
import { dbInsert } from "@/lib/db";
import { leadRow } from "@/lib/leads";
import { requestContext } from "@/lib/request-context";

export const runtime = "nodejs";

const FIELD_ORDER = [
  "Full name",
  "Email",
  "WhatsApp",
  "Portfolio",
  ...QUESTIONS.map((q) => q.name),
  BOTTLENECK.name,
  DECISION.name,
];

const REQUIRED = [
  "Full name",
  "Email",
  "WhatsApp",
  ...QUESTIONS.filter((q) => q.required).map((q) => q.name),
];

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Invalid form body" }, { status: 400 });
  }

  /* honeypot: bots fill the hidden field — silently accept, send nothing */
  const gotcha = form.get("_gotcha");
  if (typeof gotcha === "string" && gotcha.trim() !== "") {
    return Response.json({ ok: true });
  }

  const get = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v.trim().slice(0, 5000) : "";
  };

  for (const k of REQUIRED) {
    if (!get(k)) {
      return Response.json({ error: `Missing field: ${k}` }, { status: 400 });
    }
  }
  const email = get("Email");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return Response.json({ error: "Invalid email" }, { status: 400 });
  }

  /* save the application for the audit (the email below stays the source of
     truth if the database is down). Same table as agency briefs, marked
     inquiry_type "Mentorship"; _fs links it to the tracked steps of the fill. */
  if (TRACKING_ON) {
    const [first, ...rest] = get("Full name").split(/\s+/);
    const answers: Record<string, unknown> = {
      "Inquiry type": "Mentorship",
      "First Name": first,
      "Last Name": rest.join(" "),
      Email: email,
      "Phone Number": get("WhatsApp"),
      "Instagram / social media": get("Portfolio"),
      _fs: form.get("_fs"),
      _vid: form.get("_vid"),
      _lead: form.get("_lead"),
      _attr: (() => {
        try {
          return JSON.parse(String(form.get("_attr") ?? "{}"));
        } catch {
          return {};
        }
      })(),
    };
    for (const k of FIELD_ORDER.slice(4)) if (get(k)) answers[k] = get(k);
    const ctx = requestContext(req);
    const lead = { ...leadRow(answers, ctx), internal: ctx.internal };
    after(() =>
      dbInsert(
        "leads",
        {
          ...lead,
          status: "submitted",
          submitted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_step_name: "Sent",
        },
        "form_session",
      ),
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = (process.env.MENTORSHIP_TO || process.env.INQUIRY_TO || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const from =
    process.env.INQUIRY_FROM || "Droppable Studio <onboarding@resend.dev>";

  if (!apiKey || to.length === 0) {
    console.error(
      "Mentorship email not configured: set RESEND_API_KEY and MENTORSHIP_TO (or INQUIRY_TO)"
    );
    return Response.json({ error: "Server not configured" }, { status: 500 });
  }

  const rows = FIELD_ORDER.map((k) => ({ k, v: get(k) || "—" }));
  const name = get("Full name").replace(/\s+/g, " ").slice(0, 80);

  const text = [
    "New mentorship application.",
    "",
    ...rows.map((r) => `${r.k}: ${r.v}`),
  ].join("\n");

  const html = `
    <div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1B2C40">
      <p>New <strong>mentorship application</strong>.</p>
      <table style="border-collapse:collapse">
        ${rows
          .map(
            (r) =>
              `<tr><td style="padding:4px 14px 4px 0;vertical-align:top;white-space:nowrap"><strong>${esc(
                r.k
              )}</strong></td><td style="padding:4px 0;vertical-align:top">${esc(
                r.v
              )}</td></tr>`
          )
          .join("")}
      </table>
    </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        reply_to: email,
        subject: `🎓 New mentorship application — ${name}`,
        text,
        html,
      }),
    });
    if (!res.ok) {
      console.error("Resend send failed", res.status, await res.text());
      return Response.json({ error: "Email send failed" }, { status: 502 });
    }
  } catch (err) {
    console.error("Resend request error", err);
    return Response.json({ error: "Email send failed" }, { status: 502 });
  }

  return Response.json({ ok: true });
}
