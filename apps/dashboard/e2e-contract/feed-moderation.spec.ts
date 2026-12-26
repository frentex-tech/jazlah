import type { Schemas } from '../src/api/client';
import { clientSettings } from './fixtures';
import { error, expect, signInAs, test } from './stub';

// #151 on the real build against #150's generated moderation routes (moderation.md §5.2–§5.5): the replies are the
// contract's JSON, and every body is asserted as the contract writes it. The /en case stays last (it sets NEXT_LOCALE).

type S = Schemas;
const ADMIN = { id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b', name: 'عبدالرحمن' };
const ALFALFA = { id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61', code: 'alfalfa', name: { ar: 'برسيم', en: 'Alfalfa' } };
const TYPES: S['AdminFeedTypesResponseDto'] = {
  items: [{ ...ALFALFA, sortOrder: 1, isHidden: false, activeListingsCount: 12, createdAt: '2026-12-26T00:01:00.000Z', updatedAt: '2026-12-26T00:01:00.000Z' }],
};

// §5.3 listings
const LISTING_ROW: S['AdminFeedListingResponseDto'] = {
  id: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21', type: ALFALFA, title: 'برسيم حجازي درجة أولى', description: 'برسيم نظيف محصود هذا الأسبوع، مكبوس ومحفوظ في مستودع مظلل.',
  quantity: 120, minOrderQuantity: 10, unit: 'bale', unitWeightKg: 20, priceHalalasPerUnit: 3800, pricePerKgHalalas: 190, city: 'الخرج',
  images: [{ mediaId: '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51', url: 'https://media.jazla-sa.com/feed/listing/9a1b2c3d.webp' }],
  deliveryAvailable: true, deliveryNotes: 'داخل الخرج والرياض', status: 'active', expiresAt: '2027-01-24T09:00:00.000Z',
  seller: { id: '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01', name: 'مؤسسة الواحة للأعلاف', city: 'الخرج', sellerSince: '2026-03-14T10:12:00.000Z', feedBanned: false },
  openReports: 1, removedAt: null, removedReasonCode: null, removedNote: null, createdAt: '2026-12-25T09:00:00.000Z', updatedAt: '2026-12-25T09:00:00.000Z',
};
const LISTING_COUNTS: S['AdminFeedListingCountsResponseDto'] = { reported: 14, published: 120, removedOrBanned: 9, active: 101, paused: 7, expired: 12, removed: 6 };
const LISTING: S['AdminFeedListingDetailResponseDto'] = { ...LISTING_ROW, seller: { ...LISTING_ROW.seller, phone: '+966501234567' }, removedBy: null, reports: [], allowedActions: ['remove'] };
const LISTING_REMOVED: S['AdminFeedListingDetailResponseDto'] = {
  ...LISTING, status: 'removed', openReports: 0, removedAt: '2026-12-27T07:00:00.000Z', removedReasonCode: 'misleading', removedNote: 'السعر لا يطابق الوصف', removedBy: ADMIN,
  reports: [{ id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f', number: 2041, targetType: 'listing', reason: 'fraud', status: 'actioned', createdAt: '2026-12-27T06:18:00.000Z' }],
  allowedActions: ['restore'], updatedAt: '2026-12-27T07:00:00.000Z',
};
const LISTING_PATH = `/v1/admin/feed/listings/${LISTING.id}`;

// §5.3 buy requests
const REQUEST_ROW: S['AdminFeedBuyRequestResponseDto'] = {
  id: 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01', type: ALFALFA, quantity: 5, unit: 'ton', unitWeightKg: null, budgetHalalasPerUnit: 185000, city: 'الرياض', neededBy: null,
  notes: 'برسيم حجازي نظيف، الاستلام من المزرعة', status: 'open', expiresAt: '2027-01-08T07:00:00.000Z', responsesCount: 3,
  owner: { id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b', name: 'منصور الحربي', phone: '+966500000002', feedBanned: false },
  openReports: 0, removedAt: null, removedReasonCode: null, removedNote: null, createdAt: '2026-12-25T07:00:00.000Z',
};
const REQUEST: S['AdminFeedBuyRequestDetailResponseDto'] = { ...REQUEST_ROW, removedBy: null, reports: [], allowedActions: ['remove'] };

// §5.4 reports
const REPORT_ROW: S['AdminFeedReportResponseDto'] = {
  id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f', number: 2041, status: 'open', targetType: 'conversation', reason: 'fraud',
  reporter: { id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b', name: 'سلطان القحطاني' },
  reportedUser: { id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'مؤسسة السهل للأعلاف', feedBanned: false },
  context: { type: 'feed_listing', id: '9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b', title: 'علف ماشية حلّاب' }, createdAt: '2026-11-11T06:18:00.000Z',
};
const REPORT_COUNTS: S['FeedReportCountsResponseDto'] = {
  conversation: { open: 6, in_review: 1, closed: 40 }, listing: { open: 3, in_review: 0, closed: 12 }, buy_request: { open: 0, in_review: 0, closed: 1 },
};
const REPORT: S['AdminFeedReportDetailResponseDto'] = {
  ...REPORT_ROW, status: 'in_review', targetId: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f', note: null, context: { ...REPORT_ROW.context, status: 'active' }, previousReports: 2,
  actions: [{ action: 'warn', note: null, at: '2026-11-11T07:00:00.000Z', by: ADMIN }], allowedActions: ['remove_content', 'ban', 'close'], closedAt: null,
};
const TRANSCRIPT: S['TranscriptPageResponseDto'] = {
  conversationId: REPORT.targetId,
  participants: [{ id: REPORT.reporter.id, name: 'سلطان القحطاني' }, { id: REPORT.reportedUser.id, name: 'مؤسسة السهل للأعلاف' }],
  items: [{ id: '8a9b0c1d-2e3f-4a5b-9c6d-7e8f9a0b1c2d', senderId: REPORT.reportedUser.id, type: 'text', body: 'السعر 148.00 ﷼ للكيس، حوّل عربونًا 500.00 ﷼ على الحساب قبل الشحن.', image: null, readAt: '2026-11-11T06:03:00.000Z', createdAt: '2026-11-11T06:02:00.000Z' }],
  nextCursor: null,
};
const REPORT_PATH = `/v1/admin/feed/reports/${REPORT.id}`;

// §5.2 seller applications
const APPLICATION: S['AdminSellerApplicationResponseDto'] = {
  id: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51', status: 'pending',
  applicant: { id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'سلطان القحطاني', phone: '+966500000001', isFeedSeller: false, feedBanned: false },
  businessName: 'مؤسسة الواحة للأعلاف', crNumber: '1010123456', city: 'الخرج', types: [ALFALFA], notes: null,
  document: { url: 'https://storage.jazla-sa.com/feed/seller-document/4b5c6d7e.jpg?X-Amz-Expires=300&X-Amz-Signature=x', expiresAt: '2026-12-26T09:05:00.000Z', contentType: 'image/jpeg' },
  createdAt: '2026-12-26T08:00:00.000Z', decidedAt: null, decidedBy: null, rejectionReasonCode: null, rejectionNote: null, allowedActions: ['approve', 'reject'],
};
const APPLICATION_PATH = `/v1/admin/feed/seller-applications/${APPLICATION.id}`;

// §5.5 bans
const BAN: S['FeedBanResponseDto'] = {
  id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091', name: 'مؤسسة السهل للأعلاف', phone: '+966500000001', isFeedSeller: true, feedBanned: true,
  feedBannedAt: '2026-11-11T07:10:00.000Z', feedBanReason: 'احتيال متكرر', bannedBy: ADMIN, reportId: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
};

const fail = (code: S['ErrorCode'], message: string, details?: S['ErrorResponseDto']['details']) => ({ ...error(code, details), message });

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { feed: true, chat: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/feed/types', 200, TYPES);
  api.on('get', '/v1/admin/feed/reports/counts', 200, REPORT_COUNTS); // the «البلاغات» tab's count (P4U-8), on every feed page
});

test('listings: each tab sends its query (reported / status / group), the search sends q', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/listings', 200, { items: [LISTING_ROW], nextCursor: null });
  api.on('get', '/v1/admin/feed/listings/counts', 200, LISTING_COUNTS);
  const last = () => api.callsTo('get', '/v1/admin/feed/listings').at(-1)?.query;
  await page.goto('/admin/feed/listings');
  await expect(page.getByRole('row').filter({ hasText: 'برسيم حجازي درجة أولى' })).toContainText('مؤسسة الواحة للأعلاف');
  await expect(page.getByRole('tab', { name: 'مُبلّغ عنها (14)' })).toBeVisible();
  expect(last()?.get('reported')).toBe('true');

  await page.getByRole('tab', { name: /منشورة/ }).click();
  await expect.poll(() => last()?.get('status')).toBe('active,paused,expired');
  expect(last()?.has('reported')).toBe(false);
  await page.getByRole('tab', { name: /مرفوضة وموقوفة/ }).click();
  await expect.poll(() => last()?.get('group')).toBe('removed_or_banned');

  await page.getByRole('main').getByRole('searchbox', { name: 'ابحث بعنوان الإعلان أو اسم البائع' }).fill('برسيم');
  await expect.poll(() => last()?.get('q')).toBe('برسيم');
  expect(last()?.get('group')).toBe('removed_or_banned');
});

test('listing: remove sends RemoveFeedPostDto {reasonCode, note}, restore posts with no body', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/listings/{id}', 200, LISTING);
  api.on('post', '/v1/admin/feed/listings/{id}/remove', 200, LISTING_REMOVED);
  api.on('post', '/v1/admin/feed/listings/{id}/restore', 200, LISTING);
  await page.goto(`/admin/feed/listings/${LISTING.id}`);
  await expect(page.getByRole('heading', { level: 1, name: 'برسيم حجازي درجة أولى' })).toBeVisible();
  await page.getByRole('button', { name: 'إزالة الإعلان' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('وسيصل السبب إلى مؤسسة الواحة للأعلاف.');
  await dialog.getByRole('button', { name: 'سعر أو وصف مضلل' }).click();
  await dialog.getByLabel('ملاحظة للبائع').fill('السعر لا يطابق الوصف');
  await dialog.getByRole('button', { name: 'إزالة الإعلان' }).click();
  await expect(dialog).toBeHidden();
  expect(api.callsTo('post', `${LISTING_PATH}/remove`).at(-1)?.body).toEqual({ reasonCode: 'misleading', note: 'السعر لا يطابق الوصف' });
  await expect(page.getByText('السعر لا يطابق الوصف')).toBeVisible();

  await page.getByRole('button', { name: 'استعادة الإعلان' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'استعادة الإعلان' }).click();
  await expect.poll(() => api.callsTo('post', `${LISTING_PATH}/restore`).length).toBe(1);
  // No requestBody in #952's openapi; the contract writes `{}` (reported to API-3).
  expect(api.callsTo('post', `${LISTING_PATH}/restore`)[0]!.body).toBeNull();
  await expect(page.getByRole('button', { name: 'إزالة الإعلان' })).toBeVisible();
});

test('listing: 409 LISTING_ACTION_NOT_ALLOWED shows the API message and re-reads the listing', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/listings/{id}', 200, LISTING);
  api.on('post', '/v1/admin/feed/listings/{id}/remove', 409, fail('LISTING_ACTION_NOT_ALLOWED', 'هذا الإجراء غير متاح لهذا الإعلان', { status: 'removed', action: 'remove' }));
  await page.goto(`/admin/feed/listings/${LISTING.id}`);
  await page.getByRole('button', { name: 'إزالة الإعلان' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'احتيال' }).click();
  api.on('get', '/v1/admin/feed/listings/{id}', 200, LISTING_REMOVED);
  await dialog.getByRole('button', { name: 'إزالة الإعلان' }).click();
  await expect(page.getByText('هذا الإجراء غير متاح لهذا الإعلان').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'استعادة الإعلان' })).toBeVisible();
});

test('buy requests: the list and the detail build «مطلوب 5 أطنان برسيم»; a null owner phone reads «غير مضاف»', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/buy-requests', 200, { items: [REQUEST_ROW], nextCursor: null });
  api.on('get', '/v1/admin/feed/buy-requests/counts', 200, { reported: 1, open: 34, closed: 10, expired: 6, removed: 2 });
  api.on('get', '/v1/admin/feed/buy-requests/{id}', 200, { ...REQUEST, owner: { ...REQUEST.owner, phone: null } });
  await page.goto('/admin/feed/buy-requests');
  await expect(page.getByRole('row').filter({ hasText: 'مطلوب 5 أطنان برسيم' })).toContainText('منصور الحربي');
  expect(api.callsTo('get', '/v1/admin/feed/buy-requests').at(-1)?.query.get('reported')).toBe('true');
  await page.goto(`/admin/feed/buy-requests/${REQUEST.id}`);
  await expect(page.getByRole('heading', { level: 1, name: 'مطلوب 5 أطنان برسيم' })).toBeVisible();
  await expect(page.getByText('غير مضاف')).toBeVisible();
  await expect(page.getByText('null')).toHaveCount(0);
});

test('reports: the list sends targetType=conversation&status=open', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/reports', 200, { items: [REPORT_ROW], nextCursor: null });
  api.on('get', '/v1/admin/feed/reports/counts', 200, REPORT_COUNTS);
  await page.goto('/admin/feed/reports');
  await expect(page.getByRole('row').filter({ hasText: 'علف ماشية حلّاب' })).toContainText('سلطان القحطاني');
  const q = api.callsTo('get', '/v1/admin/feed/reports').at(-1)?.query;
  expect(q?.get('targetType')).toBe('conversation');
  expect(q?.get('status')).toBe('open');
  // P4U-8: the feed tab counts the open conversation reports.
  await expect(page.getByRole('navigation', { name: 'صفحات سوق الأعلاف' }).getByRole('link', { name: `البلاغات (${REPORT_COUNTS.conversation.open})` })).toBeVisible();
});

