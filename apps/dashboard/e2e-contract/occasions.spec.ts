import type { Page } from '@playwright/test';
import type { Schemas } from '../src/api/client';
// eslint-disable-next-line no-restricted-imports -- the contract's JSON, shared with the mock; a test is never in the build
import { COUNTS, EX_A, EX_A_REFUNDED, EX_B, EX_C_LINE, LIST_PAGE, PICKUP_POINT, SETTINGS_JSON } from '../src/features/occasions/contract.mock';
import { clientSettings, settings } from './fixtures';
import { error, expect, signInAs, test } from './stub';

// Occasion requests for the admin (#123) on the real build: GET /v1/admin/occasions, …/counts, …/{id}, POST …/{id}/quote
// and …/{id}/reject, GET/PUT …/settings. The replies are the contract's JSON (contract.mock.ts), typed by schema.d.ts.

type Detail = Schemas['AdminOccasionResponseDto'];
const ID = EX_B.id;
const DETAIL = `/v1/admin/occasions/${ID}`;
// §3, exactly.
const AR = { needs_quote: 'بانتظار التسعير', quoted: 'أُرسل العرض', accepted: 'قُبل العرض', deposit_paid: 'دُفع العربون', scheduled: 'مؤكد', fulfilled: 'تم التسليم', cancelled: 'ملغي', expired: 'انتهى العرض' };

/** Ex B before the quote (§4.4, §5.3: `quote` null, the estimate the total). */
const needsQuote: Detail = {
  ...EX_B, status: 'needs_quote', quote: null, quotedHalalas: null, totalHalalas: 1104000, vatHalalas: 144000, quoteExpiresAt: null,
  lines: EX_B.lines.map((l) => ({ ...l, unitPriceHalalas: 138000, totalHalalas: 1104000 })),
  breakdown: [{ kind: 'line', label: { ar: '8 × حري', en: '8 × Harri' }, amountHalalas: 1104000 }, { kind: 'vat', label: { ar: 'شامل ضريبة القيمة المضافة 15%', en: 'Includes 15% VAT' }, amountHalalas: 144000 }],
  depositPct: null, depositHalalas: null, balanceHalalas: null, paidHalalas: 0, balanceStatus: null, payments: [], allowedActions: ['quote', 'reject'], timeline: EX_B.timeline.slice(0, 1),
};
/** A customer detail as the admin reads it (§5.2). */
const adminOf = ({ refundOnCancelHalalas: _r, paymentMethods: _p, allowedActions: _a, ...o }: Schemas['OccasionResponseDto']): Detail => ({
  ...o, customer: { id: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a', name: 'أبو خالد', phone: '+966500000002' }, quote: o.quote && { ...o.quote, quotedBy: null }, allowedActions: [],
});

const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { occasions: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
});

test('the queue reads AdminOccasionPageResponseDto and the counts, with the §3 labels, and a tab sends `status`', async ({ page, api }) => {
  api.on('get', '/v1/admin/occasions', 200, LIST_PAGE);
  api.on('get', '/v1/admin/occasions/counts', 200, COUNTS);
  api.on('get', '/v1/admin/settings/operations', 200, settings());
  await page.goto('/admin/settings/operations');
  await nav(page).getByRole('link', { name: 'المناسبات' }).click();
  const row = page.getByRole('row').filter({ hasText: 'OC-1043' });
  for (const text of [AR.needs_quote, 'خالد', 'زواج', 'الرياض', '11,040.00 ر.س', 'الأربعاء']) await expect(row).toContainText(text);
  for (const [status, label] of Object.entries(AR)) await expect(page.getByRole('tab', { name: label })).toContainText(String(COUNTS[status as keyof typeof AR]));
  await expect(page.getByRole('tab', { name: 'متأخر السداد' })).toContainText('1');
  expect(api.callsTo('get', '/v1/admin/occasions')[0]?.query.toString()).toBe('');

  await page.getByRole('tab', { name: AR.quoted }).click();
  await expect.poll(() => api.callsTo('get', '/v1/admin/occasions').at(-1)?.query.toString()).toBe('status=quoted');
  await page.getByRole('tab', { name: 'متأخر السداد' }).click();
  await expect.poll(() => api.callsTo('get', '/v1/admin/occasions').at(-1)?.query.toString()).toBe('balanceOverdue=true');
});

