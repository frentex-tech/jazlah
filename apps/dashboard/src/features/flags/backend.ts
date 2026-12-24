// Feature flags behind one interface: the API (JAZ-API-1: `features` in the public client settings, and the admin
// read/write), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers, type Schemas } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import { notFound } from 'next/navigation';
import { FEATURES, readFlags, type FeatureFlags, type FeatureName } from './types';

export interface FlagsBackend {
  /** The flags from the public client settings: every panel reads them to hide what is off. */
  flags(lang: string): Promise<ApiResult<FeatureFlags>>;
  /** The flags the API knows (a flag the dashboard lists before the API has it is left out, so its switch hides). */
  get(token: string, lang: string): Promise<ApiResult<Partial<FeatureFlags>>>;
  /** Only the flags sent change; answers every flag. */
  update(token: string, lang: string, patch: Partial<FeatureFlags>): Promise<ApiResult<Partial<FeatureFlags>>>;
}

/** The known flags present in an answer. */
const known = (raw: object): Partial<FeatureFlags> => Object.fromEntries(FEATURES.filter((f) => typeof (raw as Record<string, unknown>)[f] === 'boolean').map((f) => [f, (raw as Record<string, boolean>)[f]]));

function apiBackend(): FlagsBackend {
  const api = apiClient();
  return {
    flags: async (lang) => {
      const r = await call(api.GET('/v1/public/settings/client', { cache: 'no-store', headers: headers(null, lang) }));
      return r.ok ? { ok: true, data: readFlags(r.data.features) } : r;
    },
    get: async (token, lang) => {
      const r = await call(api.GET('/v1/admin/settings/features', { headers: headers(token, lang) }));
      return r.ok ? { ok: true, data: known(r.data) } : r;
    },
    update: async (token, lang, patch) => {
      const r = await call(api.PATCH('/v1/admin/settings/features', { body: patch as Schemas['UpdateFeatureFlagsDto'], headers: headers(token, lang) }));
      return r.ok ? { ok: true, data: known(r.data) } : r;
    },
  };
}

export function flagsBackend(): FlagsBackend {
  return mockBackends()?.flags ?? apiBackend();
}

/** The flags as the API answers them, or null when they cannot be read (API down). */
async function readServerFlags(lang: string): Promise<FeatureFlags | null> {
  try {
    const r = await flagsBackend().flags(lang);
    return r.ok ? r.data : null;
  } catch {
    return null;
  }
}

/** The flags for a server layout or page: all off when they cannot be read (API down), so nothing new shows by mistake. */
export async function serverFlags(lang: string): Promise<FeatureFlags> {
  return (await readServerFlags(lang)) ?? readFlags(null);
}

/**
 * For a flagged page: «not found» while its flag is off, so a typed or old link shows nothing of it. Flags that cannot
 * be read are an error, not a removed page (QA U-1): the panel's error state, with retry, shows instead.
 */
export async function requireFeature(name: FeatureName, lang: string) {
  const flags = await readServerFlags(lang);
  if (!flags) throw new Error('FEATURE_FLAGS_UNAVAILABLE');
  if (!flags[name]) notFound();
}
