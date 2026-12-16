/**
 * Minimal server-only Supabase (PostgREST) client: plain fetch, no SDK.
 *
 *   SUPABASE_URL          https://<ref>.supabase.co
 *   SUPABASE_SECRET_KEY   the secret key (sb_secret_…) or legacy service_role
 *                         JWT. Server-only: never prefix it with NEXT_PUBLIC_.
 *
 * Unset → every call is a logged no-op, so the site keeps working (emails
 * still go out) before the database is connected.
 */
import "server-only";

const URL_ = process.env.SUPABASE_URL?.replace(/\/$/, "");
const KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export const dbReady = () => Boolean(URL_ && KEY);

function headers(extra: Record<string, string> = {}) {
  const h: Record<string, string> = {
    apikey: KEY!,
    "Content-Type": "application/json",
    ...extra,
  };
  /* legacy service_role keys are JWTs and also go in Authorization;
     new sb_secret_ keys are accepted in the apikey header alone */
  if (KEY!.startsWith("eyJ")) h.Authorization = `Bearer ${KEY}`;
  return h;
}

async function call(path: string, init: RequestInit) {
  if (!dbReady()) {
    console.warn("[db] SUPABASE_URL / SUPABASE_SECRET_KEY not set — skipped", path);
    return null;
  }
  const res = await fetch(`${URL_}/rest/v1/${path}`, { ...init, cache: "no-store" });
  if (!res.ok) {
    console.error("[db]", init.method, path, res.status, await res.text());
    return null;
  }
  const text = await res.text();
  return text ? JSON.parse(text) : true;
}

/** INSERT rows; with onConflict it becomes an upsert (merge) on that column. */
export function dbInsert(
  table: string,
  rows: Record<string, unknown> | Record<string, unknown>[],
  onConflict?: string,
) {
  const q = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : "";
  return call(`${table}${q}`, {
    method: "POST",
    headers: headers({
      Prefer: onConflict
        ? "resolution=merge-duplicates,return=minimal"
        : "return=minimal",
    }),
    body: JSON.stringify(rows),
  });
}

/** Call a SQL function (supabase/migrations/001_tracking.sql). */
export function dbRpc<T = unknown>(fn: string, args: Record<string, unknown> = {}) {
  return call(`rpc/${fn}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(args),
  }) as Promise<T | null>;
}

/** SELECT with a raw PostgREST query string, e.g. "leads?select=*&order=created_at.desc". */
export function dbSelect<T = unknown>(query: string) {
  return call(query, { method: "GET", headers: headers() }) as Promise<T | null>;
}

/** UPDATE rows matching a PostgREST filter, e.g. dbUpdate("lead_links", "code=eq.abc", {...}). */
export function dbUpdate(table: string, filter: string, patch: Record<string, unknown>) {
  return call(`${table}?${filter}`, {
    method: "PATCH",
    headers: headers({ Prefer: "return=minimal" }),
    body: JSON.stringify(patch),
  });
}
