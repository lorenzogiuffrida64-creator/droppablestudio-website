-- New Supabase projects no longer grant table access to the API roles by
-- default. The website talks to the database only with the server-side
-- secret key (role service_role), so that role — and only that role — gets
-- access. anon / authenticated (the public keys) stay locked out, and RLS
-- stays on with no policies.
grant usage on schema public to service_role;

grant select, insert, update, delete
  on public.events, public.leads, public.identities, public.consents
  to service_role;

grant usage, select on all sequences in schema public to service_role;

grant execute on function
  public.audit_report(timestamptz, timestamptz),
  public.audit_period(text, int),
  public.upsert_partial_lead(jsonb),
  public.purge_tracking()
  to service_role;
