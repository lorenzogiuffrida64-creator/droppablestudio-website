/**
 * Maps the inquiry form's answers (keyed by the email labels in
 * components/InquiryForm.tsx) onto the `leads` table columns.
 */
import "server-only";
import { cleanAttribution, id, str } from "@/lib/request-context";

export const INTERNAL_KEYS = ["_gotcha", "_fs", "_vid", "_attr", "_lead", "_calendlyEvent", "_calendlyInvitee"];

const LEAD_CODE_RE = /^[a-hjkmnp-z2-9]{7}$/;

export function leadRow(
  answers: Record<string, unknown>,
  ctx: { country?: string; device?: string },
) {
  const get = (k: string, max = 500) => str(answers[k], max);
  const attr = cleanAttribution(answers._attr);

  /* everything the visitor answered, minus internals, for the answers column */
  const all: Record<string, string> = {};
  for (const [k, v] of Object.entries(answers)) {
    if (INTERNAL_KEYS.includes(k) || typeof v !== "string") continue;
    all[k.slice(0, 120)] = v.slice(0, 4000);
  }

  return {
    form_session: id(answers._fs) ?? crypto.randomUUID(),
    inquiry_type: get("Inquiry type", 60),
    first_name: get("First Name", 120),
    last_name: get("Last Name", 120),
    email: get("Email", 200)?.toLowerCase(),
    phone: get("Phone Number", 60),
    company: get("Company (preferred)", 200),
    website: get("Website", 300),
    social: get("Instagram / social media", 300),
    industry: get("Industry", 200),
    urgency: get("Urgency (1–10)", 10),
    start_when: get("When are you ready to start?", 60),
    answers: all,
    visitor_id: id(answers._vid) ?? null,
    lead_code: typeof answers._lead === "string" && LEAD_CODE_RE.test(answers._lead) ? answers._lead : null,
    landing_path: attr.landing_path,
    referrer_host: attr.referrer_host,
    utm_source: attr.utm_source,
    utm_medium: attr.utm_medium,
    utm_campaign: attr.utm_campaign,
    utm_content: attr.utm_content,
    utm_term: attr.utm_term,
    country: ctx.country,
    device: ctx.device,
  };
}
