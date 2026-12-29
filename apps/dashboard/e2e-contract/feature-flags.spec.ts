import type { Schemas } from '../src/api/client';
import { clientSettings } from './fixtures';
import { error, expect, signInAs, test } from './stub';

// The feature flags (#501) on the real build: GET/PATCH /v1/admin/settings/features, and the side nav reading `features`
// from GET /v1/public/settings/client.

const off: Schemas['FeatureFlagsResponseDto'] = { wallet: false, complaints: false, charity: false, loyalty: false, campaigns: false, staffRoles: false, vendorStories: false, cancellation: false, ratings: false, finance: false, content: false, occasions: false, kitchens: false, adha: false, feed: false, chat: false, visits: false };
const nav = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 }); // the side nav badge
});

test('the nav follows the client settings flags', async ({ page, api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { charity: true }));
  api.on('get', '/v1/admin/settings/features', 200, { ...off, charity: true });
  await page.goto('/admin/settings/features');
  await expect(nav(page).getByRole('link', { name: 'سهم الخير' })).toBeVisible();
  await expect(nav(page).getByRole('link', { name: 'الولاء والنقاط' })).toHaveCount(0);
  await expect(page.getByRole('switch', { name: 'سهم الخير' })).toHaveAttribute('aria-checked', 'true');
});

test('a switch sends UpdateFeatureFlagsDto with that flag alone; every contract flag has a switch', async ({ page, api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/settings/features', 200, off);
  api.on('patch', '/v1/admin/settings/features', 200, { ...off, loyalty: true });
  await page.goto('/admin/settings/features');
  await expect(page.getByRole('switch', { name: 'إلغاء الطلب من العميل' })).toHaveAttribute('aria-checked', 'false'); // `cancellation` is in the contract now
  await expect(page.getByRole('main').getByRole('switch')).toHaveCount(Object.keys(off).length);
  for (const name of ['المناسبات', 'المطابخ', 'موسم الأضاحي', 'سوق الأعلاف', 'المحادثات', 'زيارات المزارع']) await expect(page.getByRole('switch', { name, exact: true })).toHaveAttribute('aria-checked', 'false'); // Parts 3-5, with their texts
  await page.getByRole('switch', { name: 'الولاء والنقاط' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'تفعيل' }).click();
  await expect(page.getByRole('switch', { name: 'الولاء والنقاط' })).toHaveAttribute('aria-checked', 'true');
  expect(api.callsTo('patch', '/v1/admin/settings/features').at(-1)?.body).toEqual({ loyalty: true });
});

test('flags that cannot be read show the error state with retry, not «not found»; a flag that is off is «not found» (QA U-1)', async ({ page, api }) => {
  api.on('get', '/v1/public/settings/client', 500, error('INTERNAL_ERROR'));
  await page.goto('/admin/occasions');
  const main = page.getByRole('main');
  await expect(main.getByText('حدث خطأ غير متوقع')).toBeVisible();
  await expect(page.getByText('الصفحة غير موجودة')).toHaveCount(0);

  // The API is back with the flag off: retry asks the server again, and now the page is not found.
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { occasions: false }));
  await main.getByRole('button', { name: 'إعادة المحاولة' }).click();
  await expect(page.getByText('الصفحة غير موجودة')).toBeVisible();
  await expect(page.getByText('حدث خطأ غير متوقع')).toHaveCount(0);
});
