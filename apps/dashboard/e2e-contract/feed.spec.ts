import type { Schemas } from '../src/api/client';
import { clientSettings } from './fixtures';
import { expect, signInAs, test } from './stub';

// #151 on the real build, the parts #149 generates: GET/POST /v1/admin/feed/types, PATCH /v1/admin/feed/types/{id}
// and GET/PUT /v1/admin/feed/settings (feed.md §3.1, §4.7, §6). Both stay open with the `feed` flag off (feed.md §1).

const type = (code: string, ar: string, en: string, sortOrder: number, over: Partial<Schemas['AdminFeedTypeResponseDto']> = {}): Schemas['AdminFeedTypeResponseDto'] => ({
  id: `0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a6${sortOrder}`, code, name: { ar, en }, sortOrder, isHidden: false, activeListingsCount: 12,
  createdAt: '2026-12-26T00:01:00.000Z', updatedAt: '2026-12-26T00:01:00.000Z', ...over,
});
const TYPES = [type('alfalfa', 'برسيم', 'Alfalfa', 1), type('barley', 'شعير', 'Barley', 2, { activeListingsCount: 0, isHidden: true })];
const SETTINGS: Schemas['FeedSettingsResponseDto'] = { listingDays: 30, expiringSoonHours: 48, buyRequestDays: 14, maxActiveListings: 20 };

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings()); // every flag off, `feed` too
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
});

test('feed off: the nav opens the types with hidden ones asked for; add sends CreateFeedTypeDto, hide sends isHidden', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/types', 200, { items: TYPES });
  api.on('post', '/v1/admin/feed/types', 201, ({ body }) => type((body as Schemas['CreateFeedTypeDto']).code, 'تبن قمح', 'Wheat straw', 6));
  api.on('patch', '/v1/admin/feed/types/{id}', 200, ({ body }) => ({ ...TYPES[0]!, ...(body as Schemas['UpdateFeedTypeDto']) }));
  await page.goto('/admin/feed'); // the nav item's target: the types while `feed` is off
  await expect(page).toHaveURL(/\/admin\/feed\/types$/);
  await expect(page.getByRole('navigation', { name: 'القائمة الرئيسية' }).getByRole('link', { name: 'سوق الأعلاف' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'صفحات سوق الأعلاف' })).toHaveCount(0); // moderation tabs hidden while off
  await expect(page.getByRole('row').filter({ hasText: 'barley' })).toContainText('مخفي');
  expect(api.callsTo('get', '/v1/admin/feed/types').at(-1)?.query.get('includeHidden')).toBe('true');

  await page.getByRole('button', { name: 'إضافة نوع' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('الرمز').fill('wheat-straw');
  await dialog.getByLabel('الاسم بالعربية').fill('تبن قمح');
  await dialog.getByLabel('الاسم بالإنجليزية').fill('Wheat straw');
  await dialog.getByLabel('الترتيب').fill('6');
  await dialog.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(api.callsTo('post', '/v1/admin/feed/types').at(-1)?.body).toEqual({ code: 'wheat-straw', name: { ar: 'تبن قمح', en: 'Wheat straw' }, sortOrder: 6 });
  await expect(page.getByRole('row').filter({ hasText: 'wheat-straw' })).toBeVisible();

  await page.getByRole('button', { name: 'إخفاء برسيم' }).click();
  await expect.poll(() => api.callsTo('patch', `/v1/admin/feed/types/${TYPES[0]!.id}`).at(-1)?.body).toEqual({ isHidden: true });
});

test('FEED_TYPE_CODE_TAKEN lands on the code with the API message', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/types', 200, { items: TYPES });
  api.on('post', '/v1/admin/feed/types', 409, { code: 'FEED_TYPE_CODE_TAKEN', message: 'الرمز مستخدم', requestId: 'stub', details: { code: 'alfalfa' } });
  await page.goto('/admin/feed/types');
  await page.getByRole('button', { name: 'إضافة نوع' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('الرمز').fill('alfalfa');
  await dialog.getByLabel('الاسم بالعربية').fill('برسيم');
  await dialog.getByLabel('الاسم بالإنجليزية').fill('Alfalfa');
  await dialog.getByLabel('الترتيب').fill('9');
  await dialog.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(dialog.getByLabel('الرمز')).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog).toBeVisible();
});

test('feed settings: a save sends UpdateFeedSettingsDto, VALIDATION_FAILED lands on its field', async ({ page, api }) => {
  api.on('get', '/v1/admin/feed/settings', 200, SETTINGS);
  api.on('put', '/v1/admin/feed/settings', 200, ({ body }) => body as Schemas['FeedSettingsResponseDto']);
  await page.goto('/admin/settings/feed');
  await expect(page.getByLabel('مدة الإعلان بالأيام')).toHaveValue('30');
  await page.getByLabel('أقصى مدة لطلب الشراء بالأيام').fill('21');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByRole('status').getByText('حُفظت إعدادات سوق الأعلاف').last()).toBeVisible();
  expect(api.callsTo('put', '/v1/admin/feed/settings').at(-1)?.body).toEqual({ ...SETTINGS, buyRequestDays: 21 });

  api.on('put', '/v1/admin/feed/settings', 400, { code: 'VALIDATION_FAILED', message: 'VALIDATION_FAILED', requestId: 'stub', details: [{ field: 'maxActiveListings', constraints: ['max'] }] });
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await expect(page.getByLabel('أقصى عدد إعلانات نشطة للبائع')).toHaveAttribute('aria-invalid', 'true');
});
