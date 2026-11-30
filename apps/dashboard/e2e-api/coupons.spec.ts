import { expect, test, type Page } from '@playwright/test';
import { ADMIN, RUN, rowOf, signInTo, toast } from './helpers';
import { fillDateTime } from '../e2e/pickers';

// CRT-DSH-1 (#63) against the real API (CRT-API-3, #62): an admin creates a coupon, finds it in the list, edits it,
// reads its usage and deactivates it; each step read back from the API through the dashboard's routes.
const CODE = `E2E${RUN}`;
const endsAt = new Date(Date.now() + 30 * 86_400_000 + 3 * 3_600_000).toISOString().slice(0, 10); // a Riyadh day
type Coupon = { id: string; code: string; type: string; value: number; isActive: boolean; status: string };
const read = async (page: Page, id: string) => {
  const r = await page.request.get(`/api/admin/coupons/${id}`);
  expect(r.ok(), await r.text()).toBe(true);
  return (await r.json()) as Coupon;
};

test('coupons: create, list, edit, usage and deactivate', async ({ page }) => {
  await signInTo(page, 'admin', ADMIN);

  // A fixed coupon with a cap: the form never sends one (no field), so through the dashboard's route, as the API answers it.
  const base = new URL(page.url()).origin;
  const capped = await page.request.post('/api/admin/coupons', {
    headers: { Origin: base, 'Content-Type': 'application/json' },
    data: { code: `${CODE}X`, type: 'fixed', value: 2000, maxDiscountHalalas: 500, minOrderHalalas: null, vendorIds: [], categoryIds: [], startsAt: new Date().toISOString(), endsAt: `${endsAt}T20:59:00.000Z`, usageLimit: null, perUserLimit: 1, isActive: true },
  });
  expect(capped.status(), await capped.text()).toBe(400);
  expect(await capped.json()).toMatchObject({ code: 'VALIDATION_FAILED', details: [{ field: 'maxDiscountHalalas', constraints: ['fixedHasNoCap'] }] });

  await page.goto('/admin/marketing/coupons/new');
  await page.getByLabel('رمز الكوبون').fill(CODE.toLowerCase());
  await page.getByLabel('نسبة الخصم (%)').fill('10');
  await fillDateTime(page, 'ينتهي في', `${endsAt}T23:59`);
  await page.getByRole('button', { name: 'إنشاء الكوبون' }).click();
  await toast(page, `تم إنشاء الكوبون ${CODE}`);
  await expect(page).toHaveURL(/\/admin\/marketing\/coupons\/[0-9a-f-]{36}$/);
  const id = page.url().split('/').at(-1)!;
  expect(await read(page, id)).toMatchObject({ code: CODE, type: 'percent', value: 10, isActive: true, status: 'active' });

  await page.goto('/admin/marketing/coupons');
  const table = page.getByRole('table', { name: 'الكوبونات' });
  await page.getByRole('searchbox', { name: 'ابحث برمز الكوبون' }).fill(CODE);
  await expect(rowOf(page, table, CODE)).toContainText('فعّال', { timeout: 15_000 });
  await page.getByRole('link', { name: `فتح ${CODE}` }).click();

  await page.getByLabel('نسبة الخصم (%)').fill('15');
  await page.getByRole('button', { name: 'حفظ التغييرات' }).click();
  await toast(page, `تم حفظ الكوبون ${CODE}`);
  expect((await read(page, id)).value).toBe(15);

  // A new coupon has no orders yet: its usage reads zero.
  const usage = page.locator('section').filter({ has: page.getByRole('heading', { name: 'الاستخدام' }) });
  await expect(usage).toContainText('مرات الاستخدام');
  await expect(usage).toContainText('0 / بلا حد');
  const u = await page.request.get(`/api/admin/coupons/${id}/usage`);
  expect(await u.json()).toEqual({ uses: 0, distinctCustomers: 0, totalDiscountHalalas: 0 });

  await page.getByRole('button', { name: 'إيقاف الكوبون' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'إيقاف' }).click();
  await toast(page, `تم إيقاف الكوبون ${CODE}`);
  expect(await read(page, id)).toMatchObject({ isActive: false, status: 'inactive' });
  await page.goto('/admin/marketing/coupons');
  await page.getByRole('searchbox', { name: 'ابحث برمز الكوبون' }).fill(CODE);
  await expect(rowOf(page, table, CODE)).toContainText('موقوف', { timeout: 15_000 });
});
