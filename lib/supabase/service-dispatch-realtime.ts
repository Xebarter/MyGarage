import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

/**
 * Subscribe to INSERT/UPDATE/DELETE on service_request_assignments for one provider
 * (new offers, accepts, declines). Calls `onChange` with no payload; callers refetch dispatch state.
 * Requires table in `supabase_realtime` publication (migration 059).
 * Returns an unsubscribe function.
 */
export function subscribeToVendorAssignments(
  supabase: SupabaseClient,
  vendorId: string,
  onChange: () => void,
): () => void {
  const safeId = vendorId.trim();
  if (!safeId) {
    return () => {};
  }

  const channel: RealtimeChannel = supabase
    .channel(`public:service_request_assignments:provider:${safeId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'service_request_assignments',
        filter: `provider_id=eq.${safeId}`,
      },
      () => onChange(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
