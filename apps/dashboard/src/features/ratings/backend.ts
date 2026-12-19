// Ratings moderation (RAT-DSH-1) behind one interface: the API (RAT-API-1 `/v1/admin/ratings*`), or the in-memory mock
// with the same shapes. Behind `features.ratings`; the admin routes need the `ratings` permission. Hiding is audited by the API.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Rating, RatingPage, RatingQuery } from './types';

export interface RatingsBackend {
  list(token: string, lang: string, query: RatingQuery): Promise<ApiResult<RatingPage>>;
  /** Hides the comment publicly (the stars still count); the reason is kept and audited. */
  hide(token: string, lang: string, id: string, reason: string): Promise<ApiResult<Rating>>;
  unhide(token: string, lang: string, id: string): Promise<ApiResult<Rating>>;
}

function apiBackend(): RatingsBackend {
  const api = apiClient();
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/ratings', { params: { query }, headers: headers(token, lang) })),
    hide: (token, lang, id, reason) => call(api.POST('/v1/admin/ratings/{id}/hide', { params: { path: { id } }, body: { reason }, headers: headers(token, lang) })),
    unhide: (token, lang, id) => call(api.POST('/v1/admin/ratings/{id}/unhide', { params: { path: { id } }, headers: headers(token, lang) })),
  };
}

export function ratingsBackend(): RatingsBackend {
  return mockBackends()?.ratings ?? apiBackend();
}
