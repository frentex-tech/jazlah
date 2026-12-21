import { clientSettings, story, STORY_ID } from './fixtures';
import { error, expect, signInAs, test } from './stub';
import { pick } from '../e2e/pickers';

// «مراجعة القصص» (#371, STY-API-1 #585) on the real build: GET /v1/admin/stories (status, authorType), …/counts,
// GET/PUT …/settings, POST …/{id}/approve, …/reject and …/hide. Jazlah's own story needs a real upload: e2e/stories.spec.ts.

const COUNTS = { pending: 2, approved: 348, expired: 0, rejected: 21, hidden: 3, publishedThisWeek: 64, avgReviewMinutes: 18, pointsAwarded: 3200 };
const LIVE = { status: 'approved' as const, publishedAt: '2026-12-19T06:00:00.000Z', expiresAt: '2099-01-01T06:00:00.000Z', viewCount: 842, reviewedAt: '2026-12-19T06:00:00.000Z' };

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/stories/counts', 200, COUNTS);
  api.on('get', '/v1/admin/stories/settings', 200, { moderation: 'pre', visibilityHours: 24 });
});

test('the pending queue with its counts and KPIs, publish, and a story someone else reviewed', async ({ page, api }) => {
  const other = story({ id: '5a000000-0000-4000-8000-0000000000bb', authorName: 'نورة' });
  api.on('get', '/v1/admin/stories', 200, { items: [story(), other], nextCursor: null });
  api.on('post', '/v1/admin/stories/{id}/approve', 200, story(LIVE));
  api.on('post', '/v1/admin/stories/{id}/reject', 409, error('STORY_ALREADY_REVIEWED'));
  await page.goto('/admin/stories');
  await expect.poll(() => api.callsTo('get', '/v1/admin/stories')[0]?.query.toString()).toBe('status=pending');
  await expect(page.getByRole('tab', { name: 'منشورة' })).toContainText('348');
  await expect(page.getByRole('region', { name: 'نُشرت هذا الأسبوع' })).toContainText('64');
  await expect(page.getByRole('region', { name: 'متوسط وقت المراجعة' })).toContainText('18 دقيقة');
  await expect(page.getByRole('region', { name: 'نقاط مُنحت' })).toContainText('3,200');
  const card = (name: string) => page.getByRole('listitem').filter({ hasText: name });
  await card('خالد').getByRole('button', { name: 'نشر' }).click();
  await expect(card('خالد')).toHaveCount(0);
  expect(api.callsTo('post', `/v1/admin/stories/${STORY_ID}/approve`)).toHaveLength(1);
  await expect.poll(() => api.callsTo('get', '/v1/admin/stories/counts').length).toBeGreaterThanOrEqual(2); // counts refreshed

  await card('نورة').getByRole('button', { name: 'رفض' }).click();
  await page.getByRole('dialog').getByLabel('سبب الرفض').fill('الصورة غير واضحة');
  await page.getByRole('dialog').getByRole('button', { name: 'رفض القصة' }).click();
  await expect(page.getByRole('status').getByText('راجع أحدٌ هذه القصة قبلك، حدّثنا القائمة.')).toBeVisible();
  expect(api.callsTo('post', `/v1/admin/stories/${other.id}/reject`)[0]?.body).toEqual({ reason: 'الصورة غير واضحة' });
  await expect.poll(() => api.callsTo('get', '/v1/admin/stories').length).toBeGreaterThanOrEqual(2); // reloaded
});

