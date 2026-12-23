// The kitchen panel's board (KIT-DSH-1, contract §5.8) behind one interface: the API through the generated client
// (`/v1/kitchen/*`, audience kitchen, token-scoped), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
// Until #126/#127 publish their openapi the job routes answer NOT_IMPLEMENTED: the board shows «قريبًا» from that answer.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { KitchenAction, KitchenJob, KitchenJobList, KitchenJobPage, KitchenMe } from './types';

export interface KitchenBoardBackend {
  /** Works with the flag off (D-10): then `kitchen` is null. */
  me(token: string, lang: string): Promise<ApiResult<KitchenMe>>;
  /** The kitchen's jobs due in a range of Riyadh days (at most 7), not cancelled, by `dueAt`, with the column counts. */
  jobs(token: string, lang: string, range: { from: string; to: string }): Promise<ApiResult<KitchenJobList>>;
  /** Picked-up and cancelled jobs of the last 30 Riyadh days, newest first. */
  finished(token: string, lang: string, cursor?: string): Promise<ApiResult<KitchenJobPage>>;
  /** One transition (§3); answers the job as the next GET. Idempotent on replay. */
  act(token: string, lang: string, id: string, action: KitchenAction): Promise<ApiResult<KitchenJob>>;
}

const notYet = async () => ({ ok: false, code: 'NOT_IMPLEMENTED', status: 501 }) as const;

function apiBackend(): KitchenBoardBackend {
  const api = apiClient();
  return {
    // KIT-DSH-1: `kitchen` comes with the generated client after #126 openapi; until then the principal only, kitchen null.
    me: async (token, lang) => {
      const r = await call(api.GET('/v1/kitchen/me', { headers: headers(token, lang) }));
      return r.ok ? { ok: true, data: { kitchen: null } } : r;
    },
    // KIT-DSH-1: generated client after #126/#127 openapi.
    jobs: notYet, // GET /v1/kitchen/jobs?from&to
    finished: notYet, // GET /v1/kitchen/jobs/finished?cursor&limit
    act: notYet, // POST /v1/kitchen/jobs/{id}/{received|cooking|start|ready|request-courier}
  };
}

export function kitchenBoardBackend(): KitchenBoardBackend {
  return mockBackends()?.kitchenBoard ?? apiBackend();
}
