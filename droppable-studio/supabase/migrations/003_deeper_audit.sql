-- Deeper audit: page sections reached, video drop-off, field-by-field form
-- timing, the mentorship funnel, booking calendars, rage clicks, screens, and
-- one line per lead with what they did on the site.
--
-- audit_extra() returns extra keys that audit_period() merges into each
-- period's report (audit_report() || audit_extra()), so nothing in the
-- existing report changes.
--
-- "Visits" are counted by session id. Since this version every visit has
-- one: with cookie consent it lasts the browser session, without consent it
-- lives only in the tab's memory (never stored on the device).

create or replace function public.audit_extra(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
set search_path = public
as $$
with
ev as (
  select *, coalesce(session_id, 'e' || id::text) as visit
  from public.events where ts >= p_from and ts < p_to
),
pv as (select * from ev where name = 'page_view'),

-- ---- page sections
sec as (
  select path, (props->>'idx')::int as idx, max(props->>'section') as section,
         count(distinct visit) as reached
  from ev where name = 'section_view' and props ? 'idx'
  group by 1, 2
),
sec_stop as (
  select path, (props->>'last_section_idx')::int as idx, count(*) as stopped
  from ev where name = 'page_leave' and props ? 'last_section_idx'
  group by 1, 2
),
page_visits as (select path, count(distinct visit) as visits from pv group by 1),

-- ---- videos: the last summary of each video in each visit
vsum as (
  select distinct on (visit, path, props->>'video') *
  from ev where name = 'video_summary'
  order by visit, path, props->>'video', ts desc
),
vplay as (
  select path, props->>'video' as video, count(*) as plays, count(distinct visit) as viewers
  from ev where name = 'video_play' group by 1, 2
),

-- ---- form fields: per visit and field, the latest report
fld as (
  select distinct on (visit, props->>'form', props->>'field')
         visit, path, ts, props->>'form' as form, props->>'field' as field,
         (props->>'ms')::numeric as ms, (props->>'changes')::int as changes,
         (props->>'visits')::int as focuses, (props->>'filled')::boolean as filled
  from ev where name = 'field_time'
  order by visit, props->>'form', props->>'field', ts desc
),
sent as (
  select distinct visit from ev where name in ('form_submit', 'mt_form_submit')
),
last_field as (
  select distinct on (f.visit, f.form) f.visit, f.form, f.field
  from fld f where f.visit not in (select visit from sent)
  order by f.visit, f.form, f.ts desc
),

-- ---- mentorship
mt as (select * from ev where path like '/mentorship%'),
mt_ans as (
  select distinct on (props->>'fs', props->>'question')
         props->>'question' as question, props->>'answer' as answer, (props->>'n')::int as n
  from ev where name = 'mt_answer'
  order by props->>'fs', props->>'question', ts desc
),

-- ---- leads of the period and the visits they came from
lp as (select * from public.leads where created_at >= p_from and created_at < p_to),
lead_visits as (
  select distinct l.form_session, e.visit
  from lp l join public.events e0 on e0.props->>'fs' = l.form_session
  join ev e on e.visit = coalesce(e0.session_id, 'e' || e0.id::text)
  where e0.session_id is not null
)

select jsonb_build_object(

  'visits', (select count(distinct visit) from pv),

  'sections', coalesce((
    select jsonb_agg(jsonb_build_object(
      'path', s.path, 'idx', s.idx, 'section', s.section, 'reached', s.reached,
      'visits', coalesce(p.visits, 0), 'stopped_here', coalesce(st.stopped, 0)
    ) order by p.visits desc nulls last, s.path, s.idx)
    from sec s
    left join page_visits p on p.path = s.path
    left join sec_stop st on st.path = s.path and st.idx = s.idx
    where s.path in (select path from page_visits order by visits desc limit 12)
  ), '[]'::jsonb),

  'video_detail', coalesce((
    select jsonb_agg(r order by (r->>'plays')::int desc) from (
      select jsonb_build_object(
        'video', p.video, 'path', p.path, 'plays', p.plays, 'viewers', p.viewers,
        'duration_s', max((s.props->>'duration_s')::int),
        'avg_watched_s', round(avg((s.props->>'watched_s')::numeric), 0),
        'avg_pct', round(avg((s.props->>'pct')::numeric), 0),
        'avg_furthest_pct', round(avg((s.props->>'furthest_pct')::numeric), 0),
        'finished', count(*) filter (where (s.props->>'pct')::int >= 90),
        'avg_pauses', round(avg((s.props->>'pauses')::numeric), 1),
        'rewatched', count(*) filter (where (s.props->>'plays')::int > 1),
        'stopped_0_25',   count(*) filter (where (s.props->>'stop_pct')::int < 25 and (s.props->>'pct')::int < 90),
        'stopped_25_50',  count(*) filter (where (s.props->>'stop_pct')::int between 25 and 49 and (s.props->>'pct')::int < 90),
        'stopped_50_75',  count(*) filter (where (s.props->>'stop_pct')::int between 50 and 74 and (s.props->>'pct')::int < 90),
        'stopped_75_100', count(*) filter (where (s.props->>'stop_pct')::int >= 75 and (s.props->>'pct')::int < 90)
      ) as r
      from vplay p
      left join vsum s on s.path = p.path and s.props->>'video' = p.video
      group by p.video, p.path, p.plays, p.viewers
    ) x), '[]'::jsonb),

  'fields', coalesce((
    select jsonb_agg(r order by r->>'form', (r->>'order')::numeric) from (
      select jsonb_build_object(
        'form', f.form, 'field', f.field,
        'order', min(extract(epoch from f.ts) - extract(epoch from (select min(ts) from fld f2 where f2.visit = f.visit and f2.form = f.form))),
        'visits', count(*),
        'filled', count(*) filter (where f.filled),
        'avg_s', round(avg(f.ms) / 1000, 1),
        'avg_changes', round(avg(f.changes), 1),
        'refocused', count(*) filter (where f.focuses > 1),
        'last_before_leaving', (select count(*) from last_field l where l.form = f.form and l.field = f.field)
      ) as r
      from fld f
      group by f.form, f.field
    ) x), '[]'::jsonb),

  'mentorship', jsonb_build_object(
    'funnel', jsonb_build_array(
      jsonb_build_object('label', 'Mentorship page', 'n', (select count(distinct visit) from pv where path = '/mentorship')),
      jsonb_build_object('label', 'Application page', 'n', (select count(distinct visit) from pv where path = '/mentorship/apply')),
      jsonb_build_object('label', 'Started the application', 'n', (select count(distinct props->>'fs') from ev where name = 'mt_form_start')),
      jsonb_build_object('label', 'Sent the application', 'n', (select count(distinct props->>'fs') from ev where name = 'mt_form_submit')),
      jsonb_build_object('label', 'Saw the calendar', 'n', (select count(distinct visit) from mt where name = 'calendar_view')),
      jsonb_build_object('label', 'Picked a time', 'n', (select count(distinct visit) from mt where name = 'calendar_time_picked')),
      jsonb_build_object('label', 'Booked a call', 'n', (select count(distinct visit) from mt where name = 'calendar_booked')),
      jsonb_build_object('label', 'Confirmation page', 'n', (select count(distinct visit) from pv where path = '/mentorship/confirmed'))
    ),
    'avg_fill_s', (select round(avg((props->>'total_ms')::numeric) / 1000, 0) from ev where name = 'mt_form_submit'),
    'avg_start_after_s', (select round(avg((props->>'after_ms')::numeric) / 1000, 0) from ev where name = 'mt_form_start'),
    'errors', coalesce((
      select jsonb_agg(jsonb_build_object('field', k, 'n', n) order by n desc)
      from (select props->>'first' as k, count(*) n from ev where name = 'mt_form_error' group by 1) x), '[]'::jsonb),
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object('question', question, 'answer', answer, 'n', c) order by qn, c desc)
      from (select question, answer, min(n) as qn, count(*) as c from mt_ans group by 1, 2) x), '[]'::jsonb)
  ),

  'calendars', coalesce((
    select jsonb_agg(jsonb_build_object('path', path, 'viewed', v, 'picked', p, 'booked', b) order by v desc)
    from (
      select path,
             count(distinct visit) filter (where name = 'calendar_view') v,
             count(distinct visit) filter (where name = 'calendar_time_picked') p,
             count(distinct visit) filter (where name = 'calendar_booked') b
      from ev where name like 'calendar\_%' group by 1
    ) x), '[]'::jsonb),

  'rage_clicks', coalesce((
    select jsonb_agg(jsonb_build_object('label', label, 'path', path, 'n', n) order by n desc)
    from (select props->>'label' label, path, count(*) n from ev where name = 'rage_click' group by 1, 2 order by 3 desc limit 15) x), '[]'::jsonb),

  'screens', coalesce((
    select jsonb_agg(jsonb_build_object('screen', k, 'visits', n) order by n desc)
    from (
      select case when (props->>'vw')::int < 600 then 'Phone (< 600px)'
                  when (props->>'vw')::int < 1024 then 'Tablet / small laptop'
                  when (props->>'vw')::int < 1600 then 'Laptop'
                  else 'Large screen (1600px +)' end as k,
             count(distinct visit) n
      from pv where props ? 'vw' group by 1
    ) x), '[]'::jsonb),

  'languages', coalesce((
    select jsonb_agg(jsonb_build_object('lang', k, 'visits', n) order by n desc)
    from (select lower(split_part(props->>'lang', '-', 1)) k, count(distinct visit) n
          from pv where coalesce(props->>'lang', '') <> '' group by 1 order by 2 desc limit 10) x), '[]'::jsonb),

  'journeys', coalesce((
    select jsonb_agg(r order by r->>'created_at' desc) from (
      select jsonb_build_object(
        'created_at', l.created_at, 'status', l.status, 'type', l.inquiry_type,
        'name', concat_ws(' ', l.first_name, l.last_name), 'company', l.company,
        'pages', coalesce((select jsonb_agg(distinct e.path) from lead_visits lv join ev e on e.visit = lv.visit
                           where lv.form_session = l.form_session and e.name = 'page_view'), '[]'::jsonb),
        'active_s', (select round(sum((e.props->>'active_ms')::numeric) / 1000, 0) from lead_visits lv join ev e on e.visit = lv.visit
                     where lv.form_session = l.form_session and e.name = 'page_leave'),
        'form_s', coalesce(
            (select round(max((e.props->>'total_ms')::numeric) / 1000, 0) from ev e
              where e.props->>'fs' = l.form_session and e.name in ('form_submit', 'mt_form_submit')),
            (select round(sum((e.props->>'ms')::numeric) / 1000, 0) from ev e
              where e.props->>'fs' = l.form_session and e.name = 'form_step_complete')),
        'slowest_step', (select e.props->>'step_name' from ev e
                          where e.props->>'fs' = l.form_session and e.name = 'form_step_complete'
                          order by (e.props->>'ms')::numeric desc limit 1),
        'errors', (select count(*) from ev e where e.props->>'fs' = l.form_session and e.name in ('form_error', 'mt_form_error')),
        'videos', coalesce((select jsonb_object_agg(v.video, v.pct) from (
                     select e.props->>'video' as video, max((e.props->>'pct')::int) as pct
                     from lead_visits lv join ev e on e.visit = lv.visit
                     where lv.form_session = l.form_session and e.name = 'video_summary'
                     group by 1) v), '{}'::jsonb),
        'device', l.device, 'country', l.country,
        'source', coalesce(l.utm_source, l.referrer_host, 'direct')
      ) as r
      from lp l
    ) x), '[]'::jsonb)
);
$$;

create or replace function public.audit_period(p_period text, p_offset int default 0)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  unit interval := case when p_period = 'month' then interval '1 month' else interval '1 week' end;
  local_start timestamp := date_trunc(case when p_period = 'month' then 'month' else 'week' end,
                                      now() at time zone 'Europe/Rome') - unit * p_offset;
  f timestamptz := local_start at time zone 'Europe/Rome';
  t timestamptz := (local_start + unit) at time zone 'Europe/Rome';
  pf timestamptz := (local_start - unit) at time zone 'Europe/Rome';
begin
  return jsonb_build_object(
    'period', p_period,
    'current', public.audit_report(f, t) || public.audit_extra(f, t),
    'previous', public.audit_report(pf, f) || public.audit_extra(pf, f)
  );
end;
$$;

-- speeds up linking leads to their tracked steps
create index if not exists events_fs_idx on public.events ((props->>'fs')) where props ? 'fs';
create index if not exists events_session_idx on public.events (session_id) where session_id is not null;

revoke all on function public.audit_extra(timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.audit_period(text, int) from public, anon, authenticated;
grant execute on function public.audit_extra(timestamptz, timestamptz) to service_role;
grant execute on function public.audit_period(text, int) to service_role;
