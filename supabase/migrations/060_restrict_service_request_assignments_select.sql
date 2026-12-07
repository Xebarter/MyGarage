-- Restrict reads on service_request_assignments: providers may only read their own assignments.
-- Previously anyone with the anon key could read every assignment row (migration 007).
-- All server code uses the service role (bypasses RLS). The only browser reader is the
-- provider dashboard realtime subscription (lib/supabase/service-dispatch-realtime.ts),
-- which filters by provider_id = auth user id.

drop policy if exists "service_request_assignments_select_public" on public.service_request_assignments;
drop policy if exists "service_request_assignments_select_own_provider" on public.service_request_assignments;

create policy "service_request_assignments_select_own_provider"
  on public.service_request_assignments
  for select
  to authenticated
  using (provider_id = (select auth.uid())::text);