test('the detail renders the contract: city, cook dish and exclusions, the pickup point, paidHalalas, balanceStatus and the refunds', async ({ page, api }) => {
  const paid = adminOf(EX_A);
  // QA F-8: a size without a tag starts with its weight, no «—».
  const refunded: Detail = { ...adminOf({ ...EX_A, ...EX_A_REFUNDED }), id: '1d9a63e8-7ca4-40d5-8b6c-8d9eafb0c1d5', number: 'OC-1040', lines: [{ ...EX_C_LINE, size: { ...EX_C_LINE.size, tag: null } }] };
  const pickup: Detail = { ...EX_B, id: '0c8e52d7-6b93-4fc4-9a5b-7c8d9eafb0c4', number: 'OC-1048', fulfilment: 'pickup', address: null, city: null, pickupPoint: PICKUP_POINT };
  const byId = Object.fromEntries([paid, refunded, pickup].map((o) => [o.id, o]));
  api.on('get', '/v1/admin/occasions/{id}', 200, ({ path }) => byId[path.split('/').at(-1)!]!);

  await page.goto(`/admin/occasions/${paid.id}`);
  const main = page.getByRole('main');
  const payment = page.getByRole('region', { name: 'حالة الدفع' });
  await expect(main).toContainText('الرياض، الياسمين، شارع 12');
  await expect(main.getByRole('definition').filter({ hasText: /^الرياض$/ })).toBeVisible(); // `city`
  await expect(payment).toContainText('المدفوع907.50 ر.س');
  await expect(payment).toContainText('حالة المتبقيمستحق');
  await expect(page.getByRole('region', { name: 'المبالغ المستردة' })).toHaveCount(0); // `refunds: []`

  await expect(main).toContainText('وسط · 18 كجم تقريبًا');

  await page.goto(`/admin/occasions/${refunded.id}`);
  await expect(main).toContainText('ماعز');
  await expect(main.getByText('12 كجم تقريبًا', { exact: true })).toBeVisible();
  await expect(main.getByText(/— · 12 كجم/)).toHaveCount(0);
  await expect(main).toContainText('بدون: بدون رأس');
  await expect(main).toContainText('الطبخ: مندي (+60.00 ر.س للذبيحة)');
  await expect(payment).toContainText('المدفوع0.00 ر.س');
  await expect(payment).toContainText('حالة المتبقيمسترد');
  const refunds = page.getByRole('region', { name: 'المبالغ المستردة' });
  await expect(refunds.getByRole('term')).toHaveText(['2,117.50 ر.س · إلى وسيلة الدفع', '907.50 ر.س · إلى وسيلة الدفع']);
  await expect(refunds.getByText('قيد التنفيذ')).toHaveCount(2);
  await expect(refunds).not.toContainText('2027-01-06'); // the date formatted, never ISO

  await page.goto(`/admin/occasions/${pickup.id}`);
  await expect(main).toContainText('استلام من المتجر');
  await expect(main).toContainText('جزلة - فرع الملقا · الرياض، الملقا، طريق أنس بن مالك');
  await expect(main.getByText('العنوان', { exact: true })).toHaveCount(0);
});

