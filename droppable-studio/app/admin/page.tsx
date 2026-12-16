import type { Metadata } from "next";
import Link from "next/link";
import { dbReady } from "@/lib/db";
import {
  dateTime,
  delta,
  getAudit,
  pct,
  rangeLabel,
  type Report,
} from "@/lib/audit";
import s from "./admin.module.css";
import { Extras, Fields, Journeys, Mentorship, Sections, Videos } from "./Deep";

/* Private audit dashboard — password-gated in proxy.ts. */
export const metadata: Metadata = {
  title: "Audit — Droppable Studio",
  robots: { index: false, follow: false },
};

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const period = q.p === "month" ? "month" : "week";
  const offset = Math.max(0, Math.min(60, parseInt(String(q.o ?? "0"), 10) || 0));

  if (!dbReady()) {
    return (
      <main className={s.page}>
        <div className={s.wrap}>
          <h1 className={s.h1}>
            Audit <em>not connected yet.</em>
          </h1>
          <p className={s.muted}>
            Set SUPABASE_URL and SUPABASE_SECRET_KEY (see .env.example) and
            run supabase/migrations/001_tracking.sql.
          </p>
        </div>
      </main>
    );
  }

  const audit = await getAudit(period, offset);
  if (!audit) {
    return (
      <main className={s.page}>
        <div className={s.wrap}>
          <h1 className={s.h1}>
            Audit <em>unavailable.</em>
          </h1>
          <p className={s.muted}>The database did not answer. Check the server logs.</p>
        </div>
      </main>
    );
  }

  const r = audit.current;
  const p = audit.previous;
  const sent = r.leads.filter((l) => l.status !== "partial");
  const partial = r.leads.filter((l) => l.status === "partial");
  const href = (pp: string, o: number) => `/admin?p=${pp}&o=${o}`;
  /* share of started forms that ended in a sent brief */
  const rate = (x: Report) =>
    x.totals.form_starts
      ? Math.min(100, Math.round((x.totals.leads_submitted / x.totals.form_starts) * 100))
      : 0;

  return (
    <main className={s.page}>
      <div className={s.wrap}>
        {/* ---------- header ---------- */}
        <header className={s.head}>
          <div>
            <p className={s.eyebrow}>
              Droppable Studio · audit ·{" "}
              <Link className={s.link} href={`/admin/mentorship?p=${period}&o=${offset}`}>mentorship pages →</Link>
            </p>
            <h1 className={s.h1}>
              {period === "week" ? "Weekly" : "Monthly"} <em>audit.</em>
            </h1>
            <p className={s.range}>
              {rangeLabel(r)} <span className={s.muted}>· compared with {rangeLabel(p)}</span>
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

        {/* ---------- headline numbers ---------- */}
        <section className={s.kpis} aria-label="Headline numbers">
          <Kpi label="Inquiries sent" now={r.totals.leads_submitted} before={p.totals.leads_submitted} />
          <Kpi label="Calls booked" now={r.totals.leads_booked} before={p.totals.leads_booked} />
          <Kpi label="Unfinished briefs" now={r.totals.leads_partial} before={p.totals.leads_partial} hint="stopped after giving contact details" />
          <Kpi label="Form starts" now={r.totals.form_starts} before={p.totals.form_starts} />
          <Kpi label="Started → sent" now={rate(r)} before={rate(p)} suffix="%" hint="share of started forms that were sent" />
          <Kpi label="Page views" now={r.totals.pageviews} before={p.totals.pageviews} />
          <Kpi label="Visits" now={r.visits ?? r.totals.sessions} before={p.visits ?? p.totals.sessions} hint="every visit, with or without cookies" />
          <Kpi label="Avg. time on page" now={r.totals.avg_active_s ?? 0} before={p.totals.avg_active_s ?? 0} suffix="s" />
        </section>

        {/* ---------- daily ---------- */}
        <Card title="Day by day" note="bars: page views · dot: briefs sent">
          <Daily r={r} />
        </Card>

        <div className={s.grid2}>
          <Card title="Funnel" note="from first view to booked call">
            <Funnel r={r} />
          </Card>
          <Card title="Where they come from" note="utm_source, else referring site">
            <Bars rows={r.sources.map((x) => ({ k: x.source, n: x.views }))} />
          </Card>
        </div>

        {/* ---------- form ---------- */}
        <Card title="The inquiry form, step by step" note="“Stopped here” = fills whose last screen was this one and never sent">
          <FormSteps r={r} />
        </Card>

        {r.form_answers.length > 0 && (
          <Card title="What people pick" note="multiple-choice answers on completed steps">
            <Answers r={r} />
          </Card>
        )}

        {/* ---------- leads ---------- */}
        <Card
          title={`Inquiries sent (${sent.length})`}
          action={<a className={s.link} href={`/api/admin/leads.csv?p=${period}&o=${offset}`}>Export CSV</a>}
        >
          <Leads rows={sent} />
        </Card>

        <Card title={`Unfinished briefs (${partial.length})`} note="gave contact details, never sent — worth one follow-up">
          <Leads rows={partial} partial />
        </Card>

        <div className={s.grid2}>
          <Card title="Sent briefs by industry">
            <Bars rows={toRows(r.lead_breakdown.industry)} />
          </Card>
          <Card title="Sent briefs by source">
            <Bars rows={toRows(r.lead_breakdown.source)} />
          </Card>
          <Card title="Urgency (1–10)">
            <Bars rows={toRows(r.lead_breakdown.urgency)} />
          </Card>
          <Card title="Ready to start">
            <Bars rows={toRows(r.lead_breakdown.start)} />
          </Card>
        </div>

        <Journeys r={r} />

        {/* ---------- mentorship ---------- */}
        <Mentorship r={r} />

        {/* ---------- every form field ---------- */}
        <Fields r={r} />

        {/* ---------- pre-call page ---------- */}
        <Card title="Pre-call page — who prepared" note="/thank-you-confirmation, people who accepted analytics">
          <PrecallTable r={r} />
          <p className={s.foot}>
            Everyone (incl. anonymous): {r.precall_anonymous.visits + r.precall.reduce((a, b) => a + b.visits, 0)} visits ·
            main video played {r.precall_anonymous.main_video_plays}× · finished {r.precall_anonymous.main_video_finished}× ·
            calendar clicks {r.precall_anonymous.calendar_clicks}
          </p>
        </Card>

        {/* ---------- videos and pages ---------- */}
        <Videos r={r} />
        <Sections r={r} />

        {/* ---------- site ---------- */}
        <div className={s.grid2}>
          <Card title="Top pages">
            <Bars rows={r.top_pages.map((x) => ({ k: x.path, n: x.views }))} />
          </Card>
          <Card title="Campaign links" note="utm source / medium / campaign / content">
            <Bars rows={r.campaigns.map((x) => ({ k: x.campaign, n: x.views }))} />
          </Card>
          <Card title="Clicks">
            <Bars rows={r.clicks.map((x) => ({ k: `${x.label} · ${x.path}`, n: x.n }))} />
          </Card>
          <Card title="Scroll depth" note="share of views reaching half / the end">
            <Bars rows={r.scroll.map((x) => ({ k: `${x.path} · ${pct(x.r50, x.views)} / ${pct(x.r100, x.views)}`, n: x.views }))} />
          </Card>
          <Card title="Countries">
            <Bars rows={r.countries.map((x) => ({ k: x.country, n: x.views }))} />
          </Card>
          <Card title="Devices">
            <Bars rows={r.devices.map((x) => ({ k: x.device, n: x.views }))} />
          </Card>
          <Card title="Cookie choices">
            <Bars
              rows={[
                { k: "Accepted all", n: r.consent.all },
                { k: "Analytics only", n: r.consent.analytics_only },
                { k: "Rejected", n: r.consent.rejected },
              ]}
            />
            <p className={s.foot}>
              {r.totals.anonymous_pageviews} of {r.totals.pageviews} page views were anonymous.
            </p>
          </Card>
        </div>

        <Extras r={r} />

        {r.errors.length > 0 && (
          <Card title="Page errors" note="JavaScript errors visitors hit">
            <Bars rows={r.errors.map((x) => ({ k: `${x.msg} · ${x.path}`, n: x.n }))} />
          </Card>
        )}
      </div>
    </main>
  );
}

