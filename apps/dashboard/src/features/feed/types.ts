// Feed marketplace moderation for the admin (#151 FED-DSH-1): docs/contracts/v11-part4/moderation.md (#150) and the
// admin part of feed.md (#149, §3.1, §4.7). Plain TS: the unit tests run under plain node.
// TEMP(#149/#150): the shapes below copy the contract JSON until the API PRs exist; at regen they become
// `Schemas['…']` aliases and this block is deleted (playbook §2: no hand-written types in a ready PR).

export type Loc = { ar: string; en: string };
export type Person = { id: string; name: string };
export type Page<T> = { items: T[]; nextCursor: string | null };

// ——— Seller applications (§5.2: feed.md §3.8 fields + applicant, decidedBy, document, allowedActions) ———
export const APPLICATION_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export const REJECTION_CODES = ['incomplete_info', 'invalid_registration', 'not_feed_business', 'other'] as const;
export type RejectionCode = (typeof REJECTION_CODES)[number];
export type TypeRef = { id: string; code: string; name: Loc };
/** A private-bucket file as a short-lived signed URL, signed again on every read. */
export type SignedFile = { url: string; expiresAt: string; contentType: string };
export type SellerApplication = {
  id: string;
  status: ApplicationStatus;
  applicant: Person & { phone: string; isFeedSeller: boolean; feedBanned: boolean };
  businessName: string;
  crNumber: string | null;
  city: string;
  types: TypeRef[];
  notes: string | null;
  document: SignedFile | null;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: Person | null;
  rejectionReasonCode: RejectionCode | null;
  rejectionNote: string | null;
  allowedActions: ('approve' | 'reject')[];
};

// ——— Listings and buy requests (§3.4, §5.3: feed.md §3.2 / §3.5 + moderation fields) ———
export const LISTING_STATUSES = ['active', 'paused', 'expired', 'removed'] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];
export const REQUEST_STATUSES = ['open', 'closed', 'expired', 'removed'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const UNITS = ['bale', 'ton', 'kg', 'bag'] as const;
export type Unit = (typeof UNITS)[number];
export const REMOVAL_CODES = ['prohibited_item', 'misleading', 'offensive_content', 'fraud', 'duplicate', 'other'] as const;
export type RemovalCode = (typeof REMOVAL_CODES)[number];
type Removal = { openReports: number; removedAt: string | null; removedReasonCode: RemovalCode | null; removedNote: string | null };
export type ReportRef = { id: string; number: number; targetType: TargetType; reason: ReportReason; status: ReportStatus; createdAt: string };
export type PostAction = 'remove' | 'restore';
export type Owner = Person & { feedBanned: boolean };

export type ListingRow = {
  id: string;
  type: TypeRef;
  title: string;
  description: string;
  quantity: number;
  minOrderQuantity: number | null;
  unit: Unit;
  unitWeightKg: number | null;
  priceHalalasPerUnit: number;
  pricePerKgHalalas: number | null;
  city: string;
  images: { mediaId: string; url: string }[];
  deliveryAvailable: boolean;
  deliveryNotes: string | null;
  status: ListingStatus;
  expiresAt: string;
  seller: Person & { city: string; sellerSince: string; feedBanned: boolean };
  createdAt: string;
  updatedAt: string;
} & Removal;
export type Listing = Omit<ListingRow, 'seller'> & {
  seller: ListingRow['seller'] & { phone: string };
  removedBy: Person | null;
  reports: ReportRef[];
  allowedActions: PostAction[];
};
export type ListingCounts = { reported: number; published: number; removedOrBanned: number; active: number; paused: number; expired: number; removed: number };

export type RequestRow = {
  id: string;
  type: TypeRef;
  quantity: number;
  unit: Unit;
  unitWeightKg: number | null;
  budgetHalalasPerUnit: number | null;
  city: string;
  neededBy: string | null;
  notes: string | null;
  status: RequestStatus;
  expiresAt: string;
  responsesCount: number;
  owner: Person & { phone: string; feedBanned: boolean };
  createdAt: string;
} & Removal;
export type BuyRequest = RequestRow & { removedBy: Person | null; reports: ReportRef[]; allowedActions: PostAction[] };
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

/** A translator scoped to `feed` (next-intl's `t`, or `createTranslator` in the mock). */
export type FeedT = (key: string, values?: Record<string, string | number>) => string;
/**
 * The buy request's card title, built as the app does (moderation.md §5.3, feed.md §3.5): «مطلوب 5 أطنان برسيم» /
 * "Wanted: 5 tons Alfalfa", the unit in the right plural (`feed.units`, `feed.requests.requestTitle`).
 */
export const requestTitle = (t: FeedT, r: Pick<RequestRow, 'quantity' | 'unit' | 'type'>, locale: string) =>
  t('requests.requestTitle', { amount: t(`units.${r.unit}`, { count: r.quantity }), type: locale === 'en' ? r.type.name.en : r.type.name.ar });

/** Report status badge (§3.1): open = danger «جديد», in_review = info, closed (actioned/dismissed) = success «مغلق». */
export const reportBadge = (s: ReportStatus): { key: 'open' | 'in_review' | 'closed'; type: BadgeType } =>
  s === 'open' ? { key: 'open', type: 'danger' } : s === 'in_review' ? { key: 'in_review', type: 'info' } : { key: 'closed', type: 'success' };