test('report: the transcript is read once; ban sends {action, note}, remove_content sends {action, reasonCode, note: null}', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/reports/{id}', 200, REPORT);
  api.on('get', '/v1/admin/feed/reports/counts', 200, REPORT_COUNTS); // after {id}: the stub tries the newest route first
  api.on('get', '/v1/admin/feed/reports/{id}/transcript', 200, TRANSCRIPT);
  api.on('post', '/v1/admin/feed/reports/{id}/actions', 200, ({ body }): S['AdminFeedReportDetailResponseDto'] =>
    body.action === 'ban'
      ? { ...REPORT, reportedUser: { ...REPORT.reportedUser, feedBanned: true }, allowedActions: ['remove_content', 'close'] }
      : { ...REPORT, context: { ...REPORT.context, status: 'removed' }, allowedActions: ['close'] });
  await page.goto(`/admin/feed/reports/${REPORT.id}`);
  await expect(page.getByText(TRANSCRIPT.items[0]!.body!)).toBeVisible();

  await page.getByRole('button', { name: 'إيقاف المستخدم' }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('سبب الإيقاف').fill('احتيال متكرر');
  await dialog.getByRole('button', { name: 'إيقاف المستخدم' }).click();
  await expect(dialog).toBeHidden();
  expect(api.callsTo('post', `${REPORT_PATH}/actions`).at(-1)?.body).toEqual({ action: 'ban', note: 'احتيال متكرر' });

  await page.getByRole('button', { name: 'إزالة الإعلان' }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'احتيال' }).click();
  await dialog.getByRole('button', { name: 'إزالة الإعلان' }).click();
  await expect(dialog).toBeHidden();
  expect(api.callsTo('post', `${REPORT_PATH}/actions`).at(-1)?.body).toEqual({ action: 'remove_content', reasonCode: 'fraud', note: null });
  await expect(page.getByText('الإعلان محذوف').first()).toBeVisible();
  expect(api.callsTo('get', `${REPORT_PATH}/transcript`)).toHaveLength(1); // each read is an audit row
});

