-- Droppable Studio — first-party tracking, leads and audits.
--
-- Everything lives in `public` with RLS ON and NO policies: only the server
-- (service-role / secret key, never shipped to the browser) can read or write.
-- Retention is enforced by purge_tracking(), called by the weekly cron.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- events
-- One row per tracked action. visitor_id / session_id are NULL unless the
-- visitor accepted analytics cookies; without consent rows are anonymous.
create table if not exists public.events (
  id           bigint generated always as identity primary key,
  ts           timestamptz not null default now(),
  name         text not null,
  path         text,
  visitor_id   text,
  session_id   text,
  consented    boolean not null default false,
  props        jsonb not null default '{}'::jsonb,
  referrer_host text,
  utm_source   text,
  utm_medium   text,
  utm_campaign text,
  utm_content  text,
  utm_term     text,
  country      text,
  city         text,
  device       text,
  browser      text,
  os           text
);
create index if not exists events_ts_idx on public.events (ts desc);
create index if not exists events_name_ts_idx on public.events (name, ts desc);
create index if not exists events_visitor_idx on public.events (visitor_id) where visitor_id is not null;
create index if not exists events_path_ts_idx on public.events (path, ts desc);

-- ---------------------------------------------------------------- leads
-- One row per inquiry-form fill (form_session = random id per fill).
-- 'partial'  = got past the contact step but never sent
-- 'submitted'= brief sent, no call
-- 'booked'   = brief sent + strategy call booked
create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  form_session  text unique not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  submitted_at  timestamptz,
  status        text not null default 'partial' check (status in ('partial','submitted','booked')),
  inquiry_type  text,
  first_name    text,
  last_name     text,
  email         text,
  phone         text,
  company       text,
  website       text,
  social        text,
  industry      text,
  urgency       text,
  start_when    text,
  answers       jsonb not null default '{}'::jsonb,
  last_step     int,
  last_step_name text,
  steps_total   int,
  call_at       timestamptz,
  visitor_id    text,
  landing_path  text,
  referrer_host text,
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  utm_content   text,
  country       text,
  device        text
);
create index if not exists leads_created_idx on public.leads (created_at desc);
create index if not exists leads_email_idx on public.leads (lower(email));

-- ---------------------------------------------------------------- identities
-- Links a consenting visitor's cookie id to a person (form submit, or the
-- pre-call page opened from the booking confirmation).
create table if not exists public.identities (
  visitor_id  text primary key,
  email       text not null,
  name        text,
  source      text,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);
create index if not exists identities_email_idx on public.identities (lower(email));

-- ---------------------------------------------------------------- consents
-- Proof of consent (GDPR art. 7(1)): what was chosen, when, under which
-- policy version. No IP is stored.
create table if not exists public.consents (
  id             bigint generated always as identity primary key,
  ts             timestamptz not null default now(),
  visitor_id     text,
  analytics      boolean not null,
  replay         boolean not null,
  policy_version text not null,
  path           text,
  country        text
);
create index if not exists consents_ts_idx on public.consents (ts desc);

alter table public.events     enable row level security;
alter table public.leads      enable row level security;
alter table public.identities enable row level security;
alter table public.consents   enable row level security;

-- ---------------------------------------------------------------- partial lead upsert
-- Never downgrades a lead that was already sent.
create or replace function public.upsert_partial_lead(p jsonb)
returns void
language sql
set search_path = public
as $$
  insert into public.leads as l (
    form_session, status, inquiry_type, first_name, last_name, email, phone,
    company, website, social, industry, urgency, start_when, answers,
    last_step, last_step_name, steps_total, visitor_id, landing_path,
    referrer_host, utm_source, utm_medium, utm_campaign, utm_content, country, device
  ) values (
    p->>'form_session', 'partial', p->>'inquiry_type', p->>'first_name', p->>'last_name',
    p->>'email', p->>'phone', p->>'company', p->>'website', p->>'social', p->>'industry',
    p->>'urgency', p->>'start_when', coalesce(p->'answers', '{}'::jsonb),
    (p->>'last_step')::int, p->>'last_step_name', (p->>'steps_total')::int,
    p->>'visitor_id', p->>'landing_path', p->>'referrer_host', p->>'utm_source',
    p->>'utm_medium', p->>'utm_campaign', p->>'utm_content', p->>'country', p->>'device'
  )
  on conflict (form_session) do update set
    updated_at     = now(),
    inquiry_type   = excluded.inquiry_type,
    first_name     = excluded.first_name,
    last_name      = excluded.last_name,
    email          = excluded.email,
    phone          = excluded.phone,
    company        = excluded.company,
    website        = excluded.website,
    social         = excluded.social,
    industry       = excluded.industry,
    urgency        = excluded.urgency,
    start_when     = excluded.start_when,
    answers        = excluded.answers,
    last_step      = greatest(l.last_step, excluded.last_step),
    last_step_name = case when excluded.last_step >= coalesce(l.last_step, 0)
                          then excluded.last_step_name else l.last_step_name end,
    steps_total    = excluded.steps_total,
    visitor_id     = coalesce(l.visitor_id, excluded.visitor_id)
  where l.status = 'partial';
