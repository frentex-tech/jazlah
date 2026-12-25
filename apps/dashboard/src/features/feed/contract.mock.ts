// docs/contracts/v11-part4/moderation.md's and feed.md's admin JSON, verbatim: the mock's seeds (backend.mock.ts) and
// the contract suite's stub replies. Type-only imports.
import type { BanState, BuyRequest, FeedSettings, FeedType, Listing, ListingCounts, ListingRow, Report, ReportCounts, ReportRow, RequestCounts, RequestRow, SellerApplication, Transcript } from './types.ts';

const ADMIN = { id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b', name: 'عبدالرحمن' };

/** §5.2: the list item (= the detail) before a decision. */
export const APPLICATION: SellerApplication = {
  id: '1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9', status: 'pending',
  applicant: { id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'مؤسسة وادي الخير للأعلاف', phone: '+966500000001', isFeedSeller: false, feedBanned: false },
  businessName: 'مؤسسة وادي الخير للأعلاف', commercialRegistrationNumber: null, city: { ar: 'الخرج', en: 'Al Kharj' },
  createdAt: '2026-12-26T09:00:00.000Z', decidedAt: null, decidedBy: null, rejectionReasonCode: null, rejectionNote: null, allowedActions: ['approve', 'reject'],
};
/** §5.2: after approve. */
export const APPLICATION_APPROVED: SellerApplication = {
  ...APPLICATION, status: 'approved', applicant: { ...APPLICATION.applicant, isFeedSeller: true },
  decidedAt: '2026-12-26T11:00:00.000Z', decidedBy: ADMIN, allowedActions: [],
};

/** §5.3: the list item. */
export const LISTING_ROW: ListingRow = {
  id: '9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b', title: 'برسيم حجازي درجة أولى', status: 'active',
  type: { id: '6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d', name: { ar: 'برسيم', en: 'Alfalfa' } },
  seller: { id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'مؤسسة وادي الخير للأعلاف', feedBanned: false },
  priceHalalasPerUnit: 3800, unit: { ar: 'حزمة', en: 'bale' }, city: { ar: 'الخرج', en: 'Al Kharj' },
  imageUrl: 'https://cdn.jazla-sa.com/feed/l1.jpg', openReports: 1,
  publishedAt: '2026-12-26T10:00:00.000Z', expiresAt: '2027-01-25T10:00:00.000Z', removedAt: null, removedReasonCode: null, removedNote: null,
};
export const LISTING_COUNTS: ListingCounts = { reported: 14, published: 120, removedOrBanned: 9, active: 101, paused: 7, expired: 12, removed: 6 };
/** §5.3: the detail after a removal. */
export const LISTING_REMOVED: Listing = {
  ...LISTING_ROW, status: 'removed', openReports: 0,
  removedAt: '2026-12-27T07:00:00.000Z', removedReasonCode: 'misleading', removedNote: 'السعر لا يطابق الوصف',
  description: 'برسيم حجازي نظيف، الحزمة 20 كجم', images: ['https://cdn.jazla-sa.com/feed/l1.jpg'], availableQuantity: 120,
  removedBy: ADMIN,
  reports: [{ id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f', number: 2041, reason: 'fraud', status: 'actioned', createdAt: '2026-12-27T06:18:00.000Z' }],
  allowedActions: ['restore'],
};

/** §5.3 buy requests: the list item, the counts, the detail. */
export const REQUEST_ROW: RequestRow = {
  id: '7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d', title: 'مطلوب 50 حزمة برسيم', status: 'open',
  type: { id: '6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d', name: { ar: 'برسيم', en: 'Alfalfa' } },
  owner: { id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b', name: 'سلطان القحطاني', feedBanned: false },
  quantity: 50, unit: { ar: 'حزمة', en: 'bale' }, city: { ar: 'الرياض', en: 'Riyadh' }, openReports: 0,
  publishedAt: '2026-12-26T12:00:00.000Z', expiresAt: '2027-01-25T12:00:00.000Z', removedAt: null, removedReasonCode: null, removedNote: null,
};
export const REQUEST_COUNTS: RequestCounts = { reported: 1, open: 34, closed: 10, expired: 6, removed: 2 };
export const REQUEST: BuyRequest = { ...REQUEST_ROW, description: 'توصيل للرياض خلال أسبوع', removedBy: null, reports: [], allowedActions: ['remove'] };

/** §5.4: the list item, the counts, the detail (after a warning), the transcript. */
export const REPORT_ROW: ReportRow = {
  id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f', number: 2041, status: 'open', targetType: 'conversation', reason: 'fraud',
  reporter: { id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b', name: 'سلطان القحطاني' },
  reportedUser: { id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'مؤسسة السهل للأعلاف', feedBanned: false },
  context: { type: 'feed_listing', id: '9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b', title: 'علف ماشية حلّاب' },
  createdAt: '2026-11-11T06:18:00.000Z',
};
export const REPORT_COUNTS: ReportCounts = {
  conversation: { open: 6, in_review: 1, closed: 40 },
  listing: { open: 3, in_review: 0, closed: 12 },
  buy_request: { open: 0, in_review: 0, closed: 1 },
};
export const REPORT: Report = {
  ...REPORT_ROW, status: 'in_review', targetId: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f', note: null,
  context: { ...REPORT_ROW.context, status: 'active' }, previousReports: 2,
  actions: [{ action: 'warn', note: null, at: '2026-11-11T07:00:00.000Z', by: ADMIN }],
  allowedActions: ['remove_content', 'ban', 'close'], closedAt: null,
};
export const TRANSCRIPT: Transcript = {
  conversationId: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
  participants: [{ id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b', name: 'سلطان القحطاني' }, { id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'مؤسسة السهل للأعلاف' }],
  items: [
    { id: '8a9b0c1d-2e3f-4a5b-9c6d-7e8f9a0b1c2d', senderId: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', type: 'text', body: 'السعر 148.00 ﷼ للكيس، حوّل عربونًا 500.00 ﷼ على الحساب قبل الشحن.', image: null, readAt: '2026-11-11T06:03:00.000Z', createdAt: '2026-11-11T06:02:00.000Z' },
    { id: '9b0c1d2e-3f4a-4b5c-8d6e-7f8a9b0c1d2e', senderId: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', type: 'image', body: 'التحويل أولًا ثم نرسل الصورة.', image: { url: 'https://storage.jazla-sa.com/chat/c1/m2.jpg?X-Amz-Expires=300&X-Amz-Signature=…', expiresAt: '2026-12-27T06:23:00.000Z', contentType: 'image/jpeg' }, readAt: null, createdAt: '2026-11-11T06:06:00.000Z' },
  ],
  nextCursor: null,
};

/** §5.5: a ban state (banned from report #2041). */
export const BAN: BanState = {
  id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'مؤسسة السهل للأعلاف', phone: '+966500000001', isFeedSeller: true, feedBanned: true,
  feedBannedAt: '2026-11-11T07:10:00.000Z', feedBanReason: 'احتيال متكرر', bannedBy: ADMIN, reportId: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
};

/** feed.md §3.1: `AdminFeedType` and the 5 seeded types. */
export const FEED_TYPE: FeedType = {
  id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61', code: 'alfalfa', name: { ar: 'برسيم', en: 'Alfalfa' }, sortOrder: 1, isHidden: false,
  activeListingsCount: 12, createdAt: '2026-12-26T00:01:00.000Z', updatedAt: '2026-12-26T00:01:00.000Z',
};
export const SEEDED_TYPES: [string, string, string][] = [['alfalfa', 'برسيم', 'Alfalfa'], ['barley', 'شعير', 'Barley'], ['concentrate', 'علف مركز', 'Concentrate feed'], ['straw', 'تبن', 'Straw'], ['corn', 'ذرة', 'Corn']];
/** feed.md §4.7 / §6 defaults. */
export const FEED_SETTINGS: FeedSettings = { listingDays: 30, expiringSoonHours: 48, buyRequestDays: 14, maxActiveListings: 20 };
