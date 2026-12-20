import type { Page } from '@playwright/test';
import { clientSettings, rating, RATING_ID, vendor, VENDOR_ID } from './fixtures';
import { error, expect, signInAs, test } from './stub';
import { pick } from '../e2e/pickers';

// RAT-DSH-1 (#160) on the real build: GET /v1/admin/ratings (vendorId, hidden, maxStars), POST …/{id}/hide (HideRatingDto),
// POST …/{id}/unhide. Behind features.ratings.

const table = (page: Page) => page.getByRole('table', { name: 'التقييمات' });

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { ratings: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 }); // the side nav badge
  api.on('get', '/v1/admin/vendors', 200, { items: [vendor()], nextCursor: null });
});

test('the list reads the ratings and filters with the contract query', async ({ page, api }) => {
  api.on('get', '/v1/admin/ratings', 200, { items: [rating(), rating({ id: '7a000000-0000-4000-8000-000000000002', authorName: 'هند', vendorStars: 5, orderStars: 5, deliveryStars: null, comment: null })], nextCursor: null });
  await page.goto('/admin/ratings');
  const row = table(page).getByRole('row').filter({ hasText: 'سعد العتيبي' });
  await expect(row).toContainText('#JZ-261218-0041');
  await expect(row).toContainText('مجازر الفلاح');
  await expect(row.getByLabel('تقييم المتجر 1 من 5')).toBeVisible();
  await expect(table(page).getByRole('row').filter({ hasText: 'هند' })).toContainText('بدون تعليق');

  await pick(page.getByRole('combobox', { name: 'المتجر', exact: true }), VENDOR_ID);
  await pick(page.getByRole('combobox', { name: 'تقييم المتجر', exact: true }), '2');
  await pick(page.getByRole('combobox', { name: 'الظهور', exact: true }), 'false');
  await expect.poll(() => Object.fromEntries(api.callsTo('get', '/v1/admin/ratings').at(-1)?.query ?? [])).toEqual({ vendorId: VENDOR_ID, maxStars: '2', hidden: 'false' });
});

test('hide sends HideRatingDto (trimmed), unhide sends no body', async ({ page, api }) => {
  api.on('get', '/v1/admin/ratings', 200, { items: [rating()], nextCursor: null });
  api.on('post', '/v1/admin/ratings/{id}/hide', 200, (c) => rating({ isHidden: true, hiddenReason: c.body.reason, hiddenAt: '2026-12-19T14:00:00.000Z' }));
  api.on('post', '/v1/admin/ratings/{id}/unhide', 200, rating());
  await page.goto('/admin/ratings');
  const row = table(page).getByRole('row').filter({ hasText: 'سعد العتيبي' });
  await row.getByRole('button', { name: 'إخفاء تعليق الطلب JZ-261218-0041' }).click();
  await page.getByRole('dialog').getByLabel('سبب الإخفاء').fill('  إساءة  ');
  await page.getByRole('dialog').getByRole('button', { name: 'إخفاء التعليق' }).click();
  await expect(row).toContainText('السبب: إساءة');
  expect(api.callsTo('post', `/v1/admin/ratings/${RATING_ID}/hide`)[0]!.body).toEqual({ reason: 'إساءة' });

  await row.getByRole('button', { name: 'إظهار تعليق الطلب JZ-261218-0041' }).click();
  await expect(row).not.toContainText('مخفي');
  expect(api.callsTo('post', `/v1/admin/ratings/${RATING_ID}/unhide`)).toHaveLength(1);
});

test('PERMISSION_DENIED shows the denied state', async ({ page, api }) => {
  api.on('get', '/v1/admin/ratings', 403, error('PERMISSION_DENIED'));
  await page.goto('/admin/ratings');
  await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
});
