import type { Metadata } from "next";
import Link from "next/link";
import { dbReady, dbRpc } from "@/lib/db";
import { dateTime, delta, getAudit, pct, rangeLabel, type MentorshipAudit } from "@/lib/audit";
import s from "../admin.module.css";
import { Card, Fields, Journeys, Mentorship, Sections, Videos } from "../Deep";

/* Mentorship-only audit: every /mentorship* page. Password-gated in proxy.ts. */
export const metadata: Metadata = {
  title: "Mentorship audit — Droppable Studio",
  robots: { index: false, follow: false },
};

type Search = Promise<Record<string, string | string[] | undefined>>;

const PAGE_NAMES: Record<string, string> = {
  "/mentorship": "Landing page",
  "/mentorship/apply": "Application",
  "/mentorship/book": "Book the call",
  "/mentorship/confirmed": "Confirmation",
};
const secs = (n: number | null | undefined) => (n == null ? "—" : n >= 90 ? `${Math.round(n / 60)}m` : `${n}s`);
const isMt = (path: string) => path.startsWith("/mentorship");

export default async function MentorshipAuditPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const period = q.p === "month" ? "month" : "week";
  const offset = Math.max(0, Math.min(60, parseInt(String(q.o ?? "0"), 10) || 0));
  const href = (pp: string, o: number) => `/admin/mentorship?p=${pp}&o=${o}`;

  const audit = dbReady() ? await getAudit(period, offset) : null;
  if (!audit?.current.mt) {
    return (
      <main className={s.page}>
        <div className={s.wrap}>
          <h1 className={s.h1}>
            Mentorship audit <em>unavailable.</em>
          </h1>
          <p className={s.muted}>
            The database did not answer, or supabase/migrations/004_mentorship_audit.sql has not been run.
          </p>
        </div>
      </main>
    );
  }

  const full = audit.current;
  const links = (await dbRpc<LeadLink[]>("mt_lead_links", { p_from: full.from, p_to: full.to })) ?? [];
  const m = full.mt as MentorshipAudit;
  const pm = (audit.previous.mt ?? m) as MentorshipAudit;
  /* the site-wide sections, narrowed to the mentorship pages */
  const r = {
    ...full,
    video_detail: (full.video_detail ?? []).filter((v) => isMt(v.path)),
    sections: (full.sections ?? []).filter((x) => isMt(x.path)),
    fields: (full.fields ?? []).filter((x) => x.form === "mentorship"),
    journeys: (full.journeys ?? []).filter((j) => j.type === "Mentorship"),
  };
  const rate = (x: MentorshipAudit) =>
    x.totals.landing_visits ? Math.min(100, Math.round((x.totals.applications / x.totals.landing_visits) * 100)) : 0;

  return (
    <main className={s.page}>
      <div className={s.wrap}>
        <header className={s.head}>
          <div>
            <p className={s.eyebrow}>
              Droppable Studio · <Link className={s.link} href={`/admin?p=${period}&o=${offset}`}>whole site</Link> · mentorship
            </p>
            <h1 className={s.h1}>
              Mentorship <em>audit.</em>
            </h1>
            <p className={s.range}>
              {rangeLabel(full)} <span className={s.muted}>· compared with {rangeLabel(audit.previous)}</span>
            </p>
          </div>
          <nav className={s.tabs} aria-label="Period">
            <Link className={period === "week" && offset === 0 ? s.on : ""} href={href("week", 0)}>This week</Link>
            <Link className={period === "week" && offset === 1 ? s.on : ""} href={href("week", 1)}>Last week</Link>
            <Link className={period === "month" && offset === 0 ? s.on : ""} href={href("month", 0)}>This month</Link>
            <Link className={period === "month" && offset === 1 ? s.on : ""} href={href("month", 1)}>Last month</Link>
            <span className={s.step}>
              <Link href={href(period, offset + 1)} aria-label="Earlier period">←</Link>
              {offset > 0 && <Link href={href(period, offset - 1)} aria-label="Later period">→</Link>}
            </span>
          </nav>
        </header>

        <section className={s.kpis} aria-label="Headline numbers">
          <Kpi label="Visits" now={m.totals.visits} before={pm.totals.visits} hint="all mentorship pages" />
          <Kpi label="Landing page visits" now={m.totals.landing_visits} before={pm.totals.landing_visits} />
          <Kpi label="Applications" now={m.totals.applications} before={pm.totals.applications} />
          <Kpi label="Calls booked" now={m.totals.calls_booked} before={pm.totals.calls_booked} />
          <Kpi label="Visit → application" now={rate(m)} before={rate(pm)} suffix="%" hint="applications per landing page visit" />
          <Kpi label="Watched a video" now={m.totals.video_viewers} before={pm.totals.video_viewers} hint="visits that played one" />
          <Kpi label="Avg. time on landing" now={m.totals.avg_active_s ?? 0} before={pm.totals.avg_active_s ?? 0} suffix="s" />
          <Kpi label="Application time" now={full.mentorship?.avg_fill_s ?? 0} before={audit.previous.mentorship?.avg_fill_s ?? 0} suffix="s" hint="first touch → sent" />
        </section>

        <Card title="Day by day" note="bars: visits · dot: applications">
          {!m.by_day.length ? (
            <p className={s.empty}>No visits in this period yet.</p>
          ) : (
            <div className={s.daily} role="table" aria-label="Visits and applications per day">
              {m.by_day.map((d) => {
                const max = Math.max(...m.by_day.map((x) => x.visits), 1);
                return (
                  <div key={d.day} className={s.day} role="row" title={`${d.day}: ${d.visits} visits, ${d.applications} applications, ${d.booked} calls`}>
                    <span className={s.dayBar} style={{ transform: `scaleY(${d.visits / max})` }} role="cell" aria-label={`${d.visits} visits`} />
                    {d.applications > 0 && <span className={s.dayDot} aria-label={`${d.applications} applications`}>{d.applications}</span>}
                    <span className={s.dayLabel} role="cell">
                      {new Date(`${d.day}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <LeadsSent links={links} />

        <Mentorship r={r} />

        <Card title="Each page" note="time actually spent (tab in view), how far down people scroll, share reaching the end">
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Page</th>
                  <th>Visits</th>
                  <th>Avg. time</th>
                  <th>Avg. scroll</th>
                  <th>Reached the end</th>
                  <th>Clicks</th>
                </tr>
              </thead>
              <tbody>
                {m.pages.map((x) => (
                  <tr key={x.path}>
                    <td>
                      {PAGE_NAMES[x.path] ?? x.path} <span className={s.muted}>{x.path}</span>
                    </td>
                    <td>{x.visits}</td>
                    <td>{secs(x.avg_active_s)}</td>
                    <td>{x.avg_scroll != null ? `${x.avg_scroll}%` : "—"}</td>
                    <td>{pct(x.reached_end, x.leaves)}</td>
                    <td>{x.clicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Videos r={r} />
        <Sections r={r} />
        <Fields r={r} />

        <Card title={`Applicants (${m.applicants.length})`} note="every application of the period with all its answers">
          {!m.applicants.length ? (
            <p className={s.empty}>No applications in this period.</p>
          ) : (
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Who</th>
                    <th>Answers</th>
                    <th>Call</th>
                    <th>Came from</th>
                  </tr>
                </thead>
                <tbody>
                  {m.applicants.map((a, i) => (
                    <tr key={`${a.created_at}-${i}`}>
                      <td>{dateTime(a.created_at)}</td>
                      <td>
                        <b>{a.name || "—"}</b>
                        <br />
                        <span className={s.muted}>
                          {a.email}
                          {a.whatsapp && <> · {a.whatsapp}</>}
                          {a.portfolio && <> · {a.portfolio}</>}
                        </span>
                      </td>
                      <td>
                        {Object.entries(a.answers).map(([k, v]) => (
                          <div key={k}>
                            <span className={s.muted}>{k}:</span> {v}
                          </div>
                        ))}
                      </td>
                      <td>{a.booked ? <span className={`${s.pill} ${s.pillOn}`}>Booked</span> : "—"}</td>
                      <td>
                        {a.lead_code ? <>Setter link <span className={s.muted}>/m/{a.lead_code}</span></> : a.source}
                        {a.utm && Object.keys(a.utm).length > 0 && (
                          <div>
                            {(["source", "medium", "campaign", "content", "term"] as const).map((k) =>
                              a.utm?.[k] ? (
                                <div key={k}>
                                  <span className={s.muted}>utm {k}:</span> {a.utm[k]}
                                </div>
                              ) : null,
                            )}
                          </div>
                        )}
                        <span className={s.muted}>{[a.device, a.country].filter(Boolean).join(" · ")}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Journeys r={r} />

        <div className={s.grid2}>
          <Card title="Where visits come from" note="first mentorship page of each visit · applications from that source">
            <Rows rows={m.sources.map((x) => ({ k: `${x.source}${x.applications ? ` · ${x.applications} applied` : ""}`, n: x.visits }))} />
          </Card>
          <Card title="Campaign links" note="utm source / medium / campaign / content">
            <Rows rows={m.campaigns.map((x) => ({ k: x.campaign, n: x.visits }))} />
          </Card>
          <Card title="Clicks">
            <Rows rows={m.clicks.map((x) => ({ k: `${x.label} · ${PAGE_NAMES[x.path] ?? x.path}`, n: x.n }))} />
          </Card>
          <Card title="Devices">
            <Rows rows={m.devices.map((x) => ({ k: x.device, n: x.visits }))} />
          </Card>
          <Card title="Countries">
            <Rows rows={m.countries.map((x) => ({ k: x.country, n: x.visits }))} />
          </Card>
          <Card title="Frustration clicks" note="3+ rapid clicks on the same spot">
            <Rows rows={(full.rage_clicks ?? []).filter((x) => isMt(x.path)).map((x) => ({ k: `${x.label} · ${PAGE_NAMES[x.path] ?? x.path}`, n: x.n }))} />
          </Card>
        </div>

        <p className={s.foot}>
          Setters: make each lead&apos;s link at droppablestudio.com/go. Mark your own phone or laptop as a team
          device once by opening droppablestudio.com/mentorship?internal=1, so your visits never count.
        </p>
      </div>
    </main>
  );
}

type LeadLink = {
  code: string; created_at: string; setter: string; source: string;
  lead_name: string | null; contact: string | null; sent_count: number;
  first_open: string | null; last_seen: string | null; visits: number;
  country: string | null; device: string | null;
  played: boolean; applied: boolean; booked: boolean;
};

const SOURCE_NAMES: Record<string, string> = { whatsapp: "WhatsApp", instagram: "Instagram", other: "Other" };
const hoursBetween = (a: string, b: string) => {
  const h = (new Date(b).getTime() - new Date(a).getTime()) / 36e5;
  return h < 1 ? `${Math.max(1, Math.round(h * 60))}m` : h < 48 ? `${Math.round(h)}h` : `${Math.round(h / 24)}d`;
};

/* stage 1: every link the setters sent in the period and what its lead did */
function LeadsSent({ links }: { links: LeadLink[] }) {
  const opened = links.filter((l) => l.first_open).length;
  return (
    <Card
      title={`Leads sent (${links.length})`}
      note={`links made in /go this period · ${opened} opened · team visits excluded · a visit = no gap over 30 min, so refreshes don't count twice`}
    >
      {!links.length ? (
        <p className={s.empty}>No links sent in this period. Setters make them at droppablestudio.com/go.</p>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Sent</th>
                <th>Lead</th>
                <th>Setter</th>
                <th>Opened</th>
                <th>Visits</th>
                <th>Played video</th>
                <th>Applied</th>
                <th>Booked</th>
                <th>Where</th>
              </tr>
            </thead>
            <tbody>
              {links.map((l) => (
                <tr key={l.code}>
                  <td>
                    {dateTime(l.created_at)}
                    {l.sent_count > 1 && <><br /><span className={s.muted}>sent {l.sent_count}×</span></>}
                  </td>
                  <td>
                    <b>{l.lead_name || "—"}</b>
                    <br />
                    <span className={s.muted}>{l.contact ? (l.contact.startsWith("@") ? l.contact : `+${l.contact}`) : ""} · /m/{l.code}</span>
                  </td>
                  <td>
                    {l.setter}
                    <br />
                    <span className={s.muted}>{SOURCE_NAMES[l.source] ?? l.source}</span>
                  </td>
                  <td>{l.first_open ? <>after {hoursBetween(l.created_at, l.first_open)}</> : <span className={s.muted}>not yet</span>}</td>
                  <td>{l.visits || "—"}</td>
                  <td>{l.played ? <span className={`${s.pill} ${s.pillOn}`}>Yes</span> : "—"}</td>
                  <td>{l.applied ? <span className={`${s.pill} ${s.pillOn}`}>Yes</span> : "—"}</td>
                  <td>{l.booked ? <span className={`${s.pill} ${s.pillOn}`}>Yes</span> : "—"}</td>
                  <td className={s.muted}>{[l.country, l.device].filter(Boolean).join(" · ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function Kpi({ label, now, before, suffix = "", hint }: { label: string; now: number; before: number; suffix?: string; hint?: string }) {
  const d = delta(now, before);
  return (
    <div className={s.kpi}>
      <p className={s.kLabel}>{label}</p>
      <p className={s.kValue}>
        {now.toLocaleString("en-GB")}
        {suffix}
      </p>
      <p className={`${s.kDelta} ${d.dir > 0 ? s.up : d.dir < 0 ? s.down : ""}`}>
        {d.text} <span className={s.muted}>vs {before.toLocaleString("en-GB")}{suffix}</span>
      </p>
      {hint && <p className={s.kHint}>{hint}</p>}
    </div>
  );
}

function Rows({ rows }: { rows: { k: string; n: number }[] }) {
  if (!rows.length) return <p className={s.empty}>Nothing yet.</p>;
  const max = Math.max(...rows.map((r) => r.n), 1);
  return (
    <ul className={s.bars}>
      {rows.map((r) => (
        <li key={r.k}>
          <span className={s.barLabel} title={r.k}>{r.k}</span>
          <span className={s.barTrack} aria-hidden="true">
            <span style={{ transform: `scaleX(${r.n / max})` }} />
          </span>
          <span className={s.barN}>{r.n.toLocaleString("en-GB")}</span>
        </li>
      ))}
    </ul>
  );
}
