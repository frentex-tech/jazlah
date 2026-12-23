// The Eid al-Adha season for the admin (#132) behind one interface: the API through the generated client (#131,
// `/v1/admin/adha-season*`), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { BoardQuery, ExportQuery } from './schema';
import type { Board, CuttingStyles, DayExport, Season, SeasonBody } from './types';

export interface AdhaBackend {
  /** NOT_FOUND before the first PUT: the page shows the empty form. */
  season(token: string, lang: string): Promise<ApiResult<Season>>;
  /** Replaces the whole season; answers the next GET. */
  replace(token: string, lang: string, body: SeasonBody): Promise<ApiResult<Season>>;
  activate(token: string, lang: string): Promise<ApiResult<Season>>;
  deactivate(token: string, lang: string): Promise<ApiResult<Season>>;
  /** The season form's cut picker (under `settings`). */
  cuttingStyles(token: string, lang: string): Promise<ApiResult<CuttingStyles>>;
  /** The daily board (under `orders`); `vendorId` narrows it to one vendor. */
  board(token: string, lang: string, query: BoardQuery): Promise<ApiResult<Board>>;
  /** A day's slaughter list as the API's CSV text ({fileName, content}). */
  exportDay(token: string, lang: string, date: string, query: ExportQuery): Promise<ApiResult<DayExport>>;
}

// The generated client has no board or export paths yet (#131): they answer NOT_IMPLEMENTED, the page shows «قريبًا».
const unavailable = async () => ({ ok: false, code: 'NOT_IMPLEMENTED', status: 501 }) as const;

function apiBackend(): AdhaBackend {
  const api = apiClient();
  return {
    season: (token, lang) => call(api.GET('/v1/admin/adha-season', { headers: headers(token, lang) })),
    replace: (token, lang, body) => call(api.PUT('/v1/admin/adha-season', { body, headers: headers(token, lang) })),
    activate: (token, lang) => call(api.POST('/v1/admin/adha-season/activate', { headers: headers(token, lang) })),
    deactivate: (token, lang) => call(api.POST('/v1/admin/adha-season/deactivate', { headers: headers(token, lang) })),
    cuttingStyles: (token, lang) => call(api.GET('/v1/admin/adha-season/cutting-styles', { headers: headers(token, lang) })),
    board: unavailable,
    exportDay: unavailable,
  };
}

export function adhaBackend(): AdhaBackend {
  return mockBackends()?.adha ?? apiBackend();
}
