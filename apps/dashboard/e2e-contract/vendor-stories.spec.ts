import { clientSettings, story, vendorProfile } from './fixtures';
import { expect, signInAs, test } from './stub';
import { pick } from '../e2e/pickers';

// «قصصي» (STY-MOB-1 #177) on the real build: GET /v1/vendor/stories, POST /v1/vendor/stories (CreateOfferStoryDto), behind
// features.vendorStories. The upload itself is covered on the mocks (e2e/vendor-stories.spec.ts).

const mine = (over = {}) => story({ authorType: 'vendor', authorName: 'مجازر الفلاح', caption: 'خصم 15% على النعيمي', status: 'approved', publishedAt: '2026-12-19T06:00:00.000Z', expiresAt: '2099-01-01T06:00:00.000Z', viewCount: 842, ...over });

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { vendorStories: true }));
  api.on('get', '/v1/vendor/profile', 200, vendorProfile());
});

test('the store stories with their state, views and reason', async ({ page, api }) => {
  api.on('get', '/v1/vendor/stories', 200, { items: [mine(), mine({ id: '5a000000-0000-4000-8000-0000000000dd', caption: 'عرض منتهي', status: 'hidden', rejectionReason: 'السعر غير صحيح' })], nextCursor: null });
  await page.goto('/vendor/stories');
  await expect(page.getByRole('listitem').filter({ hasText: 'خصم 15% على النعيمي' })).toContainText('842 مشاهدة');
  await expect(page.getByRole('listitem').filter({ hasText: 'عرض منتهي' })).toContainText('سبب الإخفاء: السعر غير صحيح');
  await expect(page.getByRole('button', { name: 'نشر' })).toHaveCount(0);
  expect(api.callsTo('get', '/v1/vendor/stories')[0]?.query.toString()).toBe('');
});

test('an empty list offers a first story; a refused link shows on its field', async ({ page, api }) => {
  api.on('get', '/v1/vendor/stories', 200, { items: [], nextCursor: null });
  api.on('get', '/v1/vendor/products', 200, { items: [], nextCursor: null });
  await page.goto('/vendor/stories');
  await expect(page.getByText('لم تنشر قصصًا بعد')).toBeVisible();
  await page.getByRole('button', { name: 'قصة جديدة' }).click();
  const dialog = page.getByRole('dialog', { name: 'قصة جديدة' });
  await pick(dialog.getByLabel('عند الضغط تفتح'), 'store');
  await pick(dialog.getByLabel('متجر', { exact: true }), { label: 'مجازر الفلاح' });
  await dialog.getByRole('button', { name: 'نشر القصة' }).click();
  await expect(dialog.getByText('ارفع صورة أو فيديو')).toBeVisible(); // nothing sent without a file
  expect(api.callsTo('post', '/v1/vendor/stories')).toHaveLength(0);
});

test('the page is not found while the flag is off', async ({ page, api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  await page.goto('/vendor/stories');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
  expect(api.callsTo('get', '/v1/vendor/stories')).toHaveLength(0);
});
