/**
 * Weekly / monthly audit email + data-retention purge.
 *
 * Vercel Cron (vercel.json) calls
 *   /api/cron/report?period=week   every Monday 07:00 UTC  (last full week)
 *   /api/cron/report?period=month  the 1st of each month   (last full month)
 * with "Authorization: Bearer $CRON_SECRET".
 *
 * Sends to REPORT_TO (comma-separated), falling back to INQUIRY_TO, through
 * the same Resend setup as the inquiry emails. The weekly run also deletes
 * data past its retention period (purge_tracking() in the migration).
 */
import { dbRpc } from "@/lib/db";
import {
  dateTime,
  delta,
  getAudit,
  pct,
  rangeLabel,
  worstStep,
  type Report,
} from "@/lib/audit";

export const runtime = "nodejs";
export const maxDuration = 60;

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const url = new URL(req.url);
  const period = url.searchParams.get("period") === "month" ? "month" : "week";

  const purged = period === "week" ? await dbRpc("purge_tracking") : null;

  const audit = await getAudit(period, 1);
  if (!audit) return Response.json({ error: "database unavailable" }, { status: 503 });

  const apiKey = process.env.RESEND_API_KEY;
  const to = (process.env.REPORT_TO || process.env.INQUIRY_TO || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const from = process.env.INQUIRY_FROM || "Droppable Studio <onboarding@resend.dev>";
  if (!apiKey || !to.length) {
    return Response.json({ error: "email not configured", purged }, { status: 500 });
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  const { subject, html } = renderEmail(period, audit.current, audit.previous, site);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, html }),
  });
  if (!res.ok) {
    console.error("Report email failed", res.status, await res.text());
    return Response.json({ error: "email failed", purged }, { status: 502 });
  }
  return Response.json({ ok: true, period, purged });
}

