import { readFileSync } from 'node:fs';
import { balance, clientSettings, earnings, entry, FIN_VENDOR_ID, financeSummary, payout, PAYOUT_ID, vendorProfile } from './fixtures';
import { error, expect, signInAs, test } from './stub';
import { follow } from '../e2e/helpers';

// FIN-DSH-1 (#118) on the real build: GET /v1/admin/finance/{summary,balances,vendors/{id}/entries}, GET /v1/admin/payouts,
// POST …/{id}/mark-paid, GET /v1/admin/reports/{sales,vat,cod}, GET /v1/vendor/{earnings,earnings/entries,payouts}.
// Behind features.finance.

const riyadhToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());
const page1 = <T,>(items: T[]) => ({ items, nextCursor: null });

test.beforeEach(async ({ api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { finance: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 }); // the side nav badge
  api.on('get', '/v1/vendor/profile', 200, vendorProfile()); // the vendor side nav's store card
});

test('balances read the summary of this month and the balances; a row opens the ledger', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/finance/summary', 200, financeSummary());
  api.on('get', '/v1/admin/finance/balances', 200, page1([balance(), balance({ vendorId: '6b7c8d9e-0000-4000-8000-00000000000b', vendorName: { ar: 'أسواق الراعي', en: 'Al Rai' }, status: 'on_hold' })]));
  api.on('get', '/v1/admin/finance/vendors/{id}/entries', 200, page1([entry(), entry({ id: '1f2e3d4c-0000-4000-8000-000000000002', kind: 'refund', orderNumber: null, orderId: null, reference: 'C-2031', salesHalalas: -8900, commissionHalalas: 1068, netHalalas: -7832 })]));
  await page.goto('/admin/finance');

  await expect(page.getByRole('region', { name: 'مستحقات البائعين' })).toContainText('168,310.00');
  await expect(page.getByRole('region', { name: 'عمولة المنصة' })).toContainText('9%'); // 2,126,400 against 1,950,800
  const today = riyadhToday();
  expect(api.callsTo('get', '/v1/admin/finance/summary')[0]!.query.toString()).toBe(`from=${today.slice(0, 8)}01&to=${today}`);
  const table = page.getByRole('table', { name: 'الأرصدة' });
  await expect(table.getByRole('row').filter({ hasText: 'مجازر الفلاح' })).toContainText('52,880.00');
  await expect(table.getByRole('row').filter({ hasText: 'أسواق الراعي' })).toContainText('معلّق');

  await page.getByRole('group', { name: 'حالة الرصيد' }).getByRole('button', { name: 'جاهز للدفع' }).click();
  await expect.poll(() => api.callsTo('get', '/v1/admin/finance/balances').at(-1)?.query.toString()).toBe('status=ready');

  await follow(page, table.getByRole('row').filter({ hasText: 'مجازر الفلاح' }).getByRole('link'), /\/admin\/finance\/vendors\//);
  const ledger = page.getByRole('table', { name: 'حركات الرصيد' });
  await expect(ledger.getByRole('row').filter({ hasText: '#JZ-261211-0042' })).toContainText('قيد التسوية');
  await expect(ledger.getByRole('row').filter({ hasText: '#C-2031' })).toContainText('استرداد شكوى');
  expect(api.callsTo('get', `/v1/admin/finance/vendors/${FIN_VENDOR_ID}/entries`)).toHaveLength(1);
});

