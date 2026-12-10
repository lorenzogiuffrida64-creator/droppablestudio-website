/**
 * The Vault sign-up (app/vault): adds the email to Kit, on the Vault form
 * (which starts the welcome sequence) and, when the visitor came from a
 * guide link, on that guide's tag.
 *
 * Env: KIT_API_KEY (Kit → Settings → Developer → v4 API key, secret: server
 * only) and KIT_FORM_ID. Without them, local dev answers OK without saving;
 * production answers 503, so no email is ever silently lost.
 */
import { findGuide } from "@/config/vault";
import { requestContext } from "@/lib/request-context";

export const runtime = "nodejs";

const KIT = "https://api.kit.com/v4";

async function kit(path: string, key: string, body: object) {
  const res = await fetch(KIT + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Kit-Api-Key": key },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Kit ${path} → ${res.status} ${await res.text().catch(() => "")}`);
}

export async function POST(req: Request) {
  const ctx = requestContext(req);
  if (ctx.bot) return new Response(null, { status: 204 });

  let data: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 4096) return new Response(null, { status: 413 });
    data = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }

  /* honeypot: real visitors never fill it */
  if (typeof data._gotcha === "string" && data._gotcha.trim()) {
    return Response.json({ ok: true });
  }

  const email = typeof data.email === "string" ? data.email.trim().toLowerCase().slice(0, 200) : "";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) {
    return Response.json({ ok: false, error: "email" }, { status: 400 });
  }
  const guide = findGuide(typeof data.guide === "string" ? data.guide : "");

  const key = process.env.KIT_API_KEY;
  const formId = process.env.KIT_FORM_ID;
  if (!key || !formId) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[vault] KIT_API_KEY / KIT_FORM_ID not set: demo mode, email not saved");
      return Response.json({ ok: true, demo: true });
    }
    console.error("[vault] KIT_API_KEY / KIT_FORM_ID missing in production");
    return Response.json({ ok: false }, { status: 503 });
  }

  try {
    await kit("/subscribers", key, { email_address: email });
    await kit(`/forms/${encodeURIComponent(formId)}/subscribers`, key, {
      email_address: email,
      referrer: guide ? `https://droppablestudio.com/vault?g=${guide.keyword}` : "https://droppablestudio.com/vault",
    });
    if (guide?.tagId) {
      await kit(`/tags/${encodeURIComponent(guide.tagId)}/subscribers`, key, { email_address: email });
    }
  } catch (err) {
    console.error("[vault]", err);
    return Response.json({ ok: false }, { status: 502 });
  }
  return Response.json({ ok: true });
}
