// The admin's story review (docs/frontend/stories.md) behind one interface: the API through the generated client
// (`/v1/admin/stories*`), or the in-memory mock with the same shapes for the mock e2e suite.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Story, StoryPage, StoryStatus } from './types';

export interface StoriesBackend {
  list(token: string, lang: string, query: { status: StoryStatus; cursor?: string }): Promise<ApiResult<StoryPage>>;
  /** A story no longer pending answers STORY_ALREADY_REVIEWED (409). */
  approve(token: string, lang: string, id: string): Promise<ApiResult<Story>>;
  reject(token: string, lang: string, id: string, reason: string): Promise<ApiResult<Story>>;
}

function apiBackend(): StoriesBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/stories', { params: { query }, headers: headers(token, lang) })),
    approve: (token, lang, id) => call(api.POST('/v1/admin/stories/{id}/approve', { params: path(id), headers: headers(token, lang) })),
    reject: (token, lang, id, reason) => call(api.POST('/v1/admin/stories/{id}/reject', { params: path(id), body: { reason }, headers: headers(token, lang) })),
  };
}

export function storiesBackend(): StoriesBackend {
  return mockBackends()?.stories ?? apiBackend();
}