test('mark paid sends MarkPayoutPaidDto; PAYOUT_NOT_PAYABLE reloads the list', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/payouts', 200, page1([payout(), payout({ id: '5e6f7a8b-0000-4000-8000-000000000317', number: 'P-0317', status: 'paid', transferRef: 'TRF-0317', paidAt: '2026-12-10T09:00:00.000Z' })]));
  api.on('post', '/v1/admin/payouts/{id}/mark-paid', 409, error('PAYOUT_NOT_PAYABLE'));
  await page.goto('/admin/finance/payouts');
  const row = page.getByRole('row').filter({ hasText: '#P-0318' });
  await expect(row).toContainText('SA•• •••• •••• 7741');
  await expect(page.getByRole('row').filter({ hasText: '#P-0317' })).toContainText('تم التحويل');

  // The action sits in the status cell, not the 52px actions cell it overflowed (QA9 L-6).
  await expect(row.getByRole('cell').filter({ hasText: 'بانتظار الاعتماد' }).getByRole('button', { name: 'تسجيل تحويل الدفعة P-0318' })).toBeVisible();
  await row.getByRole('button', { name: 'تسجيل تحويل الدفعة P-0318' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('مرجع التحويل').fill('  TRF-778812 ');
  await dialog.getByRole('button', { name: 'تسجيل التحويل' }).click();
  await expect(page.getByRole('status').getByText('هذه الدفعة لم تعد بانتظار الاعتماد.')).toBeVisible();
  const sent = api.callsTo('post', `/v1/admin/payouts/${PAYOUT_ID}/mark-paid`)[0]!;
  expect(sent.body).toMatchObject({ transferRef: 'TRF-778812' });
  expect(Date.parse((sent.body as { paidAt: string }).paidAt)).toBeLessThanOrEqual(Date.now());
  await expect.poll(() => api.callsTo('get', '/v1/admin/payouts').length).toBeGreaterThan(1);
});

test('reports read the last 7 days by day, and each export its report', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  const row = (key: string) => ({ key, vendorName: null, orders: 3, salesHalalas: 120000, commissionHalalas: 14400 });
  api.on('get', '/v1/admin/reports/sales', 200, ({ query }) => {
    const days = query.get('groupBy') === 'day' ? Array.from({ length: 7 }, (_, i) => row(`2026-12-${13 + i}`)) : [{ ...row(FIN_VENDOR_ID), vendorName: { ar: 'مجازر الفلاح', en: 'Al Falah' } }];
    return { rows: days, total: row('total') };
  });
  api.on('get', '/v1/admin/reports/vat', 200, { rows: [], orders: 0, visitEarnings: 0, visitTotalHalalas: 0, visitVatHalalas: 0, totalHalalas: 0, vatHalalas: 0, refundedHalalas: 0, refundedVatHalalas: 0, netVatHalalas: 0 });
  api.on('get', '/v1/admin/reports/cod', 200, { shipments: 2, collectedHalalas: 50000, settledHalalas: 30000, pendingHalalas: 20000 });
  await page.goto('/admin/finance/reports');
  await expect(page.getByRole('region', { name: 'المبيعات الأسبوعية (ألف ر.س)' }).getByRole('listitem')).toHaveCount(7);
  expect(api.callsTo('get', '/v1/admin/reports/sales')[0]!.query.get('groupBy')).toBe('day');

  const exp = page.getByRole('region', { name: 'تصدير تقرير' });
  for (const name of ['تقرير العمولات', 'تقرير ضريبة القيمة المضافة', 'تقرير الدفع عند الاستلام']) {
    const download = page.waitForEvent('download');
    await exp.getByRole('button', { name }).click();
    await download;
  }
  expect(api.callsTo('get', '/v1/admin/reports/sales').at(-1)!.query.get('groupBy')).toBe('vendor');
  expect(api.callsTo('get', '/v1/admin/reports/vat')).toHaveLength(1);
  expect(api.callsTo('get', '/v1/admin/reports/cod')).toHaveLength(1);
});

