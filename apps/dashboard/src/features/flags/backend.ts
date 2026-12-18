// Feature flags behind one interface: the API (JAZ-API-1: `features` in the public client settings, and the admin
// read/write), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
// shortcut: the admin routes are not in openapi.json yet, so the API backend answers NOT_IMPLEMENTED (the page shows
// «قريبًا») and the public read takes `features` untyped; wire both to the generated client when the flag PR merges.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import { readFlags, type FeatureFlags } from './types';

export interface FlagsBackend {
  /** The flags from the public client settings: every panel reads them to hide what is off. */
  flags(lang: string): Promise<ApiResult<FeatureFlags>>;
  get(token: string, lang: string): Promise<ApiResult<FeatureFlags>>;
  /** Only the flags sent change; answers every flag. */
  update(token: string, lang: string, patch: Partial<FeatureFlags>): Promise<ApiResult<FeatureFlags>>;
}

const soon = { ok: false, code: 'NOT_IMPLEMENTED', status: 501 } as const;

function apiBackend(): FlagsBackend {
  const api = apiClient();
  return {
    flags: async (lang) => {
      const r = await call(api.GET('/v1/public/settings/client', { cache: 'no-store', headers: headers(null, lang) }));
      return r.ok ? { ok: true, data: readFlags((r.data as { features?: unknown }).features) } : r;
    },
    get: async () => soon,
    update: async () => soon,
  };
}

export function flagsBackend(): FlagsBackend {
  return mockBackends()?.flags ?? apiBackend();
}

/** The flags for a server layout or page: all off when they cannot be read (API down), so nothing new shows by mistake. */
export async function serverFlags(lang: string): Promise<FeatureFlags> {
  try {
    const r = await flagsBackend().flags(lang);
    return r.ok ? r.data : readFlags(null);
  } catch {
    return readFlags(null);
  }
}
