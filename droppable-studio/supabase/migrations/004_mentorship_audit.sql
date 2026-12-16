-- Mentorship-only audit for /admin/mentorship: every /mentorship* page
-- (landing, apply, book, confirmed). audit_period() adds it under the key
-- "mt", next to the site-wide report.

create or replace function public.audit_mentorship(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
set search_path = public
as $$
with
ev as (
  select *, coalesce(session_id, 'e' || id::text) as visit
  from public.events
  where ts >= p_from and ts < p_to and path like '/mentorship%'
),
pv as (select * from ev where name = 'page_view'),
leave as (select * from ev where name = 'page_leave'),
-- the first mentorship page of each visit, and where that visit came from
entry as (
  select distinct on (visit) visit, path, coalesce(utm_source, referrer_host, 'direct') as source,
         concat_ws(' / ', utm_source, utm_medium, utm_campaign, utm_content) as campaign,
         device, country
  from pv order by visit, ts
),
apps as (
  select * from public.leads
  where inquiry_type = 'Mentorship' and created_at >= p_from and created_at < p_to
),
booked as (
  select distinct props->>'fs' as fs from public.events
  where name = 'calendar_booked' and props ? 'fs' and ts >= p_from and ts < p_to + interval '7 days'
)
select jsonb_build_object(

  'totals', jsonb_build_object(
    'visits', (select count(distinct visit) from pv),
    'landing_visits', (select count(distinct visit) from pv where path = '/mentorship'),
    'applications', (select count(*) from apps),
    'calls_booked', (select count(distinct visit) from ev where name = 'calendar_booked'),
    'avg_active_s', (select round(avg((props->>'active_ms')::numeric) / 1000, 0) from leave where path = '/mentorship'),
    'video_viewers', (select count(distinct visit) from ev where name = 'video_play')
  ),

  'pages', coalesce((
    select jsonb_agg(r order by r->>'path') from (
      select jsonb_build_object(
        'path', p.path,
        'visits', count(distinct p.visit),
        'avg_active_s', (select round(avg((l.props->>'active_ms')::numeric) / 1000, 0) from leave l where l.path = p.path),
        'avg_scroll', (select round(avg((l.props->>'max_scroll')::numeric), 0) from leave l where l.path = p.path),
        'reached_end', (select count(*) from leave l where l.path = p.path and (l.props->>'max_scroll')::int >= 90),
        'leaves', (select count(*) from leave l where l.path = p.path),
        'clicks', (select count(*) from ev c where c.path = p.path and c.name = 'click')
      ) as r
      from pv p group by p.path
    ) x), '[]'::jsonb),

  'by_day', coalesce((
    select jsonb_agg(d order by d->>'day') from (
      select jsonb_build_object(
        'day', to_char(date_trunc('day', ts at time zone 'Europe/Rome'), 'YYYY-MM-DD'),
        'visits', count(distinct visit) filter (where name = 'page_view'),
        'applications', count(distinct props->>'fs') filter (where name = 'mt_form_submit'),
        'booked', count(distinct visit) filter (where name = 'calendar_booked')
      ) as d
      from ev group by date_trunc('day', ts at time zone 'Europe/Rome')
    ) x), '[]'::jsonb),

  'sources', coalesce((
    select jsonb_agg(jsonb_build_object('source', e.source, 'visits', e.n,
             'applications', (select count(*) from apps a where coalesce(a.utm_source, a.referrer_host, 'direct') = e.source))
           order by e.n desc)
    from (select source, count(*) n from entry group by 1 order by 2 desc limit 20) e), '[]'::jsonb),

  'campaigns', coalesce((
    select jsonb_agg(jsonb_build_object('campaign', campaign, 'visits', n) order by n desc)
    from (select campaign, count(*) n from entry where campaign <> '' group by 1 order by 2 desc limit 20) x), '[]'::jsonb),

  'devices', coalesce((
    select jsonb_agg(jsonb_build_object('device', k, 'visits', n) order by n desc)
    from (select coalesce(device, 'unknown') k, count(*) n from entry group by 1) x), '[]'::jsonb),

  'countries', coalesce((
    select jsonb_agg(jsonb_build_object('country', k, 'visits', n) order by n desc)
    from (select coalesce(country, '??') k, count(*) n from entry group by 1 order by 2 desc limit 12) x), '[]'::jsonb),

  'clicks', coalesce((
    select jsonb_agg(jsonb_build_object('label', label, 'path', path, 'n', n) order by n desc)
    from (select props->>'label' label, path, count(*) n from ev where name = 'click' group by 1, 2 order by 3 desc limit 20) x), '[]'::jsonb),

  'applicants', coalesce((
    select jsonb_agg(jsonb_build_object(
      'created_at', a.created_at,
      'name', concat_ws(' ', a.first_name, a.last_name),
      'email', a.email, 'whatsapp', a.phone, 'portfolio', a.social,
      'answers', a.answers - 'Inquiry type' - 'First Name' - 'Last Name' - 'Email' - 'Phone Number' - 'Instagram / social media',
      'booked', exists (select 1 from booked b where b.fs = a.form_session),
      'source', coalesce(a.utm_source, a.referrer_host, 'direct'),
      'device', a.device, 'country', a.country
    ) order by a.created_at desc)
    from apps a), '[]'::jsonb)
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
    'current', public.audit_report(f, t) || public.audit_extra(f, t)
               || jsonb_build_object('mt', public.audit_mentorship(f, t)),
    'previous', public.audit_report(pf, f) || public.audit_extra(pf, f)
               || jsonb_build_object('mt', public.audit_mentorship(pf, f))
  );
end;
$$;

revoke all on function public.audit_mentorship(timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.audit_period(text, int) from public, anon, authenticated;
grant execute on function public.audit_mentorship(timestamptz, timestamptz) to service_role;
grant execute on function public.audit_period(text, int) to service_role;
