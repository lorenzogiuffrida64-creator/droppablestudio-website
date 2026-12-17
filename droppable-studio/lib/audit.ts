/**
 * The audit report — one JSON document per period, computed in SQL by
 * audit_period() / audit_report() (supabase/migrations/001_tracking.sql).
 * Shared by the /admin dashboard and the weekly / monthly email.
 */
import "server-only";
import { dbRpc } from "@/lib/db";

export type Named<K extends string> = Record<K, string> & Record<string, string | number>;

export type Lead = {
  created_at: string;
  status: "partial" | "submitted" | "booked";
  type: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  website: string | null;
  social: string | null;
  industry: string | null;
  urgency: string | null;
  start: string | null;
  call_at: string | null;
  last_step: string | null;
  source: string;
  country: string | null;
};

export type Precall = {
  email: string;
  name: string | null;
  visits: number;
  last_visit: string;
  main_video_pct: number;
  videos: Record<string, number>;
  added_to_calendar: boolean;
  max_scroll: number | null;
};

export type Report = {
  from: string;
  to: string;
  totals: {
    pageviews: number;
    visitors: number;
    sessions: number;
    anonymous_pageviews: number;
    avg_active_s: number | null;
    leads_submitted: number;
    leads_booked: number;
    leads_partial: number;
    form_starts: number;
    precall_visits: number;
  };
  by_day: { day: string; pageviews: number; form_starts: number; submits: number }[];
  funnel: { label: string; n: number }[];
  form_steps: {
    step: number;
    name: string;
    views: number;
    completes: number;
    avg_s: number | null;
    errors: number;
    stopped_here: number;
  }[];
  form_answers: { question: string; answer: string; n: number }[];
  top_pages: { path: string; views: number; visitors: number }[];
  sources: { source: string; views: number; visitors: number }[];
  campaigns: { campaign: string; views: number }[];
  countries: { country: string; views: number }[];
  devices: { device: string; views: number }[];
  clicks: { label: string; path: string; n: number }[];
  videos: { video: string; path: string; plays: number; reached_50: number; finished: number }[];
  scroll: { path: string; views: number; r50: number; r100: number }[];
  leads: Lead[];
  lead_breakdown: Record<"industry" | "urgency" | "start" | "source", Record<string, number>>;
  precall: Precall[];
  precall_anonymous: {
    visits: number;
    main_video_plays: number;
    main_video_finished: number;
    calendar_clicks: number;
  };
  consent: { all: number; analytics_only: number; rejected: number };
  errors: { msg: string; path: string; n: number }[];
};

/* keys added by audit_extra() (migration 003); optional so the dashboard
   still renders against a database without it */
export type MentorshipAudit = {
  totals: {
    visits: number; landing_visits: number; applications: number; calls_booked: number;
    avg_active_s: number | null; video_viewers: number;
  };
  pages: { path: string; visits: number; avg_active_s: number | null; avg_scroll: number | null; reached_end: number; leaves: number; clicks: number }[];
  by_day: { day: string; visits: number; applications: number; booked: number }[];
  sources: { source: string; visits: number; applications: number }[];
  campaigns: { campaign: string; visits: number }[];
  devices: { device: string; visits: number }[];
  countries: { country: string; visits: number }[];
  clicks: { label: string; path: string; n: number }[];
  applicants: {
    created_at: string; name: string | null; email: string | null; whatsapp: string | null; portfolio: string | null;
    answers: Record<string, string>; booked: boolean; source: string; device: string | null; country: string | null;
    /* every UTM of the visit the application came from (ads), and the setter link code */
    utm?: { source?: string; medium?: string; campaign?: string; content?: string; term?: string };
    lead_code?: string | null;
  }[];
};

export type Extra = {
  mt?: MentorshipAudit;
  visits?: number;
  sections?: { path: string; idx: number; section: string; reached: number; visits: number; stopped_here: number }[];
  video_detail?: {
    video: string; path: string; plays: number; viewers: number; duration_s: number | null;
    avg_watched_s: number | null; avg_pct: number | null; avg_furthest_pct: number | null;
    finished: number; avg_pauses: number | null; rewatched: number;
    stopped_0_25: number; stopped_25_50: number; stopped_50_75: number; stopped_75_100: number;
  }[];
  fields?: {
    form: string; field: string; order: number; visits: number; filled: number; avg_s: number | null;
    avg_changes: number | null; refocused: number; last_before_leaving: number;
  }[];
  mentorship?: {
    funnel: { label: string; n: number }[];
    avg_fill_s: number | null;
    avg_start_after_s: number | null;
    errors: { field: string; n: number }[];
    answers: { question: string; answer: string; n: number }[];
  };
  calendars?: { path: string; viewed: number; picked: number; booked: number }[];
  rage_clicks?: { label: string; path: string; n: number }[];
  screens?: { screen: string; visits: number }[];
  languages?: { lang: string; visits: number }[];
  journeys?: {
    created_at: string; status: string; type: string | null; name: string | null; company: string | null;
    pages: string[]; active_s: number | null; form_s: number | null; slowest_step: string | null;
    errors: number; videos: Record<string, number>; device: string | null; country: string | null; source: string;
  }[];
};

export type Audit = { period: "week" | "month"; current: Report & Extra; previous: Report & Extra };

export async function getAudit(period: "week" | "month", offset: number) {
  return dbRpc<Audit>("audit_period", { p_period: period, p_offset: offset });
}

/* ---------- formatting shared by the dashboard and the email ---------- */

const TZ = "Europe/Rome";

export function rangeLabel(r: Pick<Report, "from" | "to">) {
  const f = new Date(r.from);
  const t = new Date(new Date(r.to).getTime() - 1);
  const fmt = (d: Date, year: boolean) =>
    d.toLocaleDateString("en-GB", {
      timeZone: TZ,
      day: "numeric",
      month: "short",
      ...(year ? { year: "numeric" } : {}),
    });
  return `${fmt(f, false)} – ${fmt(t, true)}`;
}

export function dateTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "+12%" / "−30%" / "new" / "—" versus the previous period */
export function delta(now: number, before: number) {
  if (!before && !now) return { text: "—", dir: 0 };
  if (!before) return { text: "new", dir: 1 };
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return { text: "±0%", dir: 0 };
  return { text: `${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`, dir: pct > 0 ? 1 : -1 };
}

export const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

/** the step where most unfinished fills stopped */
export function worstStep(r: Report) {
  return [...r.form_steps].sort((a, b) => b.stopped_here - a.stopped_here)[0];
}
