import type { Page } from '@playwright/test';
import { adminMe, clientSettings, coupon, COUPON_ID, vendor } from './fixtures';
import { error, expect, signInAs, test } from './stub';
import { pick, pickDate, fillDateTime } from '../e2e/pickers';

// CRT-DSH-1 (#63) on the real build: GET/POST /v1/admin/coupons, GET/PATCH …/{id}, GET …/{id}/usage.

const table = (page: Page) => page.getByRole('table', { name: 'الكوبونات' });
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text)).toBeVisible();
const riyadh = (days: number) => new Date(Date.now() + days * 86_400_000 + 3 * 3_600_000).toISOString().slice(0, 10);

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 }); // the side nav badge
  // The chips' options (QA G-5): the active stores, and the coupon's own by id.
  api.on('get', '/v1/admin/cms/link-targets', 200, (c) => ({ items: c.query.get('type') === 'store' ? [{ id: vendor().id, name: vendor().name, vendorName: null }] : [] }));
});

test('the list reads status and usage, and filters with the contract query', async ({ page, api }) => {
  api.on('get', '/v1/admin/coupons', 200, { items: [coupon(), coupon({ id: '20202020-9999-4999-8999-000000000002', code: 'OLD10', status: 'expired', usageLimit: null, usageCount: 7 })], nextCursor: null });
  await page.goto('/admin/marketing/coupons');
  const row = table(page).getByRole('row').filter({ hasText: 'RAMADAN25' });
  await expect(row).toContainText('نسبة مئوية · 25%');
  await expect(row).toContainText('فعّال');
  await expect(row).toContainText('132 / 500');
  await expect(table(page).getByRole('row').filter({ hasText: 'OLD10' })).toContainText('منتهي');

  await pick(page.getByLabel('حالة الكوبون'), 'expired');
  await page.getByRole('searchbox', { name: 'ابحث برمز الكوبون' }).fill('old');
  await expect.poll(() => api.callsTo('get', '/v1/admin/coupons').at(-1)?.query.toString()).toBe('status=expired&q=old');
});

test('create sends CreateCouponDto; COUPON_CODE_TAKEN lands on the code', async ({ page, api }) => {
  api.on('post', '/v1/admin/coupons', 409, error('COUPON_CODE_TAKEN'));
  await page.goto('/admin/marketing/coupons/new');
  await page.getByLabel('رمز الكوبون').fill('eid10');
  await pick(page.getByLabel('نوع الخصم'), 'fixed');
  await page.getByLabel('قيمة الخصم (ر.س)').fill('30');
  await fillDateTime(page, 'يبدأ في', `${riyadh(2)}T10:00`);
  await fillDateTime(page, 'ينتهي في', `${riyadh(30)}T23:59`);
  await page.getByLabel('الحد الأدنى للطلب (ر.س)').fill('150');
  await page.getByRole('button', { name: 'مجازر الفلاح' }).click();
  await page.getByRole('button', { name: 'إنشاء الكوبون' }).click();
  await expect(page.getByText('هذا الرمز مستخدم لكوبون آخر')).toBeVisible();
  expect(api.callsTo('post', '/v1/admin/coupons')[0]!.body).toEqual({
    code: 'EID10', type: 'fixed', value: 3000, maxDiscountHalalas: null, minOrderHalalas: 15000, vendorIds: [vendor().id], categoryIds: [],
    startsAt: new Date(`${riyadh(2)}T10:00:00+03:00`).toISOString(), endsAt: new Date(`${riyadh(30)}T23:59:00+03:00`).toISOString(),
    usageLimit: null, perUserLimit: 1, isActive: true,
  });

  api.on('post', '/v1/admin/coupons', 201, (c) => coupon({ ...c.body, id: COUPON_ID, status: 'scheduled', usageCount: 0 }));
  api.on('get', '/v1/admin/coupons/{id}', 200, coupon({ code: 'EID10', type: 'fixed', value: 3000 }));
  api.on('get', '/v1/admin/coupons/{id}/usage', 200, { uses: 0, distinctCustomers: 0, totalDiscountHalalas: 0 });
  await page.getByLabel('رمز الكوبون').fill('eid11');
  await page.getByRole('button', { name: 'إنشاء الكوبون' }).click();
  await toast(page, 'تم إنشاء الكوبون EID11');
});

test('edit sends only a PATCH; usage reads distinctCustomers; deactivate sends isActive alone', async ({ page, api }) => {
  api.on('get', '/v1/admin/coupons/{id}', 200, coupon());
  api.on('get', '/v1/admin/coupons/{id}/usage', 200, { uses: 132, distinctCustomers: 120, totalDiscountHalalas: 528000 });
  api.on('patch', '/v1/admin/coupons/{id}', 200, (c) => coupon(c.body));
  await page.goto(`/admin/marketing/coupons/${COUPON_ID}`);
  const usage = page.locator('section').filter({ has: page.getByRole('heading', { name: 'الاستخدام' }) });
  await expect(usage).toContainText('132 / 500');
  await expect(usage).toContainText('120');
  await expect(usage).toContainText('5,280.00 ر.س');

  await page.getByLabel('نسبة الخصم (%)').fill('30');
  await page.getByRole('button', { name: 'حفظ التغييرات' }).click();
  await toast(page, 'تم حفظ الكوبون RAMADAN25');
  const edit = api.callsTo('patch', `/v1/admin/coupons/${COUPON_ID}`)[0]!.body as Record<string, unknown>;
  expect(edit.value).toBe(30);
  expect(edit).not.toHaveProperty('startsAt'); // dates not touched are left out
  expect(edit).not.toHaveProperty('firstOrderOnly');

  await page.getByRole('button', { name: 'إيقاف الكوبون' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'إيقاف' }).click();
  await toast(page, 'تم إيقاف الكوبون RAMADAN25');
  expect(api.callsTo('patch', `/v1/admin/coupons/${COUPON_ID}`)[1]!.body).toEqual({ isActive: false });
});