$$;

-- ---------------------------------------------------------------- retention
-- events + identities: 14 months · partial leads: 6 months ·
-- sent leads: 24 months · consent records: 5 years (proof of consent).
create or replace function public.purge_tracking()
returns jsonb
language plpgsql
set search_path = public
as $$
declare e int; p int; s int; i int; c int;
begin
  delete from public.events where ts < now() - interval '14 months';
  get diagnostics e = row_count;
  delete from public.leads where status = 'partial' and updated_at < now() - interval '6 months';
  get diagnostics p = row_count;
  delete from public.leads where status <> 'partial' and created_at < now() - interval '24 months';
  get diagnostics s = row_count;
  delete from public.identities where last_seen < now() - interval '14 months';
  get diagnostics i = row_count;
  delete from public.consents where ts < now() - interval '5 years';
  get diagnostics c = row_count;
  return jsonb_build_object('events', e, 'partial_leads', p, 'leads', s, 'identities', i, 'consents', c);
end;
$$;

-- ---------------------------------------------------------------- audit
-- Everything the /admin dashboard and the weekly/monthly email show, for one
-- time window, as a single JSON document.
create or replace function public.audit_report(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
set search_path = public
as $$
with
ev as (select * from public.events where ts >= p_from and ts < p_to),
pv as (select * from ev where name = 'page_view'),
form as (
  -- one row per form fill: how far it got, whether it was sent
  select props->>'fs' as fs,
         max((props->>'step')::int) filter (where name = 'form_step_view') as max_step,
         bool_or(name = 'form_submit') as submitted,
         bool_or(name = 'call_booked') as booked
  from ev
  where (name like 'form\_%' or name = 'call_booked') and props ? 'fs'
  group by 1
),
steps as (
  select (props->>'step')::int as step,
         max(props->>'step_name') as step_name,
         count(*) filter (where name = 'form_step_view') as views,
         count(*) filter (where name = 'form_step_complete') as completes,
         round(avg((props->>'ms')::numeric) filter (where name = 'form_step_complete') / 1000, 1) as avg_s,
         count(*) filter (where name = 'form_error') as errors
  from ev
  where name in ('form_step_view','form_step_complete','form_error') and props ? 'step'
  group by 1
),
stops as (
  select max_step as step, count(*) as stopped
  from form where not submitted and not booked and max_step is not null
  group by 1
),
lp as (select * from public.leads where created_at >= p_from and created_at < p_to),
pre as (select * from ev where path = '/thank-you-confirmation')
select jsonb_build_object(
  'from', p_from,
  'to', p_to,

  'totals', jsonb_build_object(
    'pageviews', (select count(*) from pv),
    'visitors', (select count(distinct visitor_id) from pv),
    'sessions', (select count(distinct session_id) from pv),
    'anonymous_pageviews', (select count(*) from pv where not consented),
    'avg_active_s', (select round(avg((props->>'active_ms')::numeric) / 1000, 0) from ev where name = 'page_leave'),
    'leads_submitted', (select count(*) from lp where status in ('submitted','booked')),
    'leads_booked', (select count(*) from lp where status = 'booked'),
    'leads_partial', (select count(*) from lp where status = 'partial'),
    'form_starts', (select count(*) from ev where name = 'form_start'),
    'precall_visits', (select count(*) from pre where name = 'page_view')
  ),

  'by_day', coalesce((
    select jsonb_agg(d order by d->>'day') from (
      select jsonb_build_object(
        'day', to_char(date_trunc('day', ts at time zone 'Europe/Rome'), 'YYYY-MM-DD'),
        'pageviews', count(*) filter (where name = 'page_view'),
        'form_starts', count(*) filter (where name = 'form_start'),
        'submits', count(*) filter (where name = 'form_submit')
      ) as d
      from ev group by date_trunc('day', ts at time zone 'Europe/Rome')
    ) x), '[]'::jsonb),

  'funnel', jsonb_build_array(
    jsonb_build_object('label', 'Home page views', 'n', (select count(*) from pv where path = '/')),
    jsonb_build_object('label', 'Inquiry page views', 'n', (select count(*) from pv where path = '/inquiry')),
    jsonb_build_object('label', 'Started the form', 'n', (select count(*) from ev where name = 'form_start')),
    jsonb_build_object('label', 'Reached contact details', 'n', (select count(distinct props->>'fs') from ev where name = 'form_step_view' and props->>'step_name' = 'Contact details')),
    jsonb_build_object('label', 'Sent the brief', 'n', (select count(*) from form where submitted)),
    jsonb_build_object('label', 'Booked a call', 'n', (select count(*) from form where booked))
  ),

  'form_steps', coalesce((
    select jsonb_agg(jsonb_build_object(
      'step', s.step, 'name', s.step_name, 'views', s.views, 'completes', s.completes,
      'avg_s', s.avg_s, 'errors', s.errors, 'stopped_here', coalesce(st.stopped, 0)
    ) order by s.step)
    from steps s left join stops st on st.step = s.step), '[]'::jsonb),

  'form_answers', coalesce((
    select jsonb_agg(jsonb_build_object('question', q, 'answer', a, 'n', n) order by q, n desc)
    from (
      select props->>'step_name' as q, props->>'answer' as a, count(*) as n
      from ev where name = 'form_step_complete' and props ? 'answer'
      group by 1, 2
    ) x), '[]'::jsonb),

  'top_pages', coalesce((
    select jsonb_agg(jsonb_build_object('path', path, 'views', n, 'visitors', v) order by n desc)
    from (select path, count(*) n, count(distinct visitor_id) v from pv group by path order by 2 desc limit 15) x), '[]'::jsonb),

  'sources', coalesce((
    select jsonb_agg(jsonb_build_object('source', src, 'views', n, 'visitors', v) order by n desc)
    from (
      select coalesce(utm_source, referrer_host, 'direct') as src, count(*) n, count(distinct visitor_id) v
      from pv group by 1 order by 2 desc limit 15
    ) x), '[]'::jsonb),

  'campaigns', coalesce((
    select jsonb_agg(jsonb_build_object('campaign', c, 'views', n) order by n desc)
    from (
      select concat_ws(' / ', utm_source, utm_medium, utm_campaign, utm_content) as c, count(*) n
      from pv where utm_source is not null group by 1 order by 2 desc limit 15
    ) x), '[]'::jsonb),

  'countries', coalesce((
    select jsonb_agg(jsonb_build_object('country', country, 'views', n) order by n desc)
    from (select coalesce(country, '??') country, count(*) n from pv group by 1 order by 2 desc limit 12) x), '[]'::jsonb),

  'devices', coalesce((
    select jsonb_agg(jsonb_build_object('device', device, 'views', n) order by n desc)
    from (select coalesce(device, 'unknown') device, count(*) n from pv group by 1 order by 2 desc) x), '[]'::jsonb),

  'clicks', coalesce((
    select jsonb_agg(jsonb_build_object('label', label, 'path', path, 'n', n) order by n desc)
    from (
      select props->>'label' as label, path, count(*) n
      from ev where name = 'click' group by 1, 2 order by 3 desc limit 20
    ) x), '[]'::jsonb),

  'videos', coalesce((
    select jsonb_agg(jsonb_build_object(
      'video', video, 'path', path, 'plays', plays, 'reached_50', r50, 'finished', r100) order by plays desc)
    from (
      select props->>'video' as video, path,
             count(*) filter (where name = 'video_play') plays,
             count(*) filter (where name = 'video_progress' and (props->>'pct')::int = 50) r50,
             count(*) filter (where name = 'video_progress' and (props->>'pct')::int = 100) r100
      from ev where name in ('video_play','video_progress') group by 1, 2
    ) x where plays > 0), '[]'::jsonb),

  'scroll', coalesce((
    select jsonb_agg(jsonb_build_object('path', path, 'views', views, 'r50', r50, 'r100', r100) order by views desc)
    from (
      select p.path, count(*) views,
             count(*) filter (where (p.props->>'max_scroll')::int >= 50) r50,
             count(*) filter (where (p.props->>'max_scroll')::int >= 100) r100
      from ev p where p.name = 'page_leave' group by 1 order by 2 desc limit 10
    ) x), '[]'::jsonb),

  'leads', coalesce((
    select jsonb_agg(jsonb_build_object(
      'created_at', created_at, 'status', status, 'type', inquiry_type,
      'name', concat_ws(' ', first_name, last_name), 'email', email, 'phone', phone,
      'company', company, 'website', website, 'social', social, 'industry', industry,
      'urgency', urgency, 'start', start_when, 'call_at', call_at,
      'last_step', last_step_name, 'source', coalesce(utm_source, referrer_host, 'direct'),
      'country', country
    ) order by created_at desc)
    from lp), '[]'::jsonb),

  'lead_breakdown', jsonb_build_object(
    'industry', coalesce((select jsonb_object_agg(k, n) from (select coalesce(industry,'—') k, count(*) n from lp where status <> 'partial' group by 1) x), '{}'::jsonb),
    'urgency',  coalesce((select jsonb_object_agg(k, n) from (select coalesce(urgency,'—') k, count(*) n from lp where status <> 'partial' group by 1) x), '{}'::jsonb),
    'start',    coalesce((select jsonb_object_agg(k, n) from (select coalesce(start_when,'—') k, count(*) n from lp where status <> 'partial' group by 1) x), '{}'::jsonb),
    'source',   coalesce((select jsonb_object_agg(k, n) from (select coalesce(utm_source, referrer_host, 'direct') k, count(*) n from lp where status <> 'partial' group by 1) x), '{}'::jsonb)
  ),

  'precall', coalesce((
    select jsonb_agg(r order by r->>'last_visit' desc) from (
      select jsonb_build_object(
        'email', i.email,
        'name', i.name,
        'visits', count(*) filter (where e.name = 'page_view'),
        'last_visit', max(e.ts),
        'main_video_pct', coalesce(max((e.props->>'pct')::int) filter (
            where e.name = 'video_progress' and e.props->>'video' = 'Watch before your call'), 0),
        'videos', coalesce((
            select jsonb_object_agg(v.video, v.pct) from (
              select e2.props->>'video' as video, max((e2.props->>'pct')::int) as pct
              from pre e2 join public.identities i2 on i2.visitor_id = e2.visitor_id
              where e2.name = 'video_progress' and i2.email = i.email
              group by 1
            ) v), '{}'::jsonb),
        'added_to_calendar', bool_or(e.name = 'click' and e.props->>'label' like 'Add to calendar%'),
        'max_scroll', max((e.props->>'max_scroll')::int) filter (where e.name = 'page_leave')
      ) as r
      from pre e join public.identities i on i.visitor_id = e.visitor_id
      group by i.email, i.name
    ) x), '[]'::jsonb),

  'precall_anonymous', jsonb_build_object(
    'visits', (select count(*) from pre where name = 'page_view' and visitor_id is null),
    'main_video_plays', (select count(*) from pre where name = 'video_play' and props->>'video' = 'Watch before your call'),
    'main_video_finished', (select count(*) from pre where name = 'video_progress' and props->>'video' = 'Watch before your call' and (props->>'pct')::int = 100),
    'calendar_clicks', (select count(*) from pre where name = 'click' and props->>'label' like 'Add to calendar%')
  ),

  'consent', jsonb_build_object(
    'all',       (select count(*) from public.consents where ts >= p_from and ts < p_to and analytics and replay),
    'analytics_only', (select count(*) from public.consents where ts >= p_from and ts < p_to and analytics and not replay),
    'rejected',  (select count(*) from public.consents where ts >= p_from and ts < p_to and not analytics and not replay)
  ),

  'errors', coalesce((
    select jsonb_agg(jsonb_build_object('msg', msg, 'path', path, 'n', n) order by n desc)
    from (select props->>'msg' msg, path, count(*) n from ev where name = 'js_error' group by 1, 2 order by 3 desc limit 10) x), '[]'::jsonb)
);
$$;

-- A calendar week (Mon–Sun) or month in Europe/Rome; offset 0 = current,
-- 1 = previous complete one. Returns the period plus the one before it.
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
    'current', public.audit_report(f, t),
    'previous', public.audit_report(pf, f)
  );
end;
$$;

revoke all on function public.audit_report(timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.audit_period(text, int) from public, anon, authenticated;
revoke all on function public.upsert_partial_lead(jsonb) from public, anon, authenticated;
revoke all on function public.purge_tracking() from public, anon, authenticated;
