import { adminOverview, clientSettings, vendorOverview, vendorProfile } from './fixtures';
import { error, expect, signInAs, test } from './stub';

// ADM-DSH-1 on the real build: GET /v1/{admin,vendor}/dashboard/overview (the stories review is in stories.spec.ts). The home also holds the order events (#363): against this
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

test('the attention rows: plural counts, and a row only while its feature is on (QA9 L-5, L-7)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/dashboard/overview', 200, { ...adminOverview(), attention: { openComplaints: 1, lateShipments: 2, payoutsAwaitingApproval: 11 } });
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { complaints: true, finance: true }));
  await page.goto('/admin');
  const attention = page.getByRole('region', { name: 'تحتاج انتباهك', exact: true });
  await expect(attention.getByRole('listitem')).toHaveText(['شكوى مفتوحة واحدةعاجل', 'شحنتان متعثرتانتأخير', '11 دفعة بائع بانتظار الاعتمادمالية']);
  await page.goto('/en/admin');
  await expect(page.getByRole('region', { name: 'Needs your attention', exact: true }).getByRole('listitem')).toHaveText(['1 open complaintUrgent', '2 late shipmentsDelay', '11 vendor payouts awaiting approvalFinance']);

  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  await page.reload(); // still /en: the locale cookie would send /admin there too
  await expect(page.getByRole('region', { name: 'Needs your attention', exact: true }).getByRole('listitem')).toHaveText(['2 late shipmentsDelay']);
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
