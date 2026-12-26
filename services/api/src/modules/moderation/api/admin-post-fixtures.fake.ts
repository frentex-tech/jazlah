import type { AdminFeedBuyRequest } from '../domain/admin-feed-buy-request.type';
import type { AdminFeedListing } from '../domain/admin-feed-listing.type';
import type { FeedReport } from '../domain/feed-report.type';

const ALFALFA = {
  id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
  code: 'alfalfa',
  name: { ar: 'برسيم', en: 'Alfalfa' },
};

/** The contract §5.3 listing, removed (unit tests only). */
export const REMOVED_LISTING: AdminFeedListing = {
  id: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21',
  type: ALFALFA,
  title: 'برسيم حجازي درجة أولى',
  description: 'برسيم نظيف محصود هذا الأسبوع، مكبوس ومحفوظ في مستودع مظلل.',
  quantity: 120,
  minOrderQuantity: 10,
  unit: 'bale',
  unitWeightKg: 20,
  priceHalalasPerUnit: 3800,
  pricePerKgHalalas: 190,
  city: 'الخرج',
  images: [
    {
      mediaId: '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51',
      url: 'https://media.jazla-sa.com/feed/listing/9a1b2c3d.webp',
    },
  ],
  deliveryAvailable: true,
  deliveryNotes: 'داخل الخرج والرياض',
  status: 'removed',
  expiresAt: new Date('2027-01-24T09:00:00.000Z'),
  seller: {
    id: '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01',
    name: 'مؤسسة الواحة للأعلاف',
    city: 'الخرج',
    sellerSince: new Date('2026-03-14T10:12:00.000Z'),
    feedBanned: false,
    phone: '+966501234567',
  },
  removedAt: new Date('2026-12-27T07:00:00.000Z'),
  removedReasonCode: 'misleading',
  removedNote: 'السعر لا يطابق الوصف',
  removedBy: { id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b', name: 'عبدالرحمن' },
  createdAt: new Date('2026-12-25T09:00:00.000Z'),
  updatedAt: new Date('2026-12-27T07:00:00.000Z'),
};

/** The contract §5.3 buy request, open (unit tests only). */
export const OPEN_BUY_REQUEST: AdminFeedBuyRequest = {
  id: 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01',
  type: ALFALFA,
  quantity: 5,
  unit: 'ton',
  unitWeightKg: null,
  budgetHalalasPerUnit: 185000,
  city: 'الرياض',
  neededBy: null,
  notes: 'برسيم حجازي نظيف، الاستلام من المزرعة',
  status: 'open',
  expiresAt: new Date('2027-01-08T07:00:00.000Z'),
  responsesCount: 3,
  owner: {
    id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b',
    name: 'منصور الحربي',
    phone: '+966500000002',
    feedBanned: false,
  },
  removedAt: null,
  removedReasonCode: null,
  removedNote: null,
  removedBy: null,
  createdAt: new Date('2026-12-25T07:00:00.000Z'),
};

/** Report #2041 as contract §5.1 and §5.3 show it (unit tests only). */
export const REPORT_2041: FeedReport = {
  id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
  number: 2041,
  reporterId: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b',
  targetType: 'listing',
  targetId: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21',
  reportedUserId: '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01',
  reason: 'fraud',
  note: null,
  status: 'actioned',
  context: { type: 'feed_listing', id: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21' },
  contextTitle: 'برسيم حجازي درجة أولى',
  closedAt: new Date('2026-12-27T07:00:00.000Z'),
  createdAt: new Date('2026-12-27T06:18:00.000Z'),
};
