// Feed marketplace moderation for the admin (#151) behind one interface: the generated API client (moderation.md §5,
// feed.md §4.7), or the in-memory mock with the contract's shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { ApplicationQuery, BannedQuery, ListingQuery, ReportQuery, RequestQuery } from './schema';
import type {
  BanBody, BanState, BuyRequest, FeedSettings, FeedType, FeedTypePatch, Listing, ListingCounts, ListingRow, NewFeedType, Page, RemoveBody, Report, ReportActionBody,
  RejectBody, ReportCounts, SellerApplicationCounts, ReportRow, RequestCounts, RequestRow, SellerApplication, Transcript,
} from './types';

type R<T> = Promise<ApiResult<T>>;

/** Every call answers what the next GET answers (DoD); every one but types and settings is behind the `feed` flag. */
export interface FeedBackend {
  applications(token: string, lang: string, query: ApplicationQuery): R<Page<SellerApplication>>;
  applicationCounts(token: string, lang: string): R<SellerApplicationCounts>;
  application(token: string, lang: string, id: string): R<SellerApplication>;
  approve(token: string, lang: string, id: string): R<SellerApplication>;
  reject(token: string, lang: string, id: string, body: RejectBody): R<SellerApplication>;

  listings(token: string, lang: string, query: ListingQuery): R<Page<ListingRow>>;
  listingCounts(token: string, lang: string): R<ListingCounts>;
  listing(token: string, lang: string, id: string): R<Listing>;
  removeListing(token: string, lang: string, id: string, body: RemoveBody): R<Listing>;
  restoreListing(token: string, lang: string, id: string): R<Listing>;

  requests(token: string, lang: string, query: RequestQuery): R<Page<RequestRow>>;
  requestCounts(token: string, lang: string): R<RequestCounts>;
  request(token: string, lang: string, id: string): R<BuyRequest>;
  removeRequest(token: string, lang: string, id: string, body: RemoveBody): R<BuyRequest>;
  restoreRequest(token: string, lang: string, id: string): R<BuyRequest>;

  reports(token: string, lang: string, query: ReportQuery): R<Page<ReportRow>>;
  reportCounts(token: string, lang: string): R<ReportCounts>;
  report(token: string, lang: string, id: string): R<Report>;
  act(token: string, lang: string, id: string, body: ReportActionBody): R<Report>;
  /** Also behind `chat`; every page writes an audit row. */
  transcript(token: string, lang: string, id: string, cursor: string | undefined): R<Transcript>;

  banned(token: string, lang: string, query: BannedQuery): R<Page<BanState>>;
  banState(token: string, lang: string, userId: string): R<BanState>;
  ban(token: string, lang: string, userId: string, body: BanBody): R<BanState>;
  unban(token: string, lang: string, userId: string): R<BanState>;

  /** Open whatever the flag (feed.md §1), area `feed`. */
  types(token: string, lang: string): R<{ items: FeedType[] }>;
  createType(token: string, lang: string, body: NewFeedType): R<FeedType>;
  updateType(token: string, lang: string, id: string, body: FeedTypePatch): R<FeedType>;
  /** Open whatever the flag, area `settings`. */
  settings(token: string, lang: string): R<FeedSettings>;
  updateSettings(token: string, lang: string, body: FeedSettings): R<FeedSettings>;
}

