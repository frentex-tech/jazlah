import { adminOverview, clientSettings, story, STORY_ID, vendorOverview, vendorProfile } from './fixtures';
import { error, expect, signInAs, test } from './stub';

// ADM-DSH-1 and the stories review (#371) on the real build: GET /v1/{admin,vendor}/dashboard/overview, GET
// /v1/admin/stories and its approve / reject calls. The home also holds the order events (#363): against this
// non-socket stub the stream ends and the bounded poll reads the orders list, answered empty here.

test.beforeEach(async ({ api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 }); // the side nav badge
  api.on('get', '/v1/admin/orders', 200, { items: [], nextCursor: null });
  api.on('get', '/v1/vendor/orders', 200, { items: [], nextCursor: null });
  api.on('get', '/v1/vendor/profile', 200, vendorProfile()); // the vendor side nav's store card
});

test('the admin home reads the overview for the range, and a null change shows a dash', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/dashboard/overview', 200, adminOverview());
  await page.goto('/admin');
  await expect(page.getByRole('region', { name: 'طلبات اليوم', exact: true })).toContainText('12');
  await expect(page.getByRole('region', { name: 'طلبات اليوم', exact: true })).toContainText('— عن أمس');
  await expect(page.getByRole('region', { name: 'التسليم في الوقت', exact: true })).toContainText('—');
  await expect(page.getByRole('region', { name: 'أعلى المتاجر مبيعًا خلال آخر 7 أيام', exact: true })).toContainText('5,230.50 ر.س');
  await expect(page.getByRole('region', { name: 'تحتاج انتباهك', exact: true })).toContainText('لا شحنات متعثرة');
  await expect.poll(() => api.callsTo('get', '/v1/admin/dashboard/overview')[0]?.query.get('range')).toBe('7d');
});

test('a failed overview shows the error state, and retry reads it again', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/dashboard/overview', 503, error('SERVICE_UNAVAILABLE'));
  await page.goto('/admin');
  await expect(page.getByText('تعذّر تحميل الأرقام')).toBeVisible();
  api.on('get', '/v1/admin/dashboard/overview', 200, adminOverview());
  await page.getByRole('button', { name: 'إعادة المحاولة' }).click();
  await expect(page.getByRole('region', { name: 'طلبات اليوم', exact: true })).toContainText('12');
});

test('the vendor home reads its own overview', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/vendor/dashboard/overview', 200, vendorOverview());
  await page.goto('/vendor');
  await expect(page.getByRole('region', { name: 'إيراد اليوم', exact: true })).toContainText('5,230.50 ر.س');
});

test('stories: the pending queue, publish, and a story someone else reviewed', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  const other = { ...story({ id: '5a000000-0000-4000-8000-0000000000bb', authorName: 'نورة' }) };
  api.on('get', '/v1/admin/stories', 200, { items: [story(), other], nextCursor: null });
  api.on('post', '/v1/admin/stories/{id}/approve', 200, story({ status: 'approved', reviewedAt: '2026-11-30T10:00:00.000Z' }));
  api.on('post', '/v1/admin/stories/{id}/reject', 409, error('STORY_ALREADY_REVIEWED'));
  await page.goto('/admin/stories');
  await expect.poll(() => api.callsTo('get', '/v1/admin/stories')[0]?.query.get('status')).toBe('pending');
  const card = (name: string) => page.getByRole('listitem').filter({ hasText: name });
  await card('خالد').getByRole('button', { name: 'نشر' }).click();
  await expect(card('خالد')).toHaveCount(0);
  expect(api.callsTo('post', `/v1/admin/stories/${STORY_ID}/approve`)).toHaveLength(1);

  await card('نورة').getByRole('button', { name: 'رفض' }).click();
  await page.getByRole('dialog').getByLabel('سبب الرفض').fill('الصورة غير واضحة');
  await page.getByRole('dialog').getByRole('button', { name: 'رفض القصة' }).click();
  await expect(page.getByRole('status').getByText('راجع أحدٌ هذه القصة قبلك، حدّثنا القائمة.')).toBeVisible();
  expect(api.callsTo('post', `/v1/admin/stories/${other.id}/reject`)[0]?.body).toEqual({ reason: 'الصورة غير واضحة' });
  await expect.poll(() => api.callsTo('get', '/v1/admin/stories').length).toBeGreaterThanOrEqual(2); // reloaded
});
