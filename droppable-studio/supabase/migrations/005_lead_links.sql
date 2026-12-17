-- Stage 1 of the mentorship funnel dashboard: lead-level attribution.
--
-- A setter makes one short link per lead in /go (droppablestudio.com/m/<code>).
-- The code travels in the URL through /mentorship → /apply → /book →
-- /confirmed (never stored on the lead's device), so every event of every
-- visit, return visits included, is tied to that lead and setter.
-- Additive only: the live site keeps working before and after this runs.

-- ---------------------------------------------------------------- lead links
create table if not exists public.lead_links (
  code         text primary key,                 -- 6–10 chars, in the link
  created_at   timestamptz not null default now(),
  setter       text not null,                    -- "Matteo Favoccia"
  source       text not null default 'whatsapp', -- whatsapp | instagram | other
  lead_name    text,
  contact      text,                             -- WhatsApp number (digits, with country code) or @handle
  sent_count   int not null default 1,           -- times the setter sent / re-sent it
  last_sent_at timestamptz not null default now(),
  -- filled in by the closer (stage 2)
  call_at      timestamptz,
  showed       boolean,
  outcome      text check (outcome in ('closed', 'lost')),
  revenue      numeric,
  currency     text,
  notes        text
);
-- one link per contact: the same number typed again gives the same code
create unique index if not exists lead_links_contact_idx
  on public.lead_links (contact) where contact is not null;
create index if not exists lead_links_created_idx on public.lead_links (created_at desc);
create index if not exists lead_links_setter_idx on public.lead_links (setter);

alter table public.lead_links enable row level security;

-- ---------------------------------------------------------------- events
alter table public.events
  add column if not exists lead_code  text,     -- from the link, null for anonymous visits
  add column if not exists internal   boolean not null default false, -- team device / office IP
  add column if not exists tz         text,     -- the visitor's time zone, e.g. America/New_York
  add column if not exists local_hour smallint; -- 0–23 in that time zone
create index if not exists events_lead_idx on public.events (lead_code, ts) where lead_code is not null;

-- ---------------------------------------------------------------- applications
alter table public.leads
  add column if not exists lead_code text,
  add column if not exists internal  boolean not null default false, -- sent from a team device
  add column if not exists utm_term  text;                            -- ads: keyword / ad set detail
create index if not exists leads_lead_code_idx on public.leads (lead_code) where lead_code is not null;

-- ---------------------------------------------------------------- per-lead report
-- Every link created in the period with what its lead did, team visits left
-- out. A "visit" is a run of page views with no gap over 30 minutes, so a
-- refresh or a hop between the funnel pages is never counted as a new visit.
create or replace function public.mt_lead_links(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
set search_path = public
as $$
with
links as (
  select * from public.lead_links where created_at >= p_from and created_at < p_to
),
ev as (
  select e.lead_code, e.ts, e.name, e.path, e.props, e.country, e.device
  from public.events e
  join links l on l.code = e.lead_code
  where not e.internal
),
pv as (
  select lead_code, ts,
         case when lag(ts) over (partition by lead_code order by ts) is null
                or ts - lag(ts) over (partition by lead_code order by ts) > interval '30 minutes'
              then 1 else 0 end as new_visit
  from ev where name = 'page_view'
),
per as (
  select lead_code, sum(new_visit) as visits, min(ts) as first_open, max(ts) as last_seen
  from pv group by lead_code
),
last_geo as (
  select distinct on (lead_code) lead_code, country, device
  from ev where name = 'page_view' order by lead_code, ts desc
)
select coalesce(jsonb_agg(jsonb_build_object(
  'code', l.code,
  'created_at', l.created_at,
  'setter', l.setter,
  'source', l.source,
  'lead_name', l.lead_name,
  'contact', l.contact,
  'sent_count', l.sent_count,
  'last_sent_at', l.last_sent_at,
  'first_open', p.first_open,
  'last_seen', p.last_seen,
  'visits', coalesce(p.visits, 0),
  'country', g.country,
  'device', g.device,
  'played', exists (select 1 from ev where ev.lead_code = l.code and ev.name = 'video_play' and ev.path = '/mentorship'),
  'applied', exists (select 1 from public.leads a where a.lead_code = l.code and a.status <> 'partial' and not a.internal),
  'booked', exists (select 1 from ev where ev.lead_code = l.code and ev.name = 'calendar_booked')
) order by l.created_at desc), '[]'::jsonb)
from links l
left join per p on p.lead_code = l.code
left join last_geo g on g.lead_code = l.code;
$$;

-- ---------------------------------------------------------------- applicants with their UTMs
-- Same as 004, plus every UTM (source, medium, campaign, content, term) and
-- the setter link code on each application; team test applications left out.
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
  where inquiry_type = 'Mentorship' and created_at >= p_from and created_at < p_to and not internal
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
      'utm', jsonb_strip_nulls(jsonb_build_object(
        'source', a.utm_source, 'medium', a.utm_medium, 'campaign', a.utm_campaign,
        'content', a.utm_content, 'term', a.utm_term)),
      'lead_code', a.lead_code,
      'device', a.device, 'country', a.country
    ) order by a.created_at desc)
    from apps a), '[]'::jsonb)
);
$$;

-- ---------------------------------------------------------------- access
grant select, insert, update, delete on public.lead_links to service_role;
revoke all on function public.mt_lead_links(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.mt_lead_links(timestamptz, timestamptz) to service_role;
