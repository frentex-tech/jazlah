// Content (CMS-DSH-1) behind one interface: the API (CMS-API-1 `/v1/admin/cms/*`), or the in-memory mock with the same
// shapes. Behind `features.content`; the admin routes need the `marketing` permission and are audited.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Banner, BannerInput, BannerList, BannerPatch, LinkTargetList, Page, PageInput, PageList, Popup, PopupInput, PopupList, PopupPatch, TARGET_KINDS } from './types';

type R<T> = Promise<ApiResult<T>>;
export interface ContentBackend {
  banners(token: string, lang: string): R<BannerList>;
  createBanner(token: string, lang: string, body: BannerInput): R<Banner>;
  /** Only the fields sent; null clears `link`, `startsAt`, `endsAt`. */
  updateBanner(token: string, lang: string, id: string, body: BannerPatch): R<Banner>;
  deleteBanner(token: string, lang: string, id: string): R<null>;
  popups(token: string, lang: string): R<PopupList>;
  createPopup(token: string, lang: string, body: PopupInput): R<Popup>;
  updatePopup(token: string, lang: string, id: string, body: PopupPatch): R<Popup>;
  deletePopup(token: string, lang: string, id: string): R<null>;
  pages(token: string, lang: string): R<PageList>;
  /** Writes the page (version +1). */
  putPage(token: string, lang: string, slug: Page['slug'], body: PageInput): R<Page>;
  /** What a link can point at: up to 20 a customer can open, those whose name contains `q` when given; or, with `ids`, those (whatever their state). */
  linkTargets(token: string, lang: string, type: (typeof TARGET_KINDS)[number], q?: string, ids?: string[]): R<LinkTargetList>;
}

function apiBackend(): ContentBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    banners: (token, lang) => call(api.GET('/v1/admin/cms/banners', { headers: headers(token, lang) })),
    createBanner: (token, lang, body) => call(api.POST('/v1/admin/cms/banners', { body, headers: headers(token, lang) })),
    updateBanner: (token, lang, id, body) => call(api.PATCH('/v1/admin/cms/banners/{id}', { params: path(id), body, headers: headers(token, lang) })),
    deleteBanner: (token, lang, id) => call<null>(api.DELETE('/v1/admin/cms/banners/{id}', { params: path(id), headers: headers(token, lang) }), true),
    popups: (token, lang) => call(api.GET('/v1/admin/cms/popups', { headers: headers(token, lang) })),
    createPopup: (token, lang, body) => call(api.POST('/v1/admin/cms/popups', { body, headers: headers(token, lang) })),
    updatePopup: (token, lang, id, body) => call(api.PATCH('/v1/admin/cms/popups/{id}', { params: path(id), body, headers: headers(token, lang) })),
    deletePopup: (token, lang, id) => call<null>(api.DELETE('/v1/admin/cms/popups/{id}', { params: path(id), headers: headers(token, lang) }), true),
    pages: (token, lang) => call(api.GET('/v1/admin/cms/pages', { headers: headers(token, lang) })),
    putPage: (token, lang, slug, body) => call(api.PUT('/v1/admin/cms/pages/{slug}', { params: { path: { slug } }, body, headers: headers(token, lang) })),
    linkTargets: (token, lang, type, q, ids) => call(api.GET('/v1/admin/cms/link-targets', { params: { query: { type, q, ids: ids?.join(',') } }, headers: headers(token, lang) })),
  };
}

export function contentBackend(): ContentBackend {
  return mockBackends()?.content ?? apiBackend();
}