test('report: chat off → the transcript answers 404 FEATURE_DISABLED {feature: chat} and the page says so', async ({ page, api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { feed: true, chat: false }));
  api.on('get', '/v1/admin/feed/reports/{id}', 200, REPORT);
  api.on('get', '/v1/admin/feed/reports/counts', 200, REPORT_COUNTS); // after {id}: the stub tries the newest route first
  api.on('get', '/v1/admin/feed/reports/{id}/transcript', 404, fail('FEATURE_DISABLED', 'هالخدمة غير متاحة حاليًا', { feature: 'chat' }));
  await page.goto(`/admin/feed/reports/${REPORT.id}`);
  await expect(page.getByText('المحادثات متوقفة، لا يمكن عرض النص الآن.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'إيقاف المستخدم' })).toBeVisible();
});

test('seller application: approve posts with no body (none in the openapi)', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/seller-applications/{id}', 200, APPLICATION);
  api.on('post', '/v1/admin/feed/seller-applications/{id}/approve', 200, { ...APPLICATION, status: 'approved', applicant: { ...APPLICATION.applicant, isFeedSeller: true }, decidedAt: '2026-12-26T11:00:00.000Z', decidedBy: ADMIN, allowedActions: [] });
  await page.goto(`/admin/feed/sellers/${APPLICATION.id}`);
  await page.getByRole('button', { name: 'قبول البائع' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'قبول البائع' }).click();
  await expect.poll(() => api.callsTo('post', `${APPLICATION_PATH}/approve`).length).toBe(1);
  expect(api.callsTo('post', `${APPLICATION_PATH}/approve`)[0]!.body).toBeNull();
  await expect(page.getByRole('button', { name: 'قبول البائع' })).toHaveCount(0);
});

