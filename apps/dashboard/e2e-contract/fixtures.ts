import type { components } from '../src/api/schema';

// Bodies of the contract (openapi.json), typed by schema.d.ts: a renamed or missing field fails the typecheck.
type S = components['schemas'];

const riyadh = (days = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date(Date.now() + days * 86_400_000));
export { riyadh };

export const settings = (over: Partial<S['OperationsSettingsResponseDto']> = {}): S['OperationsSettingsResponseDto'] => ({
  deliveryWindow: { start: '16:00', end: '18:00' },
  cutoffs: {
    readyMeat: { time: '12:00', leadDays: 0 },
    carcass: { time: '20:00', leadDays: 1 },
    cooked: { time: '18:00', leadDays: 1 },
    occasion: { time: null, leadDays: 3 },
    adha: { time: null, leadDays: 3 },
  },
  defaultCapacity: { ordersPerDay: 40, carcassesPerDay: 10 },
  cod: { enabled: true, maxOrderHalalas: 150000, allowedOrderTypes: ['ready_meat', 'adha'], confirmation: 'review' },
  bookingHorizonDays: 14,
  minOrderHalalas: 10000,
  deliveryFeeHalalas: 1500,
  complaintWindowHours: 48,
  cookingAssignLeadMinutes: 420,
  closedDays: [{ date: riyadh(0), scope: 'both', reasonAr: 'إجازة اليوم الوطني', reasonEn: 'National Day holiday' }],
  paused: { isPaused: false, messageAr: null, messageEn: null },
  support: { whatsapp: null, phone: null },
  updatedAt: '2026-11-23T08:00:00.000Z',
  ...over,
});

export const clientSettings = (paused: S['OrderingPauseResponseDto'] = { isPaused: false, messageAr: null, messageEn: null }, features: Partial<S['FeatureFlagsResponseDto']> = {}): S['ClientSettingsResponseDto'] => ({
  deliveryWindow: { start: '16:00', end: '18:00' },
  bookingHorizonDays: 14,
  minOrderHalalas: 10000,
  deliveryFeeHalalas: 1500,
  codEnabled: true,
  codMaxOrderHalalas: 150000,
  paused,
  features: { wallet: false, complaints: false, charity: false, loyalty: false, campaigns: false, staffRoles: false, vendorStories: false, cancellation: false, ratings: false, finance: false, content: false, occasions: false, kitchens: false, adha: false, feed: false, chat: false, visits: false, ...features },
  support: { whatsapp: null, phone: null },
});

export const VENDOR_ID = '6f1c1b1e-1111-4111-8111-000000000001';
export const capacity = (over: Partial<S['VendorCapacityResponseDto']> = {}): S['VendorCapacityResponseDto'] => ({
  vendorId: VENDOR_ID,
  ordersPerDay: null,
  carcassesPerDay: null, vendorOrdersPerDay: null,
  days: [],
  ...over,
});

export const vendor = (over: Partial<S['AdminVendorResponseDto']> = {}): S['AdminVendorResponseDto'] => ({
  id: VENDOR_ID,
  name: { ar: 'مجازر الفلاح', en: 'Al Falah Butchery' },
  description: { ar: null, en: null },
  logoUrl: null,
  coverUrl: null,
  city: 'الرياض',
  commissionBasisPoints: 1250,
  commercialRegistrationNumber: '1010101010',
  vatNumber: null,
  contactPhone: '+966500000002',
  contactEmail: null,
  ibanMasked: null,
  accountHolderName: null,
  location: { latitude: 24.71, longitude: 46.67 },
  createdAt: '2026-11-01T08:00:00.000Z',
  isPlatform: false,
  status: 'active',
  suspendedAt: null,
  suspensionReason: null,
  applicationId: null,
  ...over,
});

const orderVendor: S['OrderVendorResponseDto'] = { id: VENDOR_ID, name: { ar: 'مجازر الفلاح', en: 'Al Falah Butchery' }, phone: '+966500000002', location: { latitude: 24.71, longitude: 46.67 }, city: 'الرياض' };

