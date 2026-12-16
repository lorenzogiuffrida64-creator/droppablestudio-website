/**
 * First-party event collector for public/ds.js.
 *
 * One POST body carries either
 *   { events: [...] }            batched tracking events
 *   { consent: {...} }           a cookie choice (stored as proof of consent)
 *   { identify: {email,name} }   links a consenting visitor id to a person
 *
 * Writes happen after the response (next/server `after`), so beacons return
 * instantly. No IP address is stored; country/city come from Vercel geo
 * headers. Ids are only accepted when the client says consent was given.
 */
import { after } from "next/server";
import { dbInsert } from "@/lib/db";
import { CODE_RE } from "@/config/setters";
import {
  cleanAttribution,
  cleanPath,
  cleanProps,
  id,
  requestContext,
  str,
} from "@/lib/request-context";

export const runtime = "nodejs";

const NAME_RE = /^[a-z][a-z0-9_]{0,39}$/;
const MAX_BODY = 64 * 1024;
const TZ_RE = /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/;

export async function POST(req: Request) {
  const ctx = requestContext(req);
  if (ctx.bot) return new Response(null, { status: 204 });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return new Response(null, { status: 413 });

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || typeof body !== "object") return new Response(null, { status: 400 });

  const vid = id(body.vid);

  /* ---- consent record ---- */
  if (body.consent && typeof body.consent === "object") {
    const c = body.consent as Record<string, unknown>;
    after(() =>
      dbInsert("consents", {
        visitor_id: c.analytics === true ? vid : null,
        analytics: c.analytics === true,
        replay: c.replay === true,
        policy_version: str(c.version, 40) ?? "unknown",
        path: cleanPath(c.path),
        country: ctx.country,
      }),
    );
    return new Response(null, { status: 204 });
  }

  /* ---- identify (consent is checked client-side and again here: an id) ---- */
  if (body.identify && typeof body.identify === "object") {
    const i = body.identify as Record<string, unknown>;
    const email = str(i.email, 200)?.toLowerCase();
    if (!vid || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return new Response(null, { status: 204 });
    }
    after(() =>
      dbInsert(
        "identities",
        {
          visitor_id: vid,
          email,
          name: str(i.name, 120),
          source: str(i.source, 40),
          last_seen: new Date().toISOString(),
        },
        "visitor_id",
      ),
    );
    return new Response(null, { status: 204 });
  }

  /* ---- events ---- */
  if (!Array.isArray(body.events)) return new Response(null, { status: 400 });
  const consented = body.consented === true && Boolean(vid);
  /* the session id is kept for everyone: without consent it lives only in
     the tab's memory (never stored on the device), so it links one visit's
     events together and to the brief sent in it, but not to later visits */
  const sid = id(body.sid);
  const attr = cleanAttribution(body.attr);
  /* setter link code (from the URL, never stored on the device) */
  const lead = typeof body.lead === "string" && CODE_RE.test(body.lead) ? body.lead : null;
  /* team device (cookie set via ?internal=1, /admin or /go) or office IP */
  const internal = body.internal === true || ctx.internal;
  const tz = typeof body.tz === "string" && TZ_RE.test(body.tz) ? body.tz : null;

  const rows = body.events.slice(0, 50).flatMap((e) => {
    if (!e || typeof e !== "object") return [];
    const ev = e as Record<string, unknown>;
    const name = typeof ev.n === "string" ? ev.n : "";
    if (!NAME_RE.test(name)) return [];
    const t = typeof ev.t === "number" ? ev.t : Date.now();
    /* clamp client clocks: within the last day, never in the future */
    const ts = new Date(Math.min(Date.now(), Math.max(Date.now() - 864e5, t)));
    const h = typeof ev.h === "number" && Number.isInteger(ev.h) && ev.h >= 0 && ev.h <= 23 ? ev.h : null;
    return [
      {
        ts: ts.toISOString(),
        name,
        path: cleanPath(ev.path),
        visitor_id: consented ? vid : null,
        session_id: sid ?? null,
        consented,
        props: cleanProps(ev.p),
        lead_code: lead,
        internal,
        tz,
        local_hour: h,
        referrer_host: attr.referrer_host,
        utm_source: attr.utm_source,
        utm_medium: attr.utm_medium,
        utm_campaign: attr.utm_campaign,
        utm_content: attr.utm_content,
        utm_term: attr.utm_term,
        country: ctx.country,
        city: ctx.city,
        device: ctx.device,
        browser: ctx.browser,
        os: ctx.os,
      },
    ];
  });

  if (rows.length) after(() => dbInsert("events", rows));
  return new Response(null, { status: 204 });
}
