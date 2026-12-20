// The admin's stories (docs/frontend/stories.md, STY-API-1) behind one interface: the API through the generated client
// (`/v1/admin/stories*`), or the in-memory mock with the same shapes for the mock e2e suite.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { AuthorType, OfferStory, Story, StoryCounts, StoryPage, StorySettings, StoryStatus } from './types';

export interface StoriesBackend {
  list(token: string, lang: string, query: { status: StoryStatus; authorType?: AuthorType; cursor?: string }): Promise<ApiResult<StoryPage>>;
  counts(token: string, lang: string): Promise<ApiResult<StoryCounts>>;
  /** Jazlah's own story: published at once, no review (FEATURE_DISABLED while `vendorStories` is off). */
  create(token: string, lang: string, body: OfferStory): Promise<ApiResult<Story>>;
  /** A story no longer pending answers STORY_ALREADY_REVIEWED (409). */
  approve(token: string, lang: string, id: string): Promise<ApiResult<Story>>;
  reject(token: string, lang: string, id: string, reason: string): Promise<ApiResult<Story>>;
  /** Approved stories only, else STORY_NOT_PUBLISHED (409). */
  hide(token: string, lang: string, id: string, reason: string): Promise<ApiResult<Story>>;
  settings(token: string, lang: string): Promise<ApiResult<StorySettings>>;
  saveSettings(token: string, lang: string, body: StorySettings): Promise<ApiResult<StorySettings>>;
}

function apiBackend(): StoriesBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/stories', { params: { query }, headers: headers(token, lang) })),
    counts: (token, lang) => call(api.GET('/v1/admin/stories/counts', { headers: headers(token, lang) })),
    create: (token, lang, body) => call(api.POST('/v1/admin/stories', { body, headers: headers(token, lang) })),
    approve: (token, lang, id) => call(api.POST('/v1/admin/stories/{id}/approve', { params: path(id), headers: headers(token, lang) })),
    reject: (token, lang, id, reason) => call(api.POST('/v1/admin/stories/{id}/reject', { params: path(id), body: { reason }, headers: headers(token, lang) })),
    hide: (token, lang, id, reason) => call(api.POST('/v1/admin/stories/{id}/hide', { params: path(id), body: { reason }, headers: headers(token, lang) })),
    settings: (token, lang) => call(api.GET('/v1/admin/stories/settings', { headers: headers(token, lang) })),
    saveSettings: (token, lang, body) => call(api.PUT('/v1/admin/stories/settings', { body, headers: headers(token, lang) })),
  };
}

/** The store's own stories (`/v1/vendor/stories`, behind `features.vendorStories`). */
export interface VendorStoriesBackend {
  list(token: string, lang: string, query: { cursor?: string }): Promise<ApiResult<StoryPage>>;
  /** `pending` under pre-moderation, `approved` under post. */
  create(token: string, lang: string, body: OfferStory): Promise<ApiResult<Story>>;
}

export function vendorStoriesBackend(): VendorStoriesBackend {
  const api = apiClient();
  return (
    mockBackends()?.vendorStories ?? {
      list: (token, lang, query) => call(api.GET('/v1/vendor/stories', { params: { query }, headers: headers(token, lang) })),
      create: (token, lang, body) => call(api.POST('/v1/vendor/stories', { body, headers: headers(token, lang) })),
    }
  );
}

export function storiesBackend(): StoriesBackend {
  return mockBackends()?.stories ?? apiBackend();
}
