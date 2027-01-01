import type { Page } from '@playwright/test';
import { adminMe, banner, BANNER_ID, clientSettings, cmsPage, popup, POPUP_ID, riyadh, vendor, VENDOR_ID } from './fixtures';
import { error, expect, signInAs, test } from './stub';
import { pick, pickDate } from '../e2e/pickers';

// CMS-DSH-1 (#163) on the real build: GET /v1/admin/cms/banners, PATCH/DELETE …/banners/{id}, GET/PATCH/DELETE …/popups,
// POST …/popups, GET …/pages, PUT …/pages/{slug}. Behind features.content. A new banner needs real uploads: e2e/content.spec.ts.

const second = 'c1000000-0000-4000-8000-000000000002';
const list = (page: Page) => page.getByRole('list', { name: 'البانرات' });

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { content: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 }); // the side nav badge
});

test('banners: reordering patches only the moved ones; switching off and deleting', async ({ page, api }) => {
  api.on('get', '/v1/admin/cms/banners', 200, { items: [banner(), banner({ id: second, sortOrder: 1, startsAt: '2027-01-01T09:00:00.000Z', isLive: false, link: { kind: 'url', id: null, url: 'https://jazla-sa.com/eid' } })] });
  api.on('patch', '/v1/admin/cms/banners/{id}', 200, ({ path, body }) => banner({ id: path.split('/').at(-1)!, ...body, link: null }));
  api.on('delete', '/v1/admin/cms/banners/{id}', 204, null as never);
  await page.goto('/admin/marketing/banners');
  await expect(list(page).getByRole('listitem', { name: 'البانر 2' })).toContainText('مجدول');
  await expect(list(page).getByRole('listitem', { name: 'البانر 2' })).toContainText('صفحة ويب: https://jazla-sa.com/eid');

  await page.getByRole('button', { name: 'رفع البانر 2' }).click();
  await expect(page.getByRole('status').getByText('حُفظ الترتيب.')).toBeVisible();
  expect(api.callsTo('patch', `/v1/admin/cms/banners/${second}`)[0]!.body).toEqual({ sortOrder: 0, isActive: true });
  expect(api.callsTo('patch', `/v1/admin/cms/banners/${BANNER_ID}`)[0]!.body).toEqual({ sortOrder: 1, isActive: true });

  await page.getByRole('button', { name: 'حذف البانر 1' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'حذف' }).click();
  await expect.poll(() => api.callsTo('delete', `/v1/admin/cms/banners/${second}`).length).toBe(1);
});

test('the lists name what a link points to: «متجر: مجازر الفلاح» (QA U-3)', async ({ page, api }) => {
  api.on('get', '/v1/admin/cms/banners', 200, { items: [banner({ link: { kind: 'store', id: VENDOR_ID, url: null } })] });
  // By id, whatever the store's state now (QA G-1): no store list read, which marketing-only staff may not.
  api.on('get', '/v1/admin/cms/link-targets', 200, (c) => ({ items: c.query.get('ids') === VENDOR_ID ? [{ id: VENDOR_ID, name: vendor().name, vendorName: null }] : [] }));
  await page.goto('/admin/marketing/banners');
  await expect(list(page).getByRole('listitem', { name: 'البانر 1' })).toContainText('متجر: مجازر الفلاح');
  expect(api.callsTo('get', '/v1/admin/cms/link-targets')[0]!.query.get('type')).toBe('store');
});

test('a saved product link is named with its store, in the list and in the edit picker (QA U-1)', async ({ page, api }) => {
  const id = 'cd000000-0000-4000-8000-000000000009';
  api.on('get', '/v1/admin/cms/banners', 200, { items: [banner({ link: { kind: 'product', id, url: null } })] });
  api.on('get', '/v1/admin/cms/link-targets', 200, (c) => ({ items: c.query.get('ids') === id ? [{ id, name: { ar: 'نعيمي مفطح', en: 'Naimi' }, vendorName: { ar: 'ملحمة النخبة', en: 'Elite' } }] : [] }));
  await page.goto('/admin/marketing/banners');
  await expect(list(page).getByRole('listitem', { name: 'البانر 1' })).toContainText('منتج: نعيمي مفطح · ملحمة النخبة');
});

