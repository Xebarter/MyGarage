-- Broadcast row changes on service_request_assignments so provider dashboards receive offers
-- without tight polling (see lib/supabase/service-dispatch-realtime.ts).

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'service_request_assignments'
  ) then
    alter publication supabase_realtime add table public.service_request_assignments;
  end if;
end $$;