export const ORDER_ID = '0a0a0a0a-2222-4222-8222-000000000001';
export const summary = (over: Partial<S['OrderSummaryResponseDto']> = {}): S['OrderSummaryResponseDto'] => ({
  id: ORDER_ID,
  number: 'JZ-261123-0001',
  status: 'new',
  orderType: 'ready_meat',
  fulfilment: 'delivery',
  fulfilmentDate: riyadh(1),
  vendor: orderVendor,
  customer: { id: '0b0b0b0b-3333-4333-8333-000000000001', name: 'سعد العتيبي', phone: '+966551234567' },
  paymentMethod: 'cod',
  totalHalalas: 19300,
  createdAt: '2026-11-23T07:00:00.000Z',
  ...over,
});

export const order = (over: Partial<S['OrderResponseDto']> = {}): S['OrderResponseDto'] => ({
  ...summary(),
  items: [
    {
      id: '0c0c0c0c-4444-4444-8444-000000000001',
      productId: '0d0d0d0d-5555-4555-8555-000000000001',
      name: { ar: 'ريب آي بقري طازج', en: 'Fresh beef ribeye' },
      imageUrl: null,
      size: { id: '0e0e0e0e-6666-4666-8666-000000000001', approxWeightGrams: 500, tag: null },
      cutting: { id: '0f0f0f0f-7777-4777-8777-000000000001', name: { ar: 'ستيك', en: 'Steak' } },
      packaging: 'vacuum',
      exclusions: [{ id: '10101010-8888-4888-8888-000000000001', name: { ar: 'الدهن', en: 'Fat' } }],
      cook: null,
      notes: null,
      quantity: 2,
      unitPriceHalalas: 8900,
      totalHalalas: 17800,
    },
  ],
  address: {
    label: 'المنزل',
    location: { latitude: 24.8125, longitude: 46.6114 },
    city: 'الرياض',
    district: 'حي الملقا',
    street: 'شارع أنس بن مالك',
    building: '12',
    shortNationalAddress: null,
    driverInstructions: 'البوابة الثانية',
  },
  pickupPoint: null,
  window: { start: '16:00', end: '18:00' },
  subtotalHalalas: 17800,
  discountHalalas: 0,
  pointsDiscountHalalas: 0,
  deliveryFeeHalalas: 1500,
  vatHalalas: 2517,
  couponCode: null,
  notes: null,
  cancelReason: null,
  expiresAt: null,
  payment: { method: 'cod', status: null, paymentId: null, walletHalalas: 0, walletRestoredHalalas: 0, walletPaidHalalas: 0, cardOrCashPaidHalalas: 0, walletGivenBackHalalas: 0, cardLast4: null },
  refunds: [],
  history: [{ from: null, to: 'new', actorType: 'customer', note: null, at: '2026-11-23T07:00:00.000Z' }],
  allowedTransitions: ['confirmed', 'cancelled'],
  // The API's rule (#701): an admin can cancel until the order is delivered.
  canCancel: !['delivered', 'collected', 'returned', 'cancelled'].includes(over.status ?? 'new'),
  canComplain: false,
  courier: null,
  refundableHalalas: 0,
  refundableCardHalalas: 0,
  internalNote: null,
  timeline: [],
  occasionRequestId: null,
  serviceFeeHalalas: 0,
  paidHalalas: 0,
  cashToCollectHalalas: 19300,
  adha: null,
  ...over,
});

export const COUPON_ID = '20202020-9999-4999-8999-000000000001';
export const coupon = (over: Partial<S['CouponResponseDto']> = {}): S['CouponResponseDto'] => ({
  id: COUPON_ID,
  code: 'RAMADAN25',
  type: 'percent',
  value: 25,
  maxDiscountHalalas: 5000,
  minOrderHalalas: 10000,
  vendorIds: [],
  categoryIds: [],
  startsAt: '2026-11-20T21:00:00.000Z',
  endsAt: '2027-01-20T21:00:00.000Z',
  usageLimit: 500,
  perUserLimit: 1,
  isActive: true,
  status: 'active',
  usageCount: 132,
  createdAt: '2026-11-19T21:00:00.000Z',
  updatedAt: '2026-11-19T21:00:00.000Z',
  ...over,
});

/** GET /v1/vendor/profile: the vendor side nav's store card reads it on every vendor page. */
export const vendorProfile = (over: Partial<S['VendorProfileResponseDto']> = {}): S['VendorProfileResponseDto'] => ({
  id: VENDOR_ID,
  name: { ar: 'مجازر الفلاح', en: 'Al Falah Butchery' },
  description: { ar: null, en: null },
  logoUrl: null,
  coverUrl: null,
  city: 'الرياض',
  commissionBasisPoints: 1250,
  commercialRegistrationNumber: '1010101010',
  vatNumber: null,
  contactPhone: null,
  contactEmail: null,
  ibanMasked: null,
  accountHolderName: null,
  location: null,
  createdAt: '2026-10-12T09:00:00.000Z',
  ...over,
});

