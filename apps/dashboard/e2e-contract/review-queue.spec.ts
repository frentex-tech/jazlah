import type { Schemas } from '../src/api/client';
import { clientSettings, vendor, VENDOR_ID } from './fixtures';
import { expect, signInAs, test } from './stub';

// CAT-DSH-2 on the real build: every tab of /admin/catalog/review reads GET /v1/admin/review-queue, the decided ones with
// `status` (U-17, #664): a rejected edit shows in «مرفوضة» as «تعديل منتج», next to a rejected new product.

const item = (over: Partial<Schemas['ReviewQueueItemResponseDto']>): Schemas['ReviewQueueItemResponseDto'] => ({
  kind: 'product', productId: 'c7000000-0000-4000-8000-000000000001', changeRequestId: null, vendor: { id: VENDOR_ID, name: { ar: 'مجازر الفلاح', en: 'Al Falah' } },
  name: { ar: 'تي بون بقري', en: 'Beef T-bone' }, submittedAt: '2026-12-18T09:00:00.000Z', status: 'pending', reviewedAt: null, ...over,
});

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/vendors', 200, { items: [vendor()], nextCursor: null });
  api.on('get', '/v1/admin/lists/{list}', 200, { items: [], nextCursor: null });
});

test('«مرفوضة» reads status=rejected and lists a rejected edit and a rejected new product', async ({ page, api }) => {
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  await page.goto('/admin/catalog/review');
  await expect(page.getByText('لا توجد منتجات بانتظار المراجعة')).toBeVisible();

  api.on('get', '/v1/admin/review-queue', 200, {
    items: [
      item({ kind: 'change_request', changeRequestId: 'c8000000-0000-4000-8000-000000000001', name: { ar: 'فخذ عجل طازج', en: 'Veal leg' }, status: 'rejected', reviewedAt: '2026-12-20T10:00:00.000Z' }),
      item({ status: 'rejected', reviewedAt: '2026-12-19T10:00:00.000Z' }),
    ],
    nextCursor: null, count: 2,
  });
  await page.getByRole('tab', { name: 'مرفوضة' }).click();
  const table = page.getByRole('table', { name: 'مرفوضة' });
  await expect(table.getByRole('row').filter({ hasText: 'فخذ عجل طازج' })).toContainText('تعديل منتج');
  await expect(table.getByRole('row').filter({ hasText: 'تي بون بقري' })).toContainText('منتج جديد');
  await expect.poll(() => api.callsTo('get', '/v1/admin/review-queue').at(-1)?.query.get('status')).toBe('rejected');
  expect(api.callsTo('get', '/v1/admin/catalog/products')).toHaveLength(0);
});