test('seller application: reject sends RejectSellerApplicationDto {reasonCode: other, note}', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/seller-applications/{id}', 200, APPLICATION);
  api.on('post', '/v1/admin/feed/seller-applications/{id}/reject', 200, {
    ...APPLICATION, status: 'rejected', document: null, decidedAt: '2026-12-26T11:00:00.000Z', decidedBy: ADMIN, rejectionReasonCode: 'other', rejectionNote: 'النشاط خارج المنطقة', allowedActions: [],
  });
  await page.goto(`/admin/feed/sellers/${APPLICATION.id}`);
  await page.getByRole('button', { name: 'رفض الطلب' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'سبب آخر' }).click();
  await dialog.getByLabel('ملاحظة للمتقدّم').fill('النشاط خارج المنطقة');
  await dialog.getByRole('button', { name: 'رفض الطلب' }).click();
  await expect(dialog).toBeHidden();
  expect(api.callsTo('post', `${APPLICATION_PATH}/reject`).at(-1)?.body).toEqual({ reasonCode: 'other', note: 'النشاط خارج المنطقة' });
});

test('banned users: the list reads FeedBanPageResponseDto, unban posts with no body', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/banned-users', 200, { items: [BAN], nextCursor: null });
  api.on('post', '/v1/admin/feed/users/{id}/unban', 200, { ...BAN, feedBanned: false, feedBannedAt: null, feedBanReason: null, bannedBy: null, reportId: null });
  await page.goto('/admin/feed/banned');
  await expect(page.getByRole('row').filter({ hasText: 'مؤسسة السهل للأعلاف' })).toContainText('احتيال متكرر');
  await page.getByRole('button', { name: 'رفع الإيقاف عن مؤسسة السهل للأعلاف' }).click();
  api.on('get', '/v1/admin/feed/banned-users', 200, { items: [], nextCursor: null });
  await page.getByRole('dialog').getByRole('button', { name: 'رفع الإيقاف' }).click();
  await expect.poll(() => api.callsTo('post', `/v1/admin/feed/users/${BAN.id}/unban`).length).toBe(1);
  expect(api.callsTo('post', `/v1/admin/feed/users/${BAN.id}/unban`)[0]!.body).toBeNull();
});

test('feed off: listings are not found and never asked for; the types still open', async ({ page, api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  await page.goto('/admin/feed/listings');
  await expect(page.getByText('الصفحة غير موجودة').first()).toBeVisible();
  expect(api.callsTo('get', '/v1/admin/feed/listings')).toHaveLength(0);
  await page.goto('/admin/feed/types');
  await expect(page.getByRole('row').filter({ hasText: 'alfalfa' })).toBeVisible();
});

// Last: visiting /en sets NEXT_LOCALE for the rest of the context.
test('en: a seller with no name, city or phone reads «Jazlah seller» and «Not added», never null', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/listings/{id}', 200, { ...LISTING, seller: { ...LISTING.seller, name: null, city: null, sellerSince: null, phone: null } });
  await page.goto(`/en/admin/feed/listings/${LISTING.id}`);
  await expect(page.getByText('Jazlah seller').first()).toBeVisible();
  await expect(page.getByText('Not added').first()).toBeVisible();
  await expect(page.getByText('null')).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove listing' }).click();
  await expect(page.getByRole('dialog')).toContainText('its owner will get the reason'); // no name: no «Jazlah seller» in the body
});
