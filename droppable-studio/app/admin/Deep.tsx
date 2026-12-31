/**
 * The deeper audit sections of /admin (data from audit_extra(), migration
 * 003): mentorship funnel, page sections, video drop-off, form fields, one
 * line per lead, booking calendars, frustration clicks, screens, languages.
 */
import type { Extra, Report } from "@/lib/audit";
import { dateTime, pct } from "@/lib/audit";
import s from "./admin.module.css";

type R = Report & Extra;

const FORM_NAMES: Record<string, string> = {
  mentorship: "Mentorship application",
  "/inquiry": "Agency inquiry form",
  "/brief": "Brief (call already booked)",
};
const formName = (f: string) => FORM_NAMES[f] ?? f;
const secs = (n: number | null | undefined) => (n == null ? "—" : n >= 90 ? `${Math.round(n / 60)}m` : `${n}s`);

export function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className={s.card}>
      <div className={s.cardHead}>
        <h2>{title}</h2>
      </div>
      {note && <p className={s.note}>{note}</p>}
      {children}
    </section>
  );
}

const Empty = ({ children = "Nothing yet." }: { children?: React.ReactNode }) => (
  <p className={s.empty}>{children}</p>
);

function Steps({ rows }: { rows: { label: string; n: number }[] }) {
  const max = Math.max(...rows.map((x) => x.n), 1);
  return (
    <ol className={s.funnel}>
      {rows.map((f, i) => (
        <li key={f.label}>
          <span className={s.barLabel}>{f.label}</span>
          <span className={s.barTrack} aria-hidden="true">
            <span style={{ transform: `scaleX(${f.n / max})` }} />
          </span>
          <span className={s.barN}>
            {f.n.toLocaleString("en-GB")}
            {i > 0 && <small> {pct(f.n, rows[i - 1].n)}</small>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function SimpleBars({ rows }: { rows: { k: string; n: number }[] }) {
  if (!rows.length) return <Empty />;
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

/* ---------------------------------------------------------------- mentorship */
export function Mentorship({ r }: { r: R }) {
  const m = r.mentorship;
  if (!m) return null;
  const answers = m.answers.reduce<Record<string, { answer: string; n: number }[]>>((acc, a) => {
    (acc[a.question] ||= []).push({ answer: a.answer, n: a.n });
    return acc;
  }, {});
  return (
    <>
      <div className={s.grid2}>
        <Card
          title="Mentorship funnel"
          note={`page → application → call · avg. ${secs(m.avg_fill_s)} to fill in, started after ${secs(m.avg_start_after_s)}`}
        >
          <Steps rows={m.funnel} />
        </Card>
        <Card title="Mentorship: where the form trips people" note="first field flagged when they pressed submit">
          <SimpleBars rows={m.errors.map((e) => ({ k: e.field, n: e.n }))} />
        </Card>
      </div>
      {Object.keys(answers).length > 0 && (
        <Card title="Mentorship: what applicants answer" note="latest choice per application">
          <div className={s.grid2}>
            {Object.entries(answers).map(([q, rows]) => (
              <div key={q}>
                <p className={s.barLabel}>{q}</p>
                <SimpleBars rows={rows.map((x) => ({ k: x.answer, n: x.n }))} />
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- sections */
export function Sections({ r }: { r: R }) {
  const rows = r.sections ?? [];
  if (!rows.length)
    return (
      <Card title="Where people stop on each page">
        <Empty>No section data yet.</Empty>
      </Card>
    );
  const byPage = rows.reduce<Record<string, typeof rows>>((acc, x) => {
    (acc[x.path] ||= []).push(x);
    return acc;
  }, {});
  return (
    <Card
      title="Where people stop on each page"
      note="each block of the page: share of visits that scrolled to it · “Last seen” = visits whose deepest block was this one"
    >
      {Object.entries(byPage).map(([path, secs]) => {
        const worst = Math.max(...secs.map((x) => x.stopped_here));
        return (
          <div key={path} className={s.tableWrap}>
            <p className={s.barLabel}>
              {path} <span className={s.muted}>· {secs[0].visits} visits</span>
            </p>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Block</th>
                  <th>Reached</th>
                  <th>Last seen</th>
                </tr>
              </thead>
              <tbody>
                {secs.map((x) => (
                  <tr key={x.idx} className={worst > 0 && x.stopped_here === worst ? s.hot : ""}>
                    <td>{x.idx + 1}</td>
                    <td>{x.section}</td>
                    <td>
                      {x.reached} <span className={s.muted}>{pct(x.reached, x.visits)}</span>
                    </td>
                    <td>{x.stopped_here}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </Card>
  );
}

/* ---------------------------------------------------------------- videos */
export function Videos({ r }: { r: R }) {
  const rows = r.video_detail ?? [];
  return (
    <Card
      title="Videos in detail"
      note="per video: who played it, how much they really watched, and where the ones who didn't finish stopped"
    >
      {!rows.length ? (
        <Empty>No video plays yet.</Empty>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Video</th>
                <th>Page</th>
                <th>Viewers</th>
                <th>Plays</th>
                <th>Length</th>
                <th>Avg. watched</th>
                <th>Finished</th>
                <th>Stopped at 0–25% · 25–50% · 50–75% · 75%+</th>
                <th>Pauses</th>
                <th>Rewatched</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={`${v.path}|${v.video}`}>
                  <td>{v.video}</td>
                  <td>{v.path}</td>
                  <td>{v.viewers}</td>
                  <td>{v.plays}</td>
                  <td>{secs(v.duration_s)}</td>
                  <td>
                    {secs(v.avg_watched_s)} <span className={s.muted}>{v.avg_pct ?? 0}%</span>
                  </td>
                  <td>
                    {v.finished} <span className={s.muted}>{pct(v.finished, v.viewers)}</span>
                  </td>
                  <td>
                    {v.stopped_0_25} · {v.stopped_25_50} · {v.stopped_50_75} · {v.stopped_75_100}
                  </td>
                  <td>{v.avg_pauses ?? 0}</td>
                  <td>{v.rewatched}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ---------------------------------------------------------------- fields */
export function Fields({ r }: { r: R }) {
  const rows = r.fields ?? [];
  const byForm = rows.reduce<Record<string, typeof rows>>((acc, x) => {
    (acc[x.form] ||= []).push(x);
    return acc;
  }, {});
  return (
    <Card
      title="Every form field"
      note="time spent, corrections, left empty · “Last before leaving” = people who left the form for good right after this field (never what they typed)"
    >
      {!rows.length ? (
        <Empty>No form activity yet.</Empty>
      ) : (
        Object.entries(byForm).map(([form, list]) => {
          const worst = Math.max(...list.map((x) => x.last_before_leaving));
          return (
            <div key={form} className={s.tableWrap}>
              <p className={s.barLabel}>{formName(form)}</p>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Touched</th>
                    <th>Left empty</th>
                    <th>Avg. time</th>
                    <th>Avg. edits</th>
                    <th>Came back to it</th>
                    <th>Last before leaving</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((x) => (
                    <tr key={x.field} className={worst > 0 && x.last_before_leaving === worst ? s.hot : ""}>
                      <td>{x.field}</td>
                      <td>{x.visits}</td>
                      <td>{x.visits - x.filled}</td>
                      <td>{secs(x.avg_s)}</td>
                      <td>{x.avg_changes ?? 0}</td>
                      <td>{x.refocused}</td>
                      <td>{x.last_before_leaving}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })
      )}
    </Card>
  );
}

/* ---------------------------------------------------------------- journeys */
export function Journeys({ r }: { r: R }) {
  const rows = r.journeys ?? [];
  return (
    <Card
      title="Each lead, what they did before sending"
      note="briefs and mentorship applications of this period, joined to the visit they came from"
    >
      {!rows.length ? (
        <Empty>No leads in this period.</Empty>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>Form</th>
                <th>Status</th>
                <th>Time on site</th>
                <th>Time on form</th>
                <th>Slowest step</th>
                <th>Errors</th>
                <th>Videos watched</th>
                <th>Pages</th>
                <th>Device · source</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((j, i) => (
                <tr key={`${j.created_at}-${i}`}>
                  <td>{dateTime(j.created_at)}</td>
                  <td>
                    {j.name || "—"}
                    {j.company && <span className={s.muted}> · {j.company}</span>}
                  </td>
                  <td>{j.type === "Mentorship" || j.type === "Droppable Secrets" ? j.type : "Agency"}</td>
                  <td>{j.status}</td>
                  <td>{secs(j.active_s)}</td>
                  <td>{secs(j.form_s)}</td>
                  <td>{j.slowest_step ?? "—"}</td>
                  <td>{j.errors}</td>
                  <td>
                    {Object.keys(j.videos).length
                      ? Object.entries(j.videos)
                          .map(([v, p]) => `${v} ${p}%`)
                          .join(" · ")
                      : "—"}
                  </td>
                  <td>{j.pages.join(", ") || "—"}</td>
                  <td>
                    {j.device ?? "—"} · {j.source}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ---------------------------------------------------------------- small cards */
export function Extras({ r }: { r: R }) {
  return (
    <div className={s.grid2}>
      <Card title="Booking calendars" note="calendar shown → time picked → booked">
        {(r.calendars ?? []).length ? (
          <SimpleBars
            rows={(r.calendars ?? []).flatMap((c) => [
              { k: `${c.path} · shown`, n: c.viewed },
              { k: `${c.path} · time picked`, n: c.picked },
              { k: `${c.path} · booked`, n: c.booked },
            ])}
          />
        ) : (
          <Empty />
        )}
      </Card>
      <Card title="Frustration clicks" note="3+ rapid clicks on the same spot: something looked clickable or didn't respond">
        <SimpleBars rows={(r.rage_clicks ?? []).map((x) => ({ k: `${x.label} · ${x.path}`, n: x.n }))} />
      </Card>
      <Card title="Screens">
        <SimpleBars rows={(r.screens ?? []).map((x) => ({ k: x.screen, n: x.visits }))} />
      </Card>
      <Card title="Languages" note="browser language">
        <SimpleBars rows={(r.languages ?? []).map((x) => ({ k: x.lang, n: x.visits }))} />
      </Card>
    </div>
  );
}