function renderEmail(period: "week" | "month", r: Report, p: Report, site: string) {
  const label = period === "week" ? "Weekly" : "Monthly";
  const subject = `📊 ${label} audit · ${rangeLabel(r)} · ${r.totals.leads_submitted} inquiries, ${r.totals.leads_booked} calls`;

  const kpi = (name: string, now: number, before: number) => {
    const d = delta(now, before);
    return `<td style="padding:14px 16px;background:#243A52;border-radius:14px;color:#CFD7C7;vertical-align:top">
      <div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#9FB0A6;font-weight:700">${esc(name)}</div>
      <div style="font-size:30px;font-weight:800;color:#EAF0E3;letter-spacing:-.04em;margin:4px 0">${now}</div>
      <div style="font-size:12px;color:#CFD7C7">${esc(d.text)} <span style="color:#9FB0A6">vs ${before}</span></div></td>`;
  };

  const sent = r.leads.filter((l) => l.status !== "partial");
  const partial = r.leads.filter((l) => l.status === "partial");
  const worst = worstStep(r);

  const row = (cells: string[]) =>
    `<tr>${cells.map((c) => `<td style="padding:7px 10px 7px 0;border-bottom:1px solid #C4CDBB;vertical-align:top">${c}</td>`).join("")}</tr>`;
  const head = (cells: string[]) =>
    `<tr>${cells.map((c) => `<th style="text-align:left;padding:6px 10px 6px 0;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#5F7187">${c}</th>`).join("")}</tr>`;
  const table = (h: string[], rows: string[][]) =>
    rows.length
      ? `<table style="border-collapse:collapse;width:100%;font-size:13px">${head(h)}${rows.map(row).join("")}</table>`
      : `<p style="color:#5F7187">None.</p>`;
  const h2 = (t: string) =>
    `<h2 style="font-size:17px;letter-spacing:-.03em;color:#1B2C40;margin:28px 0 8px">${esc(t)}</h2>`;

  const highlights: string[] = [];
  if (worst && worst.stopped_here > 0)
    highlights.push(`Most unfinished forms stopped at <b>${esc(worst.name)}</b> (${worst.stopped_here}).`);
  const topSource = r.sources[0];
  if (topSource) highlights.push(`Top source: <b>${esc(topSource.source)}</b> (${topSource.views} views).`);
  const notWatched = r.precall.filter((x) => x.main_video_pct < 50);
  if (notWatched.length)
    highlights.push(`${notWatched.length} booked lead(s) watched less than half of the pre-call video.`);
  if (partial.length)
    highlights.push(`${partial.length} unfinished brief(s) with contact details, worth a follow-up.`);

  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#CFD7C7;color:#355070;padding:28px 20px">
  <div style="max-width:720px;margin:0 auto">
    <div style="font-size:11px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;color:#5F7187">Droppable Studio · ${label.toLowerCase()} audit</div>
    <h1 style="font-size:30px;letter-spacing:-.04em;color:#1B2C40;margin:6px 0 2px">${esc(rangeLabel(r))}</h1>
    <div style="color:#5F7187;font-size:13px;margin-bottom:18px">compared with ${esc(rangeLabel(p))}</div>

    <table style="border-collapse:separate;border-spacing:8px;width:100%;margin:0 -8px"><tr>
      ${kpi("Inquiries", r.totals.leads_submitted, p.totals.leads_submitted)}
      ${kpi("Calls booked", r.totals.leads_booked, p.totals.leads_booked)}
      ${kpi("Unfinished", r.totals.leads_partial, p.totals.leads_partial)}
    </tr><tr>
      ${kpi("Form starts", r.totals.form_starts, p.totals.form_starts)}
      ${kpi("Page views", r.totals.pageviews, p.totals.pageviews)}
      ${kpi("Pre-call visits", r.totals.precall_visits, p.totals.precall_visits)}
    </tr></table>

    ${highlights.length ? `${h2("What stands out")}<ul style="padding-left:18px;margin:0">${highlights.map((h) => `<li style="margin:4px 0">${h}</li>`).join("")}</ul>` : ""}

    ${h2("Funnel")}
    ${table(["Stage", "Count", "From previous"], r.funnel.map((f, i) => [esc(f.label), String(f.n), i ? pct(f.n, r.funnel[i - 1].n) : ""]))}

    ${h2("Form: where people stop")}
    ${table(["#", "Step", "Seen", "Done", "Stopped", "Avg"], r.form_steps.map((s) => [String(s.step), esc(s.name), String(s.views), String(s.completes), String(s.stopped_here), s.avg_s != null ? `${s.avg_s}s` : "—"]))}

    ${h2(`Inquiries sent (${sent.length})`)}
    ${table(["When", "Who", "Brand", "Industry", "Urgency", "Source", "Call"], sent.map((l) => [esc(dateTime(l.created_at)), `${esc(l.name)}<br><span style="color:#5F7187">${esc(l.email)}</span>`, esc(l.company), esc(l.industry), esc(l.urgency), esc(l.source), esc(dateTime(l.call_at))]))}

    ${h2(`Unfinished briefs (${partial.length})`)}
    ${table(["When", "Who", "Brand", "Stopped at"], partial.map((l) => [esc(dateTime(l.created_at)), `${esc(l.name)}<br><span style="color:#5F7187">${esc(l.email)} ${esc(l.phone)}</span>`, esc(l.company), esc(l.last_step)]))}

    ${h2("Pre-call page")}
    ${table(["Who", "Visits", "Main video", "Calendar"], r.precall.map((x) => [`${esc(x.name)}<br><span style="color:#5F7187">${esc(x.email)}</span>`, String(x.visits), `${x.main_video_pct}%`, x.added_to_calendar ? "Yes" : "—"]))}

    ${h2("Sources")}
    ${table(["Source", "Views"], r.sources.slice(0, 8).map((x) => [esc(x.source), String(x.views)]))}

    <p style="margin-top:28px"><a href="${esc(site)}/admin?p=${period}&o=1" style="display:inline-block;background:#355070;color:#CFD7C7;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">Open the full audit →</a></p>
  </div></div>`;

  return { subject, html };
}
