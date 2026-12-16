/**
 * Client-side bridge to the first-party tracker in public/ds.js (loaded once
 * in app/layout.tsx). Calls made before it loads queue in window.dsq and run
 * when it boots. ds.js decides what may be stored, based on cookie consent:
 * without consent events are anonymous, ids and identify() are dropped.
 */
import { TRACKING_ON } from "@/config/features";

type Payload = Record<string, string | number | boolean | undefined>;

export type Attribution = Record<string, string>;

type DsApi = {
  track: (name: string, props?: Payload) => void;
  identify: (email: string, name?: string, source?: string) => void;
  vid: () => string | undefined;
  lead: () => string | undefined;
  attribution: () => Attribution;
  consent: () => { analytics: boolean; replay: boolean } | null;
  openConsent: () => void;
};

declare global {
  interface Window {
    ds?: DsApi;
    dsq?: unknown[][] | { push: (c: unknown[]) => void };
  }
}

function call(method: keyof DsApi, ...args: unknown[]) {
  if (!TRACKING_ON || typeof window === "undefined") return;
  if (window.ds) {
    (window.ds[method] as (...a: unknown[]) => unknown)(...args);
  } else {
    const q = (window.dsq ||= []) as { push: (c: unknown[]) => void };
    q.push([method, ...args]);
  }
}

export function track(event: string, payload: Payload = {}) {
  call("track", event, payload);
  if (process.env.NODE_ENV !== "production") console.info("[track]", event, payload);
}

export function identify(email: string, name?: string, source?: string) {
  call("identify", email, name, source);
}

/** the consenting visitor's first-party id, if any */
export const visitorId = () =>
  typeof window !== "undefined" ? window.ds?.vid() : undefined;

/** the setter link code of this lead (/m/<code>), if they came from one */
export function leadCode(): string | undefined {
  if (typeof window === "undefined") return undefined;
  if (window.ds) return window.ds.lead();
  const c = new URLSearchParams(window.location.search).get("l")?.toLowerCase();
  return c && /^[a-hjkmnp-z2-9]{7}$/.test(c) ? c : undefined;
}

/** first touch of this visit: landing page, referrer host, UTMs */
export function attribution(): Attribution {
  if (typeof window === "undefined") return {};
  if (window.ds) return window.ds.attribution();
  /* tracker not loaded yet (or blocked): read the current URL */
  return { landing: window.location.pathname, ...readUtms() };
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

/** UTMs from the current URL (stories link with ?utm_source=ig_story&utm_content=dayN). */
export function readUtms(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const q = new URLSearchParams(window.location.search);
  const out: Record<string, string> = {};
  for (const k of UTM_KEYS) {
    const v = q.get(k);
    if (v) out[k] = v.slice(0, 100);
  }
  return out;
}

export { UTM_KEYS };