test('the VAT export nets refunds out: a day refunded in full owes 0, and the total is the net (QA R-U-5)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/reports/sales', 200, { rows: [], total: { key: 'total', vendorName: null, orders: 0, salesHalalas: 0, commissionHalalas: 0 } });
  const day = (date: string, refunded: boolean) => ({ date, orders: 1, visitEarnings: 0, visitTotalHalalas: 0, visitVatHalalas: 0, totalHalalas: 11500, vatHalalas: 1500, refundedHalalas: refunded ? 11500 : 0, refundedVatHalalas: refunded ? 1500 : 0, netVatHalalas: refunded ? 0 : 1500 });
  api.on('get', '/v1/admin/reports/vat', 200, { rows: [day('2026-12-14', true), day('2026-12-15', false)], orders: 2, visitEarnings: 0, visitTotalHalalas: 0, visitVatHalalas: 0, totalHalalas: 23000, vatHalalas: 3000, refundedHalalas: 11500, refundedVatHalalas: 1500, netVatHalalas: 1500 });
  await page.goto('/admin/finance/reports');
  const download = page.waitForEvent('download');
  await page.getByRole('region', { name: 'تصدير تقرير' }).getByRole('button', { name: 'تقرير ضريبة القيمة المضافة' }).click();
  const csv = readFileSync((await (await download).path())!, 'utf8').replace(/^\uFEFF/, '').replace(/"/g, '').trim().split(/\r?\n/);
  expect(csv[0]).toBe('اليوم,الطلبات,الإجمالي شامل الضريبة (ر.س),ضريبة القيمة المضافة (ر.س),المسترد (ر.س),ضريبة المسترد (ر.س),صافي الضريبة (ر.س)');
  expect(csv.slice(1)).toEqual(['2026-12-14,1,115.00,15.00,115.00,15.00,0.00', '2026-12-15,1,115.00,15.00,0.00,0.00,15.00', 'الإجمالي,2,230.00,30.00,115.00,15.00,15.00']);
});

test('PERMISSION_DENIED shows the finance-only state', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/finance/summary', 403, error('PERMISSION_DENIED'));
  api.on('get', '/v1/admin/finance/balances', 403, error('PERMISSION_DENIED'));
  await page.goto('/admin/finance');
  await expect(page.getByText('الصفحات المالية متاحة لدور المالية والإدارة العليا فقط.')).toBeVisible();
});

test('vendor earnings read the range, the next payout and the entries; payouts read the account', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/vendor/earnings', 200, earnings());
  api.on('get', '/v1/vendor/earnings/entries', 200, page1([entry()]));
  api.on('get', '/v1/vendor/payouts', 200, page1([payout({ periodEnd: riyadhToday() })]));
  await page.goto('/vendor/earnings');
  await expect(page.getByRole('region', { name: 'عمولة جزلة (12%)' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'طلبات مكتملة' })).toContainText('142');
  await expect(page.getByRole('region', { name: 'الدفعة القادمة' })).toContainText('4,860.00');
  await expect(page.getByRole('region', { name: 'الدفعة القادمة' })).toContainText('7741');
  await expect(page.getByRole('row').filter({ hasText: '#JZ-261211-0042' })).toContainText('-76.80');

  await page.getByRole('group', { name: 'الفترة' }).getByRole('button', { name: 'آخر 7 أيام' }).click();
  await expect.poll(() => api.callsTo('get', '/v1/vendor/earnings/entries').at(-1)?.query.get('from')).not.toBe(`${riyadhToday().slice(0, 8)}01`);

  await follow(page, page.getByRole('link', { name: 'عرض الدفعات' }), /\/vendor\/earnings\/payouts$/);
  await expect(page.getByRole('region', { name: 'حساب الدفعات' })).toContainText('مؤسسة النخبة للحوم');
  await expect(page.getByRole('row').filter({ hasText: '#P-0318' })).toContainText('مجدولة');
});

test('a store member without the finance permission sees the owner-only state', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/vendor/earnings', 403, error('FORBIDDEN'));
  api.on('get', '/v1/vendor/earnings/entries', 403, error('FORBIDDEN'));
  await page.goto('/vendor/earnings');
  await expect(page.getByText('الأرباح متاحة لمالك المتجر فقط')).toBeVisible();
  expect(api.callsTo('post', '/v1/public/auth/logout')).toHaveLength(0); // still signed in
});