const commonOverview = (): Omit<S['VendorDashboardOverviewResponseDto'], 'waitingOrders' | 'products'> => ({
  range: '7d',
  orders: { today: 12, yesterday: 0, changePercent: null },
  revenue: { todayHalalas: 523050, yesterdayHalalas: 0, changePercent: null },
  averageOrderValue: { todayHalalas: 43588, yesterdayHalalas: null, changePercent: null },
  onTimeDelivery: { todayPercent: null, yesterdayPercent: null, changePoints: null },
  ordersPerDay: Array.from({ length: 7 }, (_, i) => ({ date: riyadh(i - 6), orders: i === 6 ? 12 : 0 })),
  todayByStatus: { delivered: 0, preparing: 9, onTheWay: 2, cancelled: 1 },
});
export const vendorOverview = (over: Partial<S['VendorDashboardOverviewResponseDto']> = {}): S['VendorDashboardOverviewResponseDto'] => ({
  ...commonOverview(),
  waitingOrders: { count: 1, firstDate: riyadh(1) },
  products: { total: 3, published: 2 },
  ...over,
});
export const adminOverview = (over: Partial<S['AdminDashboardOverviewResponseDto']> = {}): S['AdminDashboardOverviewResponseDto'] => ({
  ...commonOverview(),
  topVendors: [{ vendorId: VENDOR_ID, name: { ar: 'مجازر الفلاح', en: 'Al Falah Butchery' }, salesHalalas: 523050, orders: 12 }],
  attention: { openComplaints: null, lateShipments: 0, payoutsAwaitingApproval: null },
  ...over,
});

export const STORY_ID = '5a000000-0000-4000-8000-0000000000aa';
/** One story of GET /v1/admin/stories (stories.md). */
export const story = (over: Partial<S['StoryResponseDto']> = {}): S['StoryResponseDto'] => ({
  id: STORY_ID,
  mediaKind: 'photo',
  mediaUrl: null,
  durationMs: null,
  authorType: 'customer',
  authorName: 'خالد',
  caption: 'شوي الاستراحة',
  link: null,
  vendor: { id: VENDOR_ID, name: { ar: 'مجازر الفلاح', en: 'Al Falah Butchery' }, logoUrl: null },
  createdAt: '2026-11-30T09:15:00.000Z',
  publishedAt: null,
  expiresAt: null,
  status: 'pending',
  isExpired: false,
  orderId: null,
  orderNumber: null,
  rejectionReason: null,
  viewCount: 0,
  reviewedAt: null,
  ...over,
});

/** GET /v1/admin/me: the owner by default (every admin screen asks it for the menu and the route guard). */
export const adminMe = (over: Partial<components['schemas']['AdminMeResponseDto']> = {}): components['schemas']['AdminMeResponseDto'] => ({
  userId: '40404040-1111-4111-8111-000000000001', phone: '+966*******78', audience: 'admin', organisationId: null, sessionId: '40404040-2222-4222-8222-000000000001', isOwner: true, permissions: [], platformVendorId: null, ...over,
});