test('hide a published story: { reason }', async ({ page, api }) => {
  api.on('get', '/v1/admin/stories', 200, ({ query }) => ({ items: query.get('status') === 'approved' ? [story(LIVE)] : [], nextCursor: null }));
  api.on('post', '/v1/admin/stories/{id}/hide', 200, story({ ...LIVE, status: 'hidden', rejectionReason: 'تعليق مسيء' }));
  await page.goto('/admin/stories');
  await page.getByRole('tab', { name: 'منشورة' }).click();
  const card = (name: string) => page.getByRole('listitem').filter({ hasText: name });
  await expect(card('خالد')).toContainText('842 مشاهدة');
  await card('خالد').getByRole('button', { name: 'إخفاء قصة خالد' }).click();
  await page.getByRole('dialog').getByLabel('سبب الإخفاء').fill('تعليق مسيء');
  await page.getByRole('dialog').getByRole('button', { name: 'إخفاء القصة' }).click();
  await expect(page.getByRole('dialog')).toBeHidden(); // the open dialog hides the list from the accessibility tree
  await expect(card('خالد')).toHaveCount(0);
  expect(api.callsTo('post', `/v1/admin/stories/${STORY_ID}/hide`)[0]?.body).toEqual({ reason: 'تعليق مسيء' });
});

test('«منتهية» reads status=expired and shows its count; an ended story says so (A-16, #664)', async ({ page, api }) => {
  api.on('get', '/v1/admin/stories/counts', 200, { ...COUNTS, expired: 5 });
  api.on('get', '/v1/admin/stories', 200, ({ query }) => ({ items: query.get('status') === 'expired' ? [story({ ...LIVE, expiresAt: '2026-12-20T06:00:00.000Z', isExpired: true })] : [], nextCursor: null }));
  await page.goto('/admin/stories');
  await expect(page.getByRole('tab', { name: 'منتهية' })).toContainText('5');
  await page.getByRole('tab', { name: 'منتهية' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'خالد' })).toContainText('منتهية');
  expect(api.callsTo('get', '/v1/admin/stories').at(-1)?.query.get('status')).toBe('expired');
});

test('an empty «منتهية» tab says so in words, not message keys (QA R-U-3)', async ({ page, api }) => {
  api.on('get', '/v1/admin/stories', 200, { items: [], nextCursor: null });
  await page.goto('/admin/stories');
  await page.getByRole('tab', { name: 'منتهية' }).click();
  await expect(page.getByText('لا توجد قصص منتهية')).toBeVisible();
  await expect(page.getByText('stories.empty')).toHaveCount(0);
});

test('settings: PUT UpdateStorySettingsDto', async ({ page, api }) => {
  api.on('get', '/v1/admin/stories', 200, { items: [story()], nextCursor: null });
  api.on('put', '/v1/admin/stories/settings', 200, ({ body }) => body);
  await page.goto('/admin/stories');
  await page.getByRole('button', { name: 'إعدادات القصص' }).click();
  const dialog = page.getByRole('dialog', { name: 'إعدادات القصص' });
  await pick(dialog.getByLabel('طريقة المراجعة'), 'post');
  await dialog.getByLabel('مدة الظهور (بالساعات)').fill('48');
  await dialog.getByRole('button', { name: 'حفظ الإعدادات' }).click();
  await expect(dialog).toBeHidden();
  expect(api.callsTo('put', '/v1/admin/stories/settings')[0]?.body).toEqual({ moderation: 'post', visibilityHours: 48 });
  await expect(page.getByText('تُنشر القصص فور إرسالها.', { exact: false })).toBeVisible();
});

test('the author filter sends authorType while vendorStories is on', async ({ page, api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { vendorStories: true }));
  api.on('get', '/v1/admin/stories', 200, { items: [story({ ...LIVE, authorType: 'vendor', authorName: 'مجازر الفلاح', link: { kind: 'store', id: '9e000000-0000-4000-8000-000000000002' } })], nextCursor: null });
  api.on('get', '/v1/admin/products', 200, { items: [], nextCursor: null });
  api.on('get', '/v1/admin/vendors', 200, { items: [], nextCursor: null });
  await page.goto('/admin/stories');
  await pick(page.getByLabel('نوع الناشر'), 'vendor');
  await expect.poll(() => api.callsTo('get', '/v1/admin/stories').at(-1)?.query.toString()).toBe('status=pending&authorType=vendor');
  await expect(page.getByRole('listitem').filter({ hasText: 'مجازر الفلاح' })).toContainText('متجر · تفتح المتجر');
});
