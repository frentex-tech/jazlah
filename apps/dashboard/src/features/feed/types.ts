// Feed marketplace moderation for the admin (#151 FED-DSH-1): docs/contracts/v11-part4/moderation.md (#150) and the
// admin part of feed.md (#149, §3.1, §4.7). Plain TS: the unit tests run under plain node.
// TEMP(#149/#150): the shapes below copy the contract JSON until the API PRs exist; at regen they become
// `Schemas['…']` aliases and this block is deleted (playbook §2: no hand-written types in a ready PR).

export type Loc = { ar: string; en: string };
export type Person = { id: string; name: string };
export type Page<T> = { items: T[]; nextCursor: string | null };

// ——— Seller applications (§5.2) ———
export const APPLICATION_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export const REJECTION_CODES = ['incomplete_info', 'invalid_registration', 'not_feed_business', 'other'] as const;
export type RejectionCode = (typeof REJECTION_CODES)[number];
export type SellerApplication = {
  id: string;
  status: ApplicationStatus;
  applicant: Person & { phone: string; isFeedSeller: boolean; feedBanned: boolean };
  businessName: string;
  commercialRegistrationNumber: string | null;
  city: Loc;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: Person | null;
  rejectionReasonCode: RejectionCode | null;
  rejectionNote: string | null;
  allowedActions: ('approve' | 'reject')[];
};

// ——— Listings and buy requests (§3.4, §5.3) ———
export const LISTING_STATUSES = ['active', 'paused', 'expired', 'removed'] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];
export const REQUEST_STATUSES = ['open', 'closed', 'expired', 'removed'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const REMOVAL_CODES = ['prohibited_item', 'misleading', 'offensive_content', 'fraud', 'duplicate', 'other'] as const;
export type RemovalCode = (typeof REMOVAL_CODES)[number];
export type Owner = Person & { feedBanned: boolean };
type Removal = { removedAt: string | null; removedReasonCode: RemovalCode | null; removedNote: string | null };
export type ReportRef = { id: string; number: number; reason: ReportReason; status: ReportStatus; createdAt: string };
export type PostAction = 'remove' | 'restore';

export type ListingRow = {
  id: string;
  title: string;
  status: ListingStatus;
  type: { id: string; name: Loc };
  seller: Owner;
  priceHalalasPerUnit: number;
  unit: Loc;
  city: Loc;
  imageUrl: string | null;
  openReports: number;
  publishedAt: string;
  expiresAt: string;
} & Removal;
export type Listing = ListingRow & {
  description: string;
  images: string[];
  availableQuantity: number;
  removedBy: Person | null;
  reports: ReportRef[];
  allowedActions: PostAction[];
};
export type ListingCounts = { reported: number; published: number; removedOrBanned: number; active: number; paused: number; expired: number; removed: number };

export type RequestRow = {
  id: string;
  title: string;
  status: RequestStatus;
  type: { id: string; name: Loc };
  owner: Owner;
  quantity: number;
  unit: Loc;
  city: Loc;
  openReports: number;
  publishedAt: string;
  expiresAt: string;
} & Removal;
export type BuyRequest = RequestRow & { description: string; removedBy: Person | null; reports: ReportRef[]; allowedActions: PostAction[] };
export type RequestCounts = { reported: number; open: number; closed: number; expired: number; removed: number };
export type RemoveBody = { reasonCode: RemovalCode; note: string | null };
export type RejectBody = { reasonCode: RejectionCode; note: string | null };

// ——— Reports (§3.1–§3.3, §5.4) ———
export const REPORT_STATUSES = ['open', 'in_review', 'actioned', 'dismissed'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
/** The list's `status` query: «مغلقة» is `closed` (actioned + dismissed). */
export const REPORT_TABS = ['open', 'in_review', 'closed'] as const;
export type ReportTab = (typeof REPORT_TABS)[number];
export const REPORT_REASONS = ['offensive_content', 'fraud', 'harassment', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const TARGET_TYPES = ['listing', 'buy_request', 'conversation'] as const;
export type TargetType = (typeof TARGET_TYPES)[number];
export const REPORT_ACTIONS = ['remove_content', 'warn', 'ban', 'close', 'dismiss'] as const;
export type ReportAction = (typeof REPORT_ACTIONS)[number];
export type ReportContext = { type: 'feed_listing' | 'feed_buy_request'; id: string; title: string };

export type ReportRow = {
  id: string;
  number: number;
  status: ReportStatus;
  targetType: TargetType;
  reason: ReportReason;
  reporter: Person;
  reportedUser: Owner;
  context: ReportContext;
  createdAt: string;
};
export type Report = Omit<ReportRow, 'context'> & {
  targetId: string;
  note: string | null;
  context: ReportContext & { status: ListingStatus | RequestStatus | 'deleted' };
  previousReports: number;
  actions: { action: ReportAction | 'closed_by_cascade'; note: string | null; at: string; by: Person | null }[];
  allowedActions: ReportAction[];
  closedAt: string | null;
};
export type ReportCounts = Record<TargetType, Record<ReportTab, number>>;
export type ReportActionBody = { action: ReportAction; reasonCode?: RemovalCode; note?: string | null };
export type TranscriptMessage = {
  id: string;
  senderId: string;
  type: 'text' | 'image';
  body: string | null;
  image: { url: string; expiresAt: string; contentType: string } | null;
  readAt: string | null;
  createdAt: string;
};
export type Transcript = Page<TranscriptMessage> & { conversationId: string; participants: Person[] };

// ——— Bans (§5.5) ———
export type BanState = Person & {
  phone: string;
  isFeedSeller: boolean;
  feedBanned: boolean;
  feedBannedAt: string | null;
  feedBanReason: string | null;
  bannedBy: Person | null;
  reportId: string | null;
};
export type BanBody = { reason: string };

// ——— Feed types (feed.md §3.1, §4.7) ———
export type FeedType = {
  id: string;
  code: string;
  name: Loc;
  sortOrder: number;
  isHidden: boolean;
  activeListingsCount: number;
  createdAt: string;
  updatedAt: string;
};
export type NewFeedType = { code: string; name: Loc; sortOrder: number };
export type FeedTypePatch = Partial<{ name: Loc; sortOrder: number; isHidden: boolean }>;

// ——— Feed settings (feed.md §6; area `settings`) ———
export type FeedSettings = { listingDays: number; expiringSoonHours: number; buyRequestDays: number; maxActiveListings: number };
// END TEMP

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

/** Report status badge (§3.1): open = danger «جديد», in_review = info, closed (actioned/dismissed) = success «مغلق». */
export const reportBadge = (s: ReportStatus): { key: 'open' | 'in_review' | 'closed'; type: BadgeType } =>
  s === 'open' ? { key: 'open', type: 'danger' } : s === 'in_review' ? { key: 'in_review', type: 'info' } : { key: 'closed', type: 'success' };