test('a quote sends exactly QuoteOccasionDto and shows the answer without another GET', async ({ page, api }) => {
  api.on('get', '/v1/admin/occasions/{id}', 200, needsQuote);
  api.on('post', '/v1/admin/occasions/{id}/quote', 200, EX_B);
  await page.goto(`/admin/occasions/${ID}`);
  await expect(page.getByText(AR.needs_quote).first()).toBeVisible();
  await page.getByLabel(/سعر الذبيحة/).fill('1180');
  await page.getByLabel(/الخدمات/).fill('495.67');
  await page.getByLabel(/التوصيل/).fill('50');
  await page.getByLabel(/ملاحظة/).fill('  شامل الذبح والتقطيع ');
  await page.getByRole('button', { name: 'إرسال العرض للعميل' }).click();

  await expect(page.getByText(AR.quoted).first()).toBeVisible();
  const main = page.getByRole('main');
  await expect(main).toContainText('9,985.67 ر.س');
  await expect(main).toContainText('1,302.48 ر.س');
  await expect(main).toContainText('سارة');
  await expect(page.getByRole('button', { name: 'إرسال العرض للعميل' })).toHaveCount(0);
  expect(api.callsTo('post', `${DETAIL}/quote`).map((c) => c.body)).toEqual([{ carcassUnitHalalas: 118000, servicesHalalas: 49567, deliveryHalalas: 5000, note: 'شامل الذبح والتقطيع' }]);
  expect(api.callsTo('get', DETAIL)).toHaveLength(1);
});

test('a 409 QUOTE_NOT_ALLOWED re-reads the detail', async ({ page, api }) => {
  let reads = 0;
  api.on('get', '/v1/admin/occasions/{id}', 200, () => (reads++ ? EX_B : needsQuote));
  api.on('post', '/v1/admin/occasions/{id}/quote', 409, error('QUOTE_NOT_ALLOWED', { status: 'quoted', action: 'quote' }));
  await page.goto(`/admin/occasions/${ID}`);
  await page.getByLabel(/سعر الذبيحة/).fill('1180');
  await page.getByRole('button', { name: 'إرسال العرض للعميل' }).click();
  await expect(page.getByRole('status').getByText('تغيّرت حالة الطلب، فحدّثنا الصفحة.').last()).toBeVisible();
  await expect(page.getByText(AR.quoted).first()).toBeVisible();
  expect(api.callsTo('get', DETAIL)).toHaveLength(2);
});

test('a rejection sends ReasonDto and shows the cancelled answer', async ({ page, api }) => {
  api.on('get', '/v1/admin/occasions/{id}', 200, EX_B);
  api.on('post', '/v1/admin/occasions/{id}/reject', 200, { ...EX_B, status: 'cancelled', allowedActions: [], cancelledBy: 'admin', cancelReason: 'لا يتوفر العدد في هذا التاريخ', timeline: [...EX_B.timeline, { kind: 'rejected', at: '2027-01-04T10:00:00.000Z', actor: { type: 'admin', name: 'سارة' }, note: 'لا يتوفر العدد في هذا التاريخ' }] });
  await page.goto(`/admin/occasions/${ID}`);
  await page.getByRole('button', { name: 'رفض الطلب' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('سبب الرفض').fill('لا يتوفر العدد في هذا التاريخ');
  await dialog.getByRole('button', { name: 'رفض الطلب' }).click();
  await expect(page.getByRole('main')).toContainText('رُفض الطلب: لا يتوفر العدد في هذا التاريخ');
  await expect(page.getByRole('button', { name: 'رفض الطلب' })).toHaveCount(0);
  expect(api.callsTo('post', `${DETAIL}/reject`).map((c) => c.body)).toEqual([{ reason: 'لا يتوفر العدد في هذا التاريخ' }]);
  expect(api.callsTo('get', DETAIL)).toHaveLength(1);
});

test('a cancelled request with its cash balance never collected shows the balance «ملغي» and no due date (OCC-F5, N-3 `void`)', async ({ page, api }) => {
  const paid = adminOf(EX_A);
  const voided: Detail = {
    ...paid, status: 'cancelled', cancelledBy: 'admin', cancelReason: null, balanceStatus: 'void', balanceDueAt: '2026-12-30T21:00:00.000Z',
    payments: paid.payments.map((p) => (p.part === 'balance' ? { ...p, status: 'void', method: 'cod' } : p)),
  };
  api.on('get', '/v1/admin/occasions/{id}', 200, voided);
  await page.goto(`/admin/occasions/${voided.id}`);
  const payment = page.getByRole('region', { name: 'حالة الدفع' });
  await expect(payment).toContainText('المتبقي · 2,117.50 ر.سملغي');
  await expect(payment).toContainText('حالة المتبقيملغي');
  await expect(payment).not.toContainText('مستحق');
  await expect(payment).not.toContainText('موعد سداد المتبقي');
});

test('a paid request whose order the admin cancelled says «ألغى المشرف الطلب», not rejected (QA P-7)', async ({ page, api }) => {
  api.on('get', '/v1/admin/occasions/{id}', 200, { ...EX_B, status: 'cancelled', allowedActions: [], cancelledBy: 'admin', cancelReason: null, timeline: [...EX_B.timeline, { kind: 'cancelled', at: '2027-01-05T10:00:00.000Z', actor: { type: 'admin', name: 'سارة' }, note: null }] });
  await page.goto(`/admin/occasions/${ID}`);
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: 'ألغى المشرف الطلب.' })).toBeVisible();
  await expect(page.getByRole('main').getByText('رُفض الطلب', { exact: false })).toHaveCount(0);
});

