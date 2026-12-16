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
  add column if not exists internal  boolean not null default false; -- sent from a team device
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

-- ---------------------------------------------------------------- access
grant select, insert, update, delete on public.lead_links to service_role;
revoke all on function public.mt_lead_links(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.mt_lead_links(timestamptz, timestamptz) to service_role;
