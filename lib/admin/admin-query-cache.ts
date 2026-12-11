/**
 * In-memory stale-while-revalidate cache for admin dashboard GETs.
 * Survives client route remounts so switching tabs feels instant.
 */

type CacheEntry = {
  data: unknown;
  fetchedAt: number;
  inflight?: Promise<unknown>;
};

const store = new Map<string, CacheEntry>();

export const ADMIN_QUERY_DEFAULT_STALE_MS = 45_000;

export function adminQueryKey(url: string): string {
  return url;
}

export function peekAdminQuery<T>(key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  return entry.data as T;
}

export function setAdminQuery<T>(key: string, data: T): void {
  const prev = store.get(key);
  store.set(key, {
    data,
    fetchedAt: Date.now(),
    inflight: prev?.inflight,
  });
}

export function isAdminQueryFresh(key: string, staleMs = ADMIN_QUERY_DEFAULT_STALE_MS): boolean {
  const entry = store.get(key);
  if (!entry) return false;
  return Date.now() - entry.fetchedAt < staleMs;
}

/** Drop one key, or every key that starts with prefix (pass trailing path). */
export function invalidateAdminQuery(keyOrPrefix: string): void {
  if (store.has(keyOrPrefix)) {
    store.delete(keyOrPrefix);
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(keyOrPrefix)) store.delete(key);
  }
}

type AdminFetchOptions = RequestInit & {
  staleMs?: number;
  /** Bypass cache and replace it. */
  force?: boolean;
};

export async function adminFetchJson<T>(url: string, init?: AdminFetchOptions): Promise<T> {
  const key = adminQueryKey(url);
  const staleMs = init?.staleMs ?? ADMIN_QUERY_DEFAULT_STALE_MS;
  const force = init?.force === true;
  const method = (init?.method ?? 'GET').toUpperCase();

  if (method !== 'GET') {
    const { staleMs: _s, force: _f, ...rest } = init ?? {};
    const res = await fetch(url, { ...rest, method });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(
        typeof (body as { error?: string }).error === 'string'
          ? (body as { error: string }).error
          : `Request failed (${res.status})`,
      );
    }
    return (await res.json()) as T;
  }

  const existing = store.get(key);
  if (!force && existing && Date.now() - existing.fetchedAt < staleMs) {
    return existing.data as T;
  }

  if (!force && existing?.inflight) {
    return existing.inflight as Promise<T>;
  }

  const { staleMs: _stale, force: _force, cache: _cache, ...rest } = init ?? {};
  const inflight = (async () => {
    const res = await fetch(url, { ...rest, method: 'GET', cache: 'no-store' });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        typeof (body as { error?: string }).error === 'string'
          ? (body as { error: string }).error
          : `Request failed (${res.status})`,
      );
    }
    setAdminQuery(key, body);
    return body as T;
  })();

  store.set(key, {
    data: existing?.data,
    fetchedAt: existing?.fetchedAt ?? 0,
    inflight,
  });

  try {
    return await inflight;
  } finally {
    const cur = store.get(key);
    if (cur?.inflight === inflight) {
      store.set(key, { data: cur.data, fetchedAt: cur.fetchedAt });
    }
  }
}

/**
 * Return cached data immediately (even if stale) and refresh in the background.
 * Cold cache awaits the network.
 */
export async function adminFetchJsonSWR<T>(
  url: string,
  init?: AdminFetchOptions,
): Promise<{ data: T; fromCache: boolean }> {
  const key = adminQueryKey(url);
  const cached = peekAdminQuery<T>(key);
  if (cached !== undefined && !init?.force) {
    if (!isAdminQueryFresh(key, init?.staleMs)) {
      void adminFetchJson<T>(url, { ...init, force: true }).catch(() => undefined);
    }
    return { data: cached, fromCache: true };
  }
  const data = await adminFetchJson<T>(url, init);
  return { data, fromCache: false };
}
