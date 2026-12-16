/**
 * What the server may know about a request without storing anything
 * personal: country/city from Vercel's geo headers and a coarse device /
 * browser / OS from the user agent. The IP address is never stored.
 */
import "server-only";

const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegrambot|embedly|lighthouse|headless|phantom|puppeteer|playwright|python-requests|curl|wget|httpclient|vercel-screenshot/i;

export function isBot(ua: string) {
  return !ua || BOT.test(ua);
}

export function parseUa(ua: string) {
  const device = /iPad|Tablet|(Android(?!.*Mobile))/i.test(ua)
    ? "tablet"
    : /Mobi|iPhone|Android/i.test(ua)
      ? "mobile"
      : "desktop";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung"
        : /Instagram/.test(ua)
          ? "Instagram in-app"
          : /FBAN|FBAV/.test(ua)
            ? "Facebook in-app"
            : /TikTok|musical_ly/i.test(ua)
              ? "TikTok in-app"
              : /Firefox|FxiOS/.test(ua)
                ? "Firefox"
                : /Chrome|CriOS/.test(ua)
                  ? "Chrome"
                  : /Safari/.test(ua)
                    ? "Safari"
                    : "Other";
  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "Other";
  return { device, browser, os };
}

/* Team / office IPs (INTERNAL_IPS, comma-separated). Only compared at
   request time, never stored. */
const INTERNAL_IPS = new Set(
  (process.env.INTERNAL_IPS ?? "").split(",").map((x) => x.trim()).filter(Boolean),
);
function clientIp(h: Headers) {
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "";
}

export function requestContext(req: Request) {
  const h = req.headers;
  const ip = INTERNAL_IPS.size ? clientIp(h) : "";
  const cookie = h.get("cookie") ?? "";
  const ua = h.get("user-agent") ?? "";
  let city = h.get("x-vercel-ip-city") ?? undefined;
  try {
    if (city) city = decodeURIComponent(city);
  } catch {
    /* keep raw */
  }
  return {
    ua,
    bot: isBot(ua),
    /* team device (ds_internal cookie) or office IP */
    internal: (ip !== "" && INTERNAL_IPS.has(ip)) || /(?:^|;\s*)ds_internal=1(?:;|$)/.test(cookie),
    country: h.get("x-vercel-ip-country") ?? undefined,
    city,
    ...parseUa(ua),
  };
}

/* ---------- small sanitizers shared by the tracking endpoints ---------- */

export const str = (v: unknown, max = 200) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;

export const ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
export const id = (v: unknown) => (typeof v === "string" && ID_RE.test(v) ? v : undefined);

/** path only — query strings can carry emails (the pre-call link does) */
export const cleanPath = (v: unknown) => {
  const s = str(v, 300);
  if (!s) return undefined;
  const p = s.split(/[?#]/)[0];
  return p.startsWith("/") ? p.slice(0, 200) : undefined;
};

export const host = (v: unknown) => {
  const s = str(v, 300);
  if (!s) return undefined;
  try {
    return new URL(s.includes("://") ? s : `https://${s}`).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
};

/** shallow props object: ≤ 20 keys, strings ≤ 300 chars, numbers, booleans */
export function cleanProps(v: unknown): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  let n = 0;
  for (const [k, val] of Object.entries(v)) {
    if (n >= 20 || !/^[a-z0-9_]{1,40}$/i.test(k)) continue;
    if (typeof val === "string") out[k] = val.slice(0, 300);
    else if (typeof val === "number" && Number.isFinite(val)) out[k] = val;
    else if (typeof val === "boolean") out[k] = val;
    else continue;
    n++;
  }
  return out;
}

export type Attribution = {
  landing_path?: string;
  referrer_host?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
};

export function cleanAttribution(v: unknown): Attribution {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    landing_path: cleanPath(o.landing),
    referrer_host: host(o.ref),
    utm_source: str(o.utm_source, 100),
    utm_medium: str(o.utm_medium, 100),
    utm_campaign: str(o.utm_campaign, 100),
    utm_content: str(o.utm_content, 100),
    utm_term: str(o.utm_term, 100),
  };
}