function apiBackend(): FeedBackend {
  const api = apiClient();
  const id = (id: string) => ({ path: { id } });
  return {
    applications: (token, lang, query) => call(api.GET('/v1/admin/feed/seller-applications', { params: { query }, headers: headers(token, lang) })),
    applicationCounts: (token, lang) => call(api.GET('/v1/admin/feed/seller-applications/counts', { headers: headers(token, lang) })),
    application: (token, lang, i) => call(api.GET('/v1/admin/feed/seller-applications/{id}', { params: id(i), headers: headers(token, lang) })),
    approve: (token, lang, i) => call(api.POST('/v1/admin/feed/seller-applications/{id}/approve', { params: id(i), headers: headers(token, lang) })),
    reject: (token, lang, i, body) => call(api.POST('/v1/admin/feed/seller-applications/{id}/reject', { params: id(i), body, headers: headers(token, lang) })),

    listings: (token, lang, query) => call(api.GET('/v1/admin/feed/listings', { params: { query }, headers: headers(token, lang) })),
    listingCounts: (token, lang) => call(api.GET('/v1/admin/feed/listings/counts', { headers: headers(token, lang) })),
    listing: (token, lang, i) => call(api.GET('/v1/admin/feed/listings/{id}', { params: id(i), headers: headers(token, lang) })),
    removeListing: (token, lang, i, body) => call(api.POST('/v1/admin/feed/listings/{id}/remove', { params: id(i), body, headers: headers(token, lang) })),
    restoreListing: (token, lang, i) => call(api.POST('/v1/admin/feed/listings/{id}/restore', { params: id(i), headers: headers(token, lang) })),

    requests: (token, lang, query) => call(api.GET('/v1/admin/feed/buy-requests', { params: { query }, headers: headers(token, lang) })),
    requestCounts: (token, lang) => call(api.GET('/v1/admin/feed/buy-requests/counts', { headers: headers(token, lang) })),
    request: (token, lang, i) => call(api.GET('/v1/admin/feed/buy-requests/{id}', { params: id(i), headers: headers(token, lang) })),
    removeRequest: (token, lang, i, body) => call(api.POST('/v1/admin/feed/buy-requests/{id}/remove', { params: id(i), body, headers: headers(token, lang) })),
    restoreRequest: (token, lang, i) => call(api.POST('/v1/admin/feed/buy-requests/{id}/restore', { params: id(i), headers: headers(token, lang) })),

    reports: (token, lang, query) => call(api.GET('/v1/admin/feed/reports', { params: { query }, headers: headers(token, lang) })),
    reportCounts: (token, lang) => call(api.GET('/v1/admin/feed/reports/counts', { headers: headers(token, lang) })),
    report: (token, lang, i) => call(api.GET('/v1/admin/feed/reports/{id}', { params: id(i), headers: headers(token, lang) })),
    act: (token, lang, i, body) => call(api.POST('/v1/admin/feed/reports/{id}/actions', { params: id(i), body, headers: headers(token, lang) })),
    transcript: (token, lang, i, cursor) =>
      call(api.GET('/v1/admin/feed/reports/{id}/transcript', { params: { path: { id: i }, query: { cursor } }, headers: headers(token, lang) })),

    banned: (token, lang, query) => call(api.GET('/v1/admin/feed/banned-users', { params: { query }, headers: headers(token, lang) })),
    banState: (token, lang, i) => call(api.GET('/v1/admin/feed/users/{id}/ban', { params: id(i), headers: headers(token, lang) })),
    ban: (token, lang, i, body) => call(api.POST('/v1/admin/feed/users/{id}/ban', { params: id(i), body, headers: headers(token, lang) })),
    unban: (token, lang, i) => call(api.POST('/v1/admin/feed/users/{id}/unban', { params: id(i), headers: headers(token, lang) })),

    types: (token, lang) => call(api.GET('/v1/admin/feed/types', { params: { query: { includeHidden: 'true' } }, headers: headers(token, lang) })),
    createType: (token, lang, body) => call(api.POST('/v1/admin/feed/types', { body, headers: headers(token, lang) })),
    updateType: (token, lang, i, body) => call(api.PATCH('/v1/admin/feed/types/{id}', { params: id(i), body, headers: headers(token, lang) })),
    settings: (token, lang) => call(api.GET('/v1/admin/feed/settings', { headers: headers(token, lang) })),
    updateSettings: (token, lang, body) => call(api.PUT('/v1/admin/feed/settings', { body, headers: headers(token, lang) })),
  };
}

export function feedBackend(): FeedBackend {
  return mockBackends()?.feed ?? apiBackend();
}
