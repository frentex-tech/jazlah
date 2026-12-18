// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Every flag starts
// off, as in the API; an admin access token ending in «-limited» is answered PERMISSION_DENIED, as in the other mocks.
import type { ApiResult } from '@/lib/auth/panel-session';
import type { FlagsBackend } from './backend';
import { ALL_OFF, FEATURES, type FeatureFlags } from './types';

const g = globalThis as { __flags?: FeatureFlags };
const state = (g.__flags ??= { ...ALL_OFF });
const ok = (): ApiResult<FeatureFlags> => ({ ok: true, data: { ...state } });
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;

export const mockFlags: FlagsBackend = {
  async flags() {
    return ok();
  },
  async get(token) {
    return token.endsWith('-limited') ? denied : ok();
  },
  async update(token, _lang, patch) {
    if (token.endsWith('-limited')) return denied;
    for (const f of FEATURES) if (typeof patch[f] === 'boolean') state[f] = patch[f];
    return ok();
  },
};
