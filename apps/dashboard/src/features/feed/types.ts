// Feed marketplace moderation for the admin (#151 FED-DSH-1): docs/contracts/v11-part4/moderation.md (#150) and the
// admin part of feed.md (#149, §3.1, §4.7), all generated. Plain TS: the unit tests run under plain node (type-only imports).
import type { Schemas } from '../../api/client.ts';

export type Page<T> = { items: T[]; nextCursor: string | null };
/** A staff member or user as moderation shows them; `name` is null when the account has none. */
export type Person = Schemas['ModerationUserResponseDto'];
export type Owner = Schemas['ReportedUserResponseDto'];
export type TypeRef = Schemas['FeedTypeRefResponseDto'];

// ——— Seller applications (§5.2) ———
export const APPLICATION_STATUSES = ['pending', 'approved', 'rejected'] as const satisfies readonly Schemas['FeedSellerApplicationStatus'][];
export type ApplicationStatus = Schemas['FeedSellerApplicationStatus'];
export const REJECTION_CODES = ['incomplete_info', 'invalid_registration', 'not_feed_business', 'other'] as const satisfies readonly Schemas['FeedSellerRejectionReason'][];
export type RejectionCode = Schemas['FeedSellerRejectionReason'];
export type SellerApplication = Schemas['AdminSellerApplicationResponseDto'];

// ——— Listings and buy requests (§3.4, §5.3) ———
export const LISTING_STATUSES = ['active', 'paused', 'expired', 'removed'] as const satisfies readonly Schemas['AdminFeedListingStatus'][];
export type ListingStatus = Schemas['AdminFeedListingStatus'];
export const REQUEST_STATUSES = ['open', 'closed', 'expired', 'removed'] as const satisfies readonly Schemas['AdminFeedBuyRequestStatus'][];
export type RequestStatus = Schemas['AdminFeedBuyRequestStatus'];
export type Unit = Schemas['FeedUnit'];
export const REMOVAL_CODES = ['prohibited_item', 'misleading', 'offensive_content', 'fraud', 'duplicate', 'other'] as const satisfies readonly Schemas['FeedPostRemovalReason'][];
export type RemovalCode = Schemas['FeedPostRemovalReason'];
export type ReportRef = Schemas['PostReportResponseDto'];
export type PostAction = Schemas['FeedPostAction'];

export type ListingRow = Schemas['AdminFeedListingResponseDto'];
export type Listing = Schemas['AdminFeedListingDetailResponseDto'];
export type ListingCounts = Schemas['AdminFeedListingCountsResponseDto'];
export type RequestRow = Schemas['AdminFeedBuyRequestResponseDto'];
export type BuyRequest = Schemas['AdminFeedBuyRequestDetailResponseDto'];
export type RequestCounts = Schemas['AdminFeedBuyRequestCountsResponseDto'];
export type RemoveBody = Schemas['RemoveFeedPostDto'];
export type RejectBody = Schemas['RejectSellerApplicationDto'];

// ——— Reports (§3.1–§3.3, §5.4) ———
export const REPORT_STATUSES = ['open', 'in_review', 'actioned', 'dismissed'] as const satisfies readonly Schemas['FeedReportStatus'][];
export type ReportStatus = Schemas['FeedReportStatus'];
/** The list's `status` query: «مغلقة» is `closed` (actioned + dismissed). */
export const REPORT_TABS = ['open', 'in_review', 'closed'] as const satisfies readonly Schemas['FeedReportTab'][];
export type ReportTab = Schemas['FeedReportTab'];
export const REPORT_REASONS = ['offensive_content', 'fraud', 'harassment', 'other'] as const satisfies readonly Schemas['FeedReportReason'][];
export type ReportReason = Schemas['FeedReportReason'];
export const TARGET_TYPES = ['listing', 'buy_request', 'conversation'] as const satisfies readonly Schemas['FeedReportTargetType'][];
export type TargetType = Schemas['FeedReportTargetType'];
export const REPORT_ACTIONS = ['remove_content', 'warn', 'ban', 'close', 'dismiss'] as const satisfies readonly Schemas['FeedReportAction'][];
export type ReportAction = Schemas['FeedReportAction'];
export type ReportContext = Schemas['ReportContextResponseDto'];

export type ReportRow = Schemas['AdminFeedReportResponseDto'];
export type Report = Schemas['AdminFeedReportDetailResponseDto'];
export type ReportCounts = Schemas['FeedReportCountsResponseDto'];
export type SellerApplicationCounts = Schemas['AdminFeedSellerApplicationCountsResponseDto'];
/** Fired after a moderation decision, so the nav badge reads its counts again. */
export const FEED_CHANGED = 'jazlah:feed-changed';
export type ReportActionBody = Schemas['ActOnFeedReportDto'];
export type TranscriptMessage = Schemas['TranscriptMessageResponseDto'];
export type Transcript = Schemas['TranscriptPageResponseDto'];