test('VALIDATION_FAILED fixedHasNoCap lands on the max discount field of a fixed coupon', async ({ page, api }) => {
  api.on('post', '/v1/admin/coupons', 400, error('VALIDATION_FAILED', [{ field: 'maxDiscountHalalas', constraints: ['fixedHasNoCap'] }]));
  await page.goto('/admin/marketing/coupons/new');
  await page.getByLabel('رمز الكوبون').fill('fix30');
  await pick(page.getByLabel('نوع الخصم'), 'fixed');
  await expect(page.getByLabel('أقصى خصم (ر.س)')).toHaveCount(0); // no cap on a fixed coupon
  await page.getByLabel('قيمة الخصم (ر.س)').fill('30');
  // Dates picked without a time (#1139): a start from 00:00, an end until 23:59 of its day, Riyadh.
  await pickDate(page.getByLabel('يبدأ في', { exact: true }), riyadh(2));
  await pickDate(page.getByLabel('ينتهي في', { exact: true }), riyadh(30));
  await expect(page.getByLabel('الوقت: يبدأ في')).toHaveValue('00:00');
  await expect(page.getByLabel('الوقت: ينتهي في')).toHaveValue('23:59');
  await page.getByRole('button', { name: 'إنشاء الكوبون' }).click();
  await toast(page, 'راجع الحقول المظللة');
  await expect(page.getByLabel('أقصى خصم (ر.س)')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('الكوبون الثابت لا يقبل حدًا أقصى للخصم')).toBeVisible();
  expect(api.callsTo('post', '/v1/admin/coupons')[0]!.body).toMatchObject({
    type: 'fixed', maxDiscountHalalas: null,
    startsAt: new Date(`${riyadh(2)}T00:00:00+03:00`).toISOString(), endsAt: new Date(`${riyadh(30)}T23:59:00+03:00`).toISOString(),
  });
});

test('marketing-only staff get the stores and categories, and a saved suspended store is named (QA G-5)', async ({ page, api }) => {
  const SUSPENDED = '6f1c1b1e-1111-4111-8111-000000000009';
  api.on('get', '/v1/admin/me', 200, adminMe({ isOwner: false, permissions: ['marketing'] }));
  api.on('get', '/v1/admin/coupons/{id}', 200, coupon({ vendorIds: [SUSPENDED] }));
  api.on('get', '/v1/admin/coupons/{id}/usage', 200, { uses: 0, distinctCustomers: 0, totalDiscountHalalas: 0 });
  api.on('get', '/v1/admin/cms/link-targets', 200, (c) => {
    const type = c.query.get('type');
    if (c.query.get('ids')) return { items: type === 'store' ? [{ id: SUSPENDED, name: { ar: 'ملحمة موقوفة', en: 'Paused butcher' }, vendorName: null }] : [] };
    return { items: type === 'store' ? [{ id: vendor().id, name: vendor().name, vendorName: null }] : [{ id: 'ca000000-0000-4000-8000-000000000001', name: { ar: 'الأغنام', en: 'Sheep' }, vendorName: null }] };
  });
  await page.goto(`/admin/marketing/coupons/${COUPON_ID}`);
  await expect(page.getByRole('button', { name: 'مجازر الفلاح' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'الأغنام' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'ملحمة موقوفة' })).toHaveAttribute('aria-pressed', 'true');
  expect(api.callsTo('get', '/v1/admin/cms/link-targets').find((c) => c.query.get('ids'))!.query.get('ids')).toBe(SUSPENDED);

  // A store past the first 20 is found by name on the server; once picked it stays listed when the search changes.
  const LATE = '6f1c1b1e-1111-4111-8111-000000000021';
  api.on('get', '/v1/admin/cms/link-targets', 200, (c) => ({
    items: c.query.get('ids') ? [] : c.query.get('q') === 'الواحة' ? [{ id: LATE, name: { ar: 'ملحمة الواحة', en: 'Oasis butcher' }, vendorName: null }] : [],
  }));
  await page.getByRole('searchbox', { name: 'ابحث في المتاجر' }).fill(' الواحة ');
  await expect.poll(() => api.callsTo('get', '/v1/admin/cms/link-targets').at(-1)?.query.get('q')).toBe('الواحة');
  await page.getByRole('button', { name: 'ملحمة الواحة' }).click();
  await expect(page.getByRole('button', { name: 'ملحمة الواحة' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('searchbox', { name: 'ابحث في المتاجر' }).fill('لا شيء');
  await expect.poll(() => api.callsTo('get', '/v1/admin/cms/link-targets').at(-1)?.query.get('q')).toBe('لا شيء');
  await expect(page.getByRole('button', { name: 'ملحمة الواحة' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'ملحمة موقوفة' })).toBeVisible();
});

test('PERMISSION_DENIED shows not allowed', async ({ page, api }) => {
  api.on('get', '/v1/admin/coupons', 403, error('PERMISSION_DENIED'));
  await page.goto('/admin/marketing/coupons');
  await expect(page.getByText('ليست لديك صلاحية لإدارة الكوبونات')).toBeVisible();
});