test('pop-ups: create sends CreatePopupDto; a link that does not fit its kind lands on the link', async ({ page, api }) => {
  api.on('get', '/v1/admin/cms/popups', 200, { items: [popup()] });
  api.on('post', '/v1/admin/cms/popups', 400, error('VALIDATION_FAILED', [{ field: 'link.id', constraints: ['requiredForKind'] }]));
  await page.goto('/admin/marketing/popups');
  await expect(page.getByRole('listitem', { name: 'خصم الطلب الأول' })).toContainText('مرة واحدة لكل عميل');
  await page.getByRole('button', { name: 'نافذة جديدة' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('العنوان بالعربية').fill(' عروض العيد ');
  await dialog.getByLabel('العنوان بالإنجليزية').fill('Eid offers');
  await dialog.getByLabel('النص بالعربية').fill('ذبائح العيد');
  await dialog.getByLabel('النص بالإنجليزية').fill('Eid sacrifices');
  await pick(dialog.getByRole('combobox', { name: 'تظهر لـ' }), 'new');
  await pick(dialog.getByRole('combobox', { name: 'يفتح عند الضغط' }), 'feed');
  await pickDate(dialog.getByLabel('ينتهي في', { exact: true }), riyadh(30)); // no time picked: until 23:59 of that day (#1139)
  await dialog.getByRole('button', { name: 'إضافة النافذة' }).click();
  await expect(dialog.getByText('هذا الرابط غير صالح لنوعه.')).toBeVisible();
  expect(api.callsTo('post', '/v1/admin/cms/popups')[0]!.body).toEqual({
    titleAr: 'عروض العيد', titleEn: 'Eid offers', bodyAr: 'ذبائح العيد', bodyEn: 'Eid sacrifices', imageId: null, link: { kind: 'feed' },
    frequency: 'once', audience: 'new', startsAt: null, endsAt: new Date(`${riyadh(30)}T23:59:00+03:00`).toISOString(), isActive: true,
  });
});

test('the link picker reads link-targets: filled for marketing-only staff, searched by name, the store named, notFound explained (QA F-3)', async ({ page, api }) => {
  const live = 'cd000000-0000-4000-8000-000000000001';
  const ribeye = { id: live, name: { ar: 'ريب آي بقري طازج', en: 'Fresh beef ribeye' }, vendorName: { ar: 'مجازر الفلاح', en: 'Al Falah Butchery' } };
  api.on('get', '/v1/admin/me', 200, adminMe({ isOwner: false, permissions: ['marketing'] }));
  api.on('get', '/v1/admin/cms/popups', 200, { items: [popup()] });
  api.on('get', '/v1/admin/cms/link-targets', 200, { items: [ribeye, { ...ribeye, id: 'cd000000-0000-4000-8000-000000000002', vendorName: { ar: 'ملحمة النخبة', en: 'Elite' } }] });
  api.on('post', '/v1/admin/cms/popups', 400, error('VALIDATION_FAILED', [{ field: 'link.id', constraints: ['notFound'] }]));
  await page.goto('/admin/marketing/popups');
  await page.getByRole('button', { name: 'نافذة جديدة' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('العنوان بالعربية').fill('عروض');
  await dialog.getByLabel('العنوان بالإنجليزية').fill('Offers');
  await dialog.getByLabel('النص بالعربية').fill('نص');
  await dialog.getByLabel('النص بالإنجليزية').fill('Text');
  await pick(dialog.getByRole('combobox', { name: 'يفتح عند الضغط' }), 'product');
  const products = dialog.getByRole('combobox', { name: 'منتج' });
  await products.click();
  await expect(page.getByRole('listbox').getByRole('option')).toHaveText(['اختر', 'ريب آي بقري طازج · مجازر الفلاح', 'ريب آي بقري طازج · ملحمة النخبة']);
  expect(api.callsTo('get', '/v1/admin/cms/link-targets')[0]!.query.get('type')).toBe('product');

  api.on('get', '/v1/admin/cms/link-targets', 200, { items: [ribeye] });
  await page.getByRole('searchbox').fill(' ريب ');
  await expect.poll(() => api.callsTo('get', '/v1/admin/cms/link-targets').at(-1)?.query.get('q')).toBe('ريب');
  await expect(page.getByRole('listbox').getByRole('option')).toHaveText(['اختر', 'ريب آي بقري طازج · مجازر الفلاح']);
  await page.getByRole('option', { name: 'ريب آي بقري طازج · مجازر الفلاح' }).click();
  await expect(products).toHaveText('ريب آي بقري طازج · مجازر الفلاح');
  await dialog.getByRole('button', { name: 'إضافة النافذة' }).click();
  await expect(dialog.getByText('الوجهة غير متاحة للعملاء (المنتج غير منشور أو المتجر موقوف أو التصنيف غير نشط).')).toBeVisible();
  expect(api.callsTo('post', '/v1/admin/cms/popups')[0]!.body).toMatchObject({ link: { kind: 'product', id: live } });

  await pick(dialog.getByRole('combobox', { name: 'يفتح عند الضغط' }), 'category');
  await expect.poll(() => api.callsTo('get', '/v1/admin/cms/link-targets').at(-1)?.query.get('type')).toBe('category');
  // No products, stores or categories read (which marketing-only staff may not): the stub fails the test on any call it does not know.
});

test('pop-ups: switching off sends isActive alone', async ({ page, api }) => {
  api.on('get', '/v1/admin/cms/popups', 200, { items: [popup()] });
  api.on('patch', '/v1/admin/cms/popups/{id}', 200, popup({ isActive: false, isLive: false }));
  await page.goto('/admin/marketing/popups');
  await page.getByRole('listitem', { name: 'خصم الطلب الأول' }).getByRole('switch').click();
  await expect(page.getByRole('listitem', { name: 'خصم الطلب الأول' })).toContainText('متوقف');
  expect(api.callsTo('patch', `/v1/admin/cms/popups/${POPUP_ID}`)[0]!.body).toEqual({ isActive: false });
});

test('pages: PUT sends UpdatePageDto and shows the new version', async ({ page, api }) => {
  api.on('get', '/v1/admin/cms/pages', 200, { items: [cmsPage()] });
  api.on('put', '/v1/admin/cms/pages/{slug}', 200, ({ body }) => cmsPage({ slug: 'privacy', ...body, version: 1 }));
  await page.goto('/admin/content/pages');
  // An unwritten FAQ or about page is hidden in the app; terms and privacy open the website's (QA R-U-6).
  const pages = page.getByRole('navigation', { name: 'الصفحات الثابتة' });
  await pages.getByRole('button', { name: /الأسئلة الشائعة/ }).click();
  await expect(page.getByText('لم تُكتب هذه الصفحة بعد، ولن تظهر في التطبيق حتى تُكتب.')).toBeVisible();
  await pages.getByRole('button', { name: /سياسة الخصوصية/ }).click();
  await expect(page.getByText('لم تُكتب هذه الصفحة بعد، فيفتحها التطبيق من الموقع.')).toBeVisible();
  await page.getByLabel('النص بالعربية (Markdown)').fill('# الخصوصية');
  await page.getByRole('button', { name: 'الإنجليزية' }).click();
  await page.getByLabel('النص بالإنجليزية (Markdown)').fill('# Privacy');
  await page.getByRole('button', { name: 'حفظ الصفحة' }).click();
  await expect(page.getByRole('status').getByText('حُفظت الصفحة، الإصدار 1.')).toBeVisible();
  expect(api.callsTo('put', '/v1/admin/cms/pages/privacy')[0]!.body).toEqual({ contentAr: '# الخصوصية', contentEn: '# Privacy' });
});

test('PERMISSION_DENIED shows the denied state', async ({ page, api }) => {
  api.on('get', '/v1/admin/cms/banners', 403, error('PERMISSION_DENIED'));
  await page.goto('/admin/marketing/banners');
  await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
});
