// Feed marketplace moderation for the admin (#151) behind one interface: the API (moderation.md §5, feed.md §4.7), or
// the in-memory mock with the contract's shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { ApplicationQuery, BannedQuery, ListingQuery, ReportQuery, RequestQuery } from './schema';
import type {
  BanBody, BanState, BuyRequest, FeedSettings, FeedType, FeedTypePatch, Listing, ListingCounts, ListingRow, NewFeedType, Page, RemoveBody, Report, ReportActionBody,
  RejectBody, ReportCounts, ReportRow, RequestCounts, RequestRow, SellerApplication, Transcript,
} from './types';

type R<T> = Promise<ApiResult<T>>;

/** Every call answers what the next GET answers (DoD); every one but types and settings is behind the `feed` flag. */
export interface FeedBackend {
  applications(token: string, lang: string, query: ApplicationQuery): R<Page<SellerApplication>>;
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
  // TEMP(#150): moderation isn't in the generated client yet; those calls answer NOT_IMPLEMENTED until the regen.
  const pending = async () => ({ ok: false as const, code: 'NOT_IMPLEMENTED', status: 501 });
  const generated: Partial<FeedBackend> = {
    types: (token: string, lang: string) => call(api.GET('/v1/admin/feed/types', { params: { query: { includeHidden: 'true' } }, headers: headers(token, lang) })),
    createType: (token: string, lang: string, body: NewFeedType) => call(api.POST('/v1/admin/feed/types', { body, headers: headers(token, lang) })),
    updateType: (token: string, lang: string, id: string, body: FeedTypePatch) =>
      call(api.PATCH('/v1/admin/feed/types/{id}', { params: { path: { id } }, body, headers: headers(token, lang) })),
    settings: (token: string, lang: string) => call(api.GET('/v1/admin/feed/settings', { headers: headers(token, lang) })),
    updateSettings: (token: string, lang: string, body: FeedSettings) => call(api.PUT('/v1/admin/feed/settings', { body, headers: headers(token, lang) })),
  };
  return new Proxy(generated as FeedBackend, { get: (t, k: string) => (k in t ? t[k as keyof FeedBackend] : pending) });
}

export function feedBackend(): FeedBackend {
  return mockBackends()?.feed ?? apiBackend();
}