// Content (CMS-DSH-1): a banner, a pop-up and a page of GET /v1/admin/cms/*.
export const BANNER_ID = 'c1000000-0000-4000-8000-000000000001';
export const POPUP_ID = 'c4000000-0000-4000-8000-000000000001';
export const banner = (over: Partial<S['BannerResponseDto']> = {}): S['BannerResponseDto'] => ({
  id: BANNER_ID, imageArId: 'c2000000-0000-4000-8000-000000000001', imageEnId: 'c3000000-0000-4000-8000-000000000001', imageArUrl: null, imageEnUrl: null,
  phoneImageArId: null, phoneImageEnId: null, phoneImageArUrl: null, phoneImageEnUrl: null,
  link: { kind: 'occasions', id: null, url: null }, startsAt: null, endsAt: null, sortOrder: 0, isActive: true, isLive: true, createdAt: '2026-12-19T09:00:00.000Z', ...over,
});
export const popup = (over: Partial<S['PopupResponseDto']> = {}): S['PopupResponseDto'] => ({
  id: POPUP_ID, titleAr: 'خصم الطلب الأول', titleEn: 'First order discount', bodyAr: 'خصم 10% على طلبك الأول.', bodyEn: '10% off your first order.', imageId: null, imageUrl: null,
  link: null, frequency: 'once', audience: 'new', startsAt: null, endsAt: null, isActive: true, isLive: true, createdAt: '2026-12-19T09:00:00.000Z', ...over,
});
export const cmsPage = (over: Partial<S['PageResponseDto']> = {}): S['PageResponseDto'] => ({
  slug: 'terms', contentAr: '# الشروط\n\nنص.', contentEn: '# Terms\n\nText.', version: 3, updatedAt: '2026-12-18T09:00:00.000Z', ...over,
});
// Ratings (RAT-DSH-1): one rating of GET /v1/admin/ratings.
export const RATING_ID = '7a000000-0000-4000-8000-000000000001';
export const rating = (over: Partial<S['AdminRatingResponseDto']> = {}): S['AdminRatingResponseDto'] => ({
  id: RATING_ID, orderId: '7b000000-0000-4000-8000-000000000001', orderNumber: 'JZ-261218-0041', vendorId: VENDOR_ID, customerId: '7c000000-0000-4000-8000-000000000001',
  authorName: 'سعد العتيبي', orderStars: 1, vendorStars: 1, deliveryStars: 2, comment: 'تعليق مسيء', isHidden: false, hiddenReason: null, hiddenAt: null,
  createdAt: '2026-12-19T13:00:00.000Z', ...over,
});
// Finance (FIN-DSH-1): one store's balance, ledger line and payout, the summary and the store's earnings.
export const FIN_VENDOR_ID = '6b7c8d9e-0000-4000-8000-00000000000a';
export const PAYOUT_ID = '5e6f7a8b-0000-4000-8000-000000000318';
export const financeSummary = (over: Partial<S['FinanceSummaryResponseDto']> = {}): S['FinanceSummaryResponseDto'] => ({
  salesHalalas: 21264000, commissionHalalas: 2126400, previousSalesHalalas: 19508000, previousCommissionHalalas: 1950800, vendorDuesHalalas: 16831000, onHoldHalalas: 842000, ...over,
});
export const balance = (over: Partial<S['VendorBalanceResponseDto']> = {}): S['VendorBalanceResponseDto'] => ({
  vendorId: FIN_VENDOR_ID, vendorName: { ar: 'مجازر الفلاح', en: 'Al Falah Butchery' }, salesHalalas: 7432000, commissionHalalas: 743200, balanceHalalas: 5288000, status: 'ready', ...over,
});
export const entry = (over: Partial<S['LedgerEntryResponseDto']> = {}): S['LedgerEntryResponseDto'] => ({
  id: '1f2e3d4c-0000-4000-8000-000000000001', kind: 'sale', orderId: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b', orderNumber: 'JZ-261211-0042', reference: null,
  salesHalalas: 64000, commissionHalalas: -7680, netHalalas: 56320, balanceAfterHalalas: 486000, settled: false, createdAt: '2026-12-11T09:00:00.000Z', ...over,
});
export const payout = (over: Partial<S['PayoutResponseDto']> = {}): S['PayoutResponseDto'] => ({
  id: PAYOUT_ID, number: 'P-0318', vendorId: FIN_VENDOR_ID, vendorName: { ar: 'مجازر الفلاح', en: 'Al Falah Butchery' }, ibanLast4: '7741', amountHalalas: 486000, status: 'scheduled',
  periodStart: '2026-12-06', periodEnd: '2026-12-12', scheduledFor: '2026-12-17', transferRef: null, paidAt: null, paidBy: null, createdAt: '2026-12-13T09:00:00.000Z', ...over,
});
const totals = (sales: number, orders: number): S['EarningsTotalsResponseDto'] => ({ salesHalalas: sales, commissionHalalas: sales * 0.12, netHalalas: sales * 0.88, completedOrders: orders });
export const earnings = (over: Partial<S['VendorEarningsResponseDto']> = {}): S['VendorEarningsResponseDto'] => ({
  balanceHalalas: 486000, commissionBasisPoints: 1200, current: totals(1842000, 142), previous: totals(1700000, 130),
  nextPayout: { date: '2026-12-24', amountHalalas: 486000 }, payoutAccount: { accountName: 'مؤسسة النخبة للحوم', ibanLast4: '7741' }, payoutDay: 'thursday', ...over,
});