test('a quote refused with a code the page has no text for says the API message', async ({ page, api }) => {
  api.on('get', '/v1/admin/occasions/{id}', 200, needsQuote);
  api.on('post', '/v1/admin/occasions/{id}/quote', 409, { ...error('OCCASION_PRODUCT_NOT_OFFERED'), message: 'هذا الطلب لا يُسعَّر كما هو، ارفضه.' });
  await page.goto(`/admin/occasions/${ID}`);
  await page.getByLabel(/سعر الذبيحة/).fill('1380');
  await page.getByRole('button', { name: 'إرسال العرض للعميل' }).click();
  await expect(page.getByRole('status').getByText('هذا الطلب لا يُسعَّر كما هو، ارفضه.').last()).toBeVisible();
  expect(api.callsTo('post', `${DETAIL}/quote`)).toHaveLength(1);
});

test('the settings read OccasionSettingsResponseDto and a save sends UpdateOccasionSettingsDto', async ({ page, api }) => {
  api.on('get', '/v1/admin/occasions/settings', 200, SETTINGS_JSON);
  api.on('put', '/v1/admin/occasions/settings', 200, ({ body }) => body);
  api.on('get', '/v1/admin/settings/operations', 200, settings());
  await page.goto('/admin/settings/occasions');
  await expect(page.getByLabel(/نسبة العربون/)).toHaveValue('30');
  await expect(page.getByLabel(/حد المراجعة: القيمة/)).toHaveValue('10000.00');
  await page.getByLabel(/نسبة العربون/).fill('25');
  await page.getByLabel(/صلاحية العرض/).fill('72');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByRole('status').getByText('حُفظت إعدادات المناسبات').last()).toBeVisible();
  expect(api.callsTo('put', '/v1/admin/occasions/settings').at(-1)?.body).toEqual({ ...SETTINGS_JSON, depositPct: 25, quoteValidityHours: 72 });
});

test('flag off: no nav item and no occasions call', async ({ page, api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/settings/operations', 200, settings());
  await page.goto('/admin/settings/operations');
  await expect(page.getByLabel('الحد الأقصى للطلبات يوميًا')).toHaveValue('40'); // the page has loaded
  await expect(nav(page).getByRole('link', { name: 'المناسبات' })).toHaveCount(0);
  expect(api.calls.filter((c) => c.path.startsWith('/v1/admin/occasions'))).toEqual([]);
});