// ——— Bans (§5.5) ———
export type BanState = Schemas['FeedBanResponseDto'];
export type BanBody = Schemas['ReasonDto'];

// ——— Feed types and settings: generated (#149, feed.md §3.1, §4.7, §6) ———
export type FeedType = Schemas['AdminFeedTypeResponseDto'];
export type NewFeedType = Schemas['CreateFeedTypeDto'];
export type FeedTypePatch = Schemas['UpdateFeedTypeDto'];
export type FeedSettings = Schemas['FeedSettingsResponseDto'];

/** Bounds from the contracts: notes and reasons (§3.3, §3.5, §5.5), search, type fields (feed.md §4.7), settings (§6). */
export const NOTE_MAX = 500;
export const Q_MAX = 100;
export const TYPE = { code: /^[a-z0-9-]{2,40}$/, name: [2, 40], sortOrder: [0, 999] } as const;
export const SETTINGS = { listingDays: [7, 90], expiringSoonHours: [6, 168], buyRequestDays: [1, 60], maxActiveListings: [1, 200] } as const;

/** Every admin feed endpoint answers this (404) while the `feed` flag is off; the transcript also for `chat`. */
export const FEATURE_DISABLED = 'FEATURE_DISABLED';

/** The note is required with `other` (§3.5); otherwise optional. Empty → null, as the API stores it. */
export const noteFor = (code: string, note: string) => {
  const n = note.trim();
  return { note: n || null, missing: code === 'other' && !n };
};

/**
 * A signed media URL the page shows and links as is: https, or a same-origin path (the mock build's placeholders), so
 * never http, `javascript:`, `data:` or a `//host` or `/\host` one.
 */
export const isMediaUrl = (url: string) => /^https:\/\//.test(url) || /^\/(?![/\\])/.test(url);

/** The settings cross-check (feed.md §6): expiringSoonHours < listingDays × 24. */
export const settingsError = (s: FeedSettings) => (s.expiringSoonHours >= s.listingDays * 24 ? 'expiringSoonHours' : null);

/**
 * Badges of a post row (§3.4): «مُبلّغ عنه» first when it has open reports, then the status, then «محظور» when the
 * owner is banned. The message key under `feed.badge`, with the DS badge type.
 */
export type BadgeType = 'neutral' | 'info' | 'warning' | 'success' | 'danger';
export function postBadges(p: { status: ListingStatus | RequestStatus; openReports: number }, banned: boolean): { key: string; type: BadgeType }[] {
  const status: Record<ListingStatus | RequestStatus, BadgeType> = { active: 'success', open: 'success', paused: 'neutral', closed: 'neutral', expired: 'neutral', removed: 'danger' };
  return [
    ...(p.openReports > 0 ? [{ key: 'reported', type: 'warning' as const }] : []),
    { key: p.status, type: status[p.status] },
    ...(banned ? [{ key: 'banned', type: 'danger' as const }] : []),
  ];
}

/** A translator scoped to `feed` (next-intl's `t`, or `createTranslator` in the mock). */
export type FeedT = (key: string, values?: Record<string, string | number>) => string;
/** A user's name, which the API may not have (`name: null`): «مستخدم جزلة», or «بائع جزلة» for a listing's seller. */
export const nameOr = (t: FeedT, name: string | null | undefined, seller = false) => name || t(seller ? 'fallback.seller' : 'fallback.user');
/**
 * The buy request's card title, built as the app does (moderation.md §5.3, feed.md §3.5): «مطلوب 5 أطنان برسيم» /
 * "Wanted: 5 tons Alfalfa", the unit in the right plural (`feed.units`, `feed.requests.requestTitle`).
 */
export const requestTitle = (t: FeedT, r: Pick<RequestRow, 'quantity' | 'unit' | 'type'>, locale: string) =>
  t('requests.requestTitle', { amount: t(`units.${r.unit}`, { count: r.quantity }), type: locale === 'en' ? r.type.name.en : r.type.name.ar });

/** Report status badge (§3.1): open = danger «جديد», in_review = info, closed (actioned/dismissed) = success «مغلق». */
export const reportBadge = (s: ReportStatus): { key: 'open' | 'in_review' | 'closed'; type: BadgeType } =>
  s === 'open' ? { key: 'open', type: 'danger' } : s === 'in_review' ? { key: 'in_review', type: 'info' } : { key: 'closed', type: 'success' };
