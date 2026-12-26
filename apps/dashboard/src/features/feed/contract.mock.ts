// docs/contracts/v11-part4/moderation.md's and feed.md's admin JSON, verbatim: the mock's seeds (backend.mock.ts) and
// the contract suite's stub replies. Type-only imports.
import type { BanState, BuyRequest, FeedSettings, FeedType, Listing, ListingCounts, ListingRow, Report, ReportCounts, ReportRow, RequestCounts, RequestRow, SellerApplication, Transcript } from './types.ts';

const ADMIN = { id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b', name: 'عبدالرحمن' };

const ALFALFA = { id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61', code: 'alfalfa', name: { ar: 'برسيم', en: 'Alfalfa' } };

/** §5.2: the list item (= the detail) before a decision. */
export const APPLICATION: SellerApplication = {
  id: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51', status: 'pending',
  applicant: { id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'سلطان القحطاني', phone: '+966500000001', isFeedSeller: false, feedBanned: false },
  businessName: 'مؤسسة الواحة للأعلاف', crNumber: '1010123456', city: 'الخرج', types: [ALFALFA], notes: null,
  document: { url: 'https://storage.jazla-sa.com/feed/seller-document/4b5c6d7e.jpg?X-Amz-Expires=300&X-Amz-Signature=…', expiresAt: '2026-12-26T09:05:00.000Z', contentType: 'image/jpeg' },
  createdAt: '2026-12-26T08:00:00.000Z', decidedAt: null, decidedBy: null, rejectionReasonCode: null, rejectionNote: null, allowedActions: ['approve', 'reject'],
};
/** §5.2: after reject. */
export const APPLICATION_REJECTED: SellerApplication = {
  ...APPLICATION, status: 'rejected', document: null,
  decidedAt: '2026-12-26T11:00:00.000Z', decidedBy: ADMIN, rejectionReasonCode: 'incomplete_info', rejectionNote: 'صورة السجل غير واضحة', allowedActions: [],
};

/** §5.3: the list item. */
export const LISTING_ROW: ListingRow = {
  id: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21', type: ALFALFA,
  title: 'برسيم حجازي درجة أولى', description: 'برسيم نظيف محصود هذا الأسبوع، مكبوس ومحفوظ في مستودع مظلل.',
  quantity: 120, minOrderQuantity: 10, unit: 'bale', unitWeightKg: 20, priceHalalasPerUnit: 3800, pricePerKgHalalas: 190, city: 'الخرج',
  images: [{ mediaId: '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51', url: 'https://media.jazla-sa.com/feed/listing/9a1b2c3d.webp' }],
  deliveryAvailable: true, deliveryNotes: 'داخل الخرج والرياض', status: 'active', expiresAt: '2027-01-24T09:00:00.000Z',
  seller: { id: '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01', name: 'مؤسسة الواحة للأعلاف', city: 'الخرج', sellerSince: '2026-03-14T10:12:00.000Z', feedBanned: false },
  openReports: 1, removedAt: null, removedReasonCode: null, removedNote: null, createdAt: '2026-12-25T09:00:00.000Z', updatedAt: '2026-12-25T09:00:00.000Z',
};
export const LISTING_COUNTS: ListingCounts = { reported: 14, published: 120, removedOrBanned: 9, active: 101, paused: 7, expired: 12, removed: 6 };
/** §5.3: the detail after a removal. */
export const LISTING_REMOVED: Listing = {
  ...LISTING_ROW, status: 'removed', seller: { ...LISTING_ROW.seller, phone: '+966501234567' }, openReports: 0,
  removedAt: '2026-12-27T07:00:00.000Z', removedReasonCode: 'misleading', removedNote: 'السعر لا يطابق الوصف', removedBy: ADMIN,
  reports: [{ id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f', number: 2041, targetType: 'listing', reason: 'fraud', status: 'actioned', createdAt: '2026-12-27T06:18:00.000Z' }],
  allowedActions: ['restore'], updatedAt: '2026-12-27T07:00:00.000Z',
};

/** §5.3 buy requests: the list item, the counts, the detail. */
export const REQUEST_ROW: RequestRow = {
  id: 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01', type: ALFALFA,
  quantity: 5, unit: 'ton', unitWeightKg: null, budgetHalalasPerUnit: 185000, city: 'الرياض', neededBy: null, notes: 'برسيم حجازي نظيف، الاستلام من المزرعة',
  status: 'open', expiresAt: '2027-01-08T07:00:00.000Z', responsesCount: 3,
  owner: { id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b', name: 'منصور الحربي', phone: '+966500000002', feedBanned: false },
  openReports: 0, removedAt: null, removedReasonCode: null, removedNote: null, createdAt: '2026-12-25T07:00:00.000Z',
};
export const REQUEST_COUNTS: RequestCounts = { reported: 1, open: 34, closed: 10, expired: 6, removed: 2 };
export const REQUEST: BuyRequest = { ...REQUEST_ROW, removedBy: null, reports: [], allowedActions: ['remove'] };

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
