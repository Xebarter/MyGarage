'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  ADMIN_QUERY_DEFAULT_STALE_MS,
  adminFetchJson,
  adminQueryKey,
  invalidateAdminQuery,
  isAdminQueryFresh,
  peekAdminQuery,
  setAdminQuery,
} from '@/lib/admin/admin-query-cache';

type UseAdminQueryOptions<T> = {
  enabled?: boolean;
  staleMs?: number;
  /** Map raw JSON to the value you want to keep in cache/state. */
  select?: (raw: unknown) => T;
};

type UseAdminQueryResult<T> = {
  data: T | undefined;
  error: string | null;
  /** True only when there is no cached data yet. */
  loading: boolean;
  /** True while a background or forced refresh is in flight. */
  refreshing: boolean;
  refetch: (opts?: { force?: boolean }) => Promise<void>;
  invalidate: () => void;
};

export function useAdminQuery<T = unknown>(
  url: string | null,
  options?: UseAdminQueryOptions<T>,
): UseAdminQueryResult<T> {
  const enabled = options?.enabled !== false && Boolean(url);
  const staleMs = options?.staleMs ?? ADMIN_QUERY_DEFAULT_STALE_MS;
  const selectRef = useRef(options?.select);
  selectRef.current = options?.select;

  const key = url ? adminQueryKey(url) : '';
  const initial = url ? peekAdminQuery<T>(key) : undefined;

  const [data, setData] = useState<T | undefined>(initial);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled && initial === undefined);
  const [refreshing, setRefreshing] = useState(false);
  const requestId = useRef(0);

  const applyRaw = useCallback((raw: unknown): T => {
    return selectRef.current ? selectRef.current(raw) : (raw as T);
  }, []);

  const load = useCallback(
    async (opts?: { force?: boolean }) => {
      if (!url || !enabled) return;
      const id = ++requestId.current;
      const force = opts?.force === true;
      const cached = peekAdminQuery<unknown>(key);
      const hasCache = cached !== undefined;
      const fresh = isAdminQueryFresh(key, staleMs);

      if (!force && hasCache && fresh) {
        const next = applyRaw(cached);
        setData(next);
        setLoading(false);
        setRefreshing(false);
        setError(null);
        return;
      }

      if (hasCache && !force) {
        setData(applyRaw(cached));
        setLoading(false);
        setRefreshing(true);
      } else if (!hasCache) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      try {
        const raw = await adminFetchJson<unknown>(url, { force: force || !fresh });
        if (id !== requestId.current) return;
        const next = applyRaw(raw);
        // Keep selected shape in cache when select() is used.
        if (selectRef.current) setAdminQuery(key, next);
        setData(next);
        setError(null);
      } catch (err) {
        if (id !== requestId.current) return;
        if (!hasCache) setData(undefined);
        setError(err instanceof Error ? err.message : 'Failed to load');
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [url, enabled, key, staleMs, applyRaw],
  );

  useEffect(() => {
    if (!enabled || !url) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    void load();
  }, [enabled, url, load]);

  const invalidate = useCallback(() => {
    if (!key) return;
    invalidateAdminQuery(key);
  }, [key]);

  return {
    data,
    error,
    loading,
    refreshing,
    refetch: load,
    invalidate,
  };
}