/* ================================================================ pieces */

function Card({
  title,
  note,
  action,
  children,
}: {
  title: string;
  note?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className={s.card}>
      <div className={s.cardHead}>
        <h2>{title}</h2>
        {action}
      </div>
      {note && <p className={s.note}>{note}</p>}
      {children}
    </section>
  );
}

function Kpi({
  label,
  now,
  before,
  suffix = "",
  hint,
}: {
  label: string;
  now: number;
  before: number;
  suffix?: string;
  hint?: string;
}) {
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

const toRows = (o: Record<string, number>) =>
  Object.entries(o)
    .map(([k, n]) => ({ k, n }))
    .sort((a, b) => b.n - a.n);

function Bars({ rows }: { rows: { k: string; n: number }[] }) {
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

function Daily({ r }: { r: Report }) {
  if (!r.by_day.length) return <p className={s.empty}>No visits in this period yet.</p>;
  const max = Math.max(...r.by_day.map((d) => d.pageviews), 1);
  return (
    <div className={s.daily} role="table" aria-label="Page views and briefs per day">
      {r.by_day.map((d) => (
        <div key={d.day} className={s.day} role="row" title={`${d.day}: ${d.pageviews} views, ${d.form_starts} form starts, ${d.submits} briefs`}>
          <span className={s.dayBar} style={{ transform: `scaleY(${d.pageviews / max})` }} role="cell" aria-label={`${d.pageviews} views`} />
          {d.submits > 0 && <span className={s.dayDot} aria-label={`${d.submits} briefs`}>{d.submits}</span>}
          <span className={s.dayLabel} role="cell">
            {new Date(`${d.day}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
          </span>
        </div>
      ))}
    </div>
  );
}

function Funnel({ r }: { r: Report }) {
  const max = Math.max(...r.funnel.map((x) => x.n), 1);
  return (
    <ol className={s.funnel}>
      {r.funnel.map((f, i) => {
        const prev = i ? r.funnel[i - 1].n : 0;
        return (
          <li key={f.label}>
            <span className={s.barLabel}>{f.label}</span>
            <span className={s.barTrack} aria-hidden="true">
              <span style={{ transform: `scaleX(${f.n / max})` }} />
            </span>
            <span className={s.barN}>
              {f.n.toLocaleString("en-GB")}
              {i > 0 && <small> {pct(f.n, prev)}</small>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function FormSteps({ r }: { r: Report }) {
  if (!r.form_steps.length) return <p className={s.empty}>No form activity yet.</p>;
  const worst = Math.max(...r.form_steps.map((x) => x.stopped_here));
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead>
          <tr>
            <th>#</th>
            <th>Step</th>
            <th>Seen</th>
            <th>Completed</th>
            <th>Stopped here</th>
            <th>Avg. time</th>
            <th>Errors</th>
          </tr>
        </thead>
        <tbody>
          {r.form_steps.map((x) => (
            <tr key={x.step} className={worst > 0 && x.stopped_here === worst ? s.hot : ""}>
              <td>{x.step}</td>
              <td>{x.name}</td>
              <td>{x.views}</td>
              <td>{x.completes}</td>
              <td>{x.stopped_here}</td>
              <td>{x.avg_s != null ? `${x.avg_s}s` : "—"}</td>
              <td>{x.errors}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Answers({ r }: { r: Report }) {
  const byQ = new Map<string, { k: string; n: number }[]>();
  for (const a of r.form_answers) {
    if (!byQ.has(a.question)) byQ.set(a.question, []);
    byQ.get(a.question)!.push({ k: a.answer, n: a.n });
  }
  return (
    <div className={s.grid2}>
      {[...byQ].map(([question, rows]) => (
        <div key={question}>
          <h3 className={s.h3}>{question}</h3>
          <Bars rows={rows} />
        </div>
      ))}
    </div>
  );
}

function Leads({ rows, partial }: { rows: Report["leads"]; partial?: boolean }) {
  if (!rows.length) return <p className={s.empty}>None in this period.</p>;
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead>
          <tr>
            <th>When</th>
            {!partial && <th>Status</th>}
            <th>Name</th>
            <th>Brand</th>
            <th>Contact</th>
            <th>Industry</th>
            <th>Urgency</th>
            <th>Start</th>
            <th>Source</th>
            <th>{partial ? "Stopped at" : "Call"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l, i) => (
            <tr key={`${l.email}-${i}`}>
              <td>{dateTime(l.created_at)}</td>
              {!partial && (
                <td>
                  <span className={`${s.pill} ${l.status === "booked" ? s.pillOn : ""}`}>{l.status}</span>
                </td>
              )}
              <td>
                {l.name || "—"}
                {l.type && l.type !== "Brand project" && <small className={s.muted}> · {l.type}</small>}
              </td>
              <td>
                {l.company || "—"}
                {l.website && (
                  <small>
                    {" "}
                    <a className={s.link} href={l.website.startsWith("http") ? l.website : `https://${l.website}`} target="_blank" rel="noopener noreferrer">site</a>
                  </small>
                )}
                {l.social && <small className={s.muted}> · {l.social}</small>}
              </td>
              <td>
                {l.email ? <a className={s.link} href={`mailto:${l.email}`}>{l.email}</a> : "—"}
                {l.phone && <small className={s.muted}><br />{l.phone}</small>}
              </td>
              <td>{l.industry || "—"}</td>
              <td>{l.urgency || "—"}</td>
              <td>{l.start || "—"}</td>
              <td>{l.source}{l.country ? ` · ${l.country}` : ""}</td>
              <td>{partial ? l.last_step || "—" : dateTime(l.call_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PrecallTable({ r }: { r: Report }) {
  if (!r.precall.length) return <p className={s.empty}>No identified visits yet.</p>;
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead>
          <tr>
            <th>Who</th>
            <th>Visits</th>
            <th>Main video</th>
            <th>Other videos</th>
            <th>Calendar</th>
            <th>Scrolled</th>
            <th>Last visit</th>
          </tr>
        </thead>
        <tbody>
          {r.precall.map((x) => (
            <tr key={x.email}>
              <td>
                {x.name || "—"}
                <small className={s.muted}><br />{x.email}</small>
              </td>
              <td>{x.visits}</td>
              <td>
                <span className={`${s.pill} ${x.main_video_pct >= 75 ? s.pillOn : ""}`}>{x.main_video_pct}%</span>
              </td>
              <td>
                {Object.entries(x.videos)
                  .filter(([v]) => v !== "Watch before your call")
                  .map(([v, n]) => `${v} ${n}%`)
                  .join(" · ") || "—"}
              </td>
              <td>{x.added_to_calendar ? "Yes" : "—"}</td>
              <td>{x.max_scroll != null ? `${x.max_scroll}%` : "—"}</td>
              <td>{dateTime(x.last_visit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
