// The store's own schedule (`/v1/vendor/schedule*`) through the generated client, or the in-memory mock with the same
// shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Schedule, ScheduleWeek } from './types';

export interface ScheduleBackend {
  get(token: string, lang: string): Promise<ApiResult<Schedule>>;
  setWeek(token: string, lang: string, week: ScheduleWeek): Promise<ApiResult<Schedule>>;
  setDay(token: string, lang: string, date: string, isOpen: boolean): Promise<ApiResult<Schedule>>;
}

function apiBackend(): ScheduleBackend {
  const api = apiClient();
  return {
    get: (token, lang) => call(api.GET('/v1/vendor/schedule', { headers: headers(token, lang) })),
    setWeek: (token, lang, body) => call(api.PUT('/v1/vendor/schedule', { body, headers: headers(token, lang) })),
    setDay: (token, lang, date, isOpen) => call(api.PUT('/v1/vendor/schedule/days/{date}', { params: { path: { date } }, body: { isOpen }, headers: headers(token, lang) })),
  };
}

export function scheduleBackend(): ScheduleBackend {
  return mockBackends()?.schedule ?? apiBackend();
}
