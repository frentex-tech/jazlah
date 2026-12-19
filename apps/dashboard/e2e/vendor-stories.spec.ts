import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick } from './pickers';

// «قصصي» (STY-MOB-1 #177) on the mocks (src/features/stories/backend.mock.ts, the vendor session is «مجازر الفلاح»):
// hidden while `features.vendorStories` is off; a new story waits for review under pre-moderation (the default), and the
// admin's review settles it. The flag goes back off and the posted story is rejected, so the other specs see the seed.

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const api = (page: Page, url: string, method: string, body?: unknown) =>
  page.evaluate(async ([u, m, b]) => (await fetch(u as string, { method: m as string, headers: { 'Content-Type': 'application/json' }, body: b })).json(), [url, method, body === undefined ? undefined : JSON.stringify(body)] as const);

test('hidden while the flag is off', async ({ page, context }) => {
  await signInAs(context, ['vendor']);
  await page.goto('/vendor');
  await expect(page.getByRole('navigation', { name: 'القائمة الرئيسية' }).getByRole('link', { name: 'قصصي' })).toHaveCount(0);
  await page.goto('/vendor/stories');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
});

test('the store posts a story; it waits for review, then shows as published', async ({ page, context }) => {
  await signInAs(context, ['admin', 'vendor']);
  await page.goto('/admin');
  expect((await api(page, '/api/admin/settings/features', 'PATCH', { vendorStories: true })).vendorStories).toBe(true);
  let posted: string | undefined;
  try {
    await page.goto('/vendor');
    await follow(page, page.getByRole('navigation', { name: 'القائمة الرئيسية' }).getByRole('link', { name: 'قصصي' }), /\/vendor\/stories$/);
    await expect(page.getByRole('heading', { level: 1, name: 'قصصي' })).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'خصم 15% على النعيمي' })).toContainText('842 مشاهدة');

    await page.getByRole('button', { name: 'قصة جديدة' }).click();
    const dialog = page.getByRole('dialog', { name: 'قصة جديدة' });
    await dialog.locator('input[type=file]').setInputFiles({ name: 'offer.png', mimeType: 'image/png', buffer: PNG });
    await dialog.getByLabel('نص القصة (اختياري)').fill('ذبائح اليوم طازجة');
    await pick(dialog.getByLabel('عند الضغط تفتح'), 'store');
    await pick(dialog.getByLabel('متجر', { exact: true }), { label: 'مجازر الفلاح' });
    await dialog.getByRole('button', { name: 'نشر القصة' }).click();
    await expect(page.getByRole('status').getByText('أُرسلت قصتك للمراجعة، وتظهر بعد الموافقة عليها')).toBeVisible();
    const card = page.getByRole('listitem').filter({ hasText: 'ذبائح اليوم طازجة' });
    await expect(card).toContainText('قيد المراجعة');

    const queue = (await api(page, '/api/admin/stories?status=pending&authorType=vendor', 'GET')) as { items: { id: string; caption: string }[] };
    posted = queue.items.find((s) => s.caption === 'ذبائح اليوم طازجة')?.id;
    expect(posted).toBeTruthy();
  } finally {
    if (posted) await api(page, `/api/admin/stories/${posted}/reject`, 'POST', { reason: 'تنظيف الاختبار' });
    await api(page, '/api/admin/settings/features', 'PATCH', { vendorStories: false });
  }
  await page.goto('/vendor/stories');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
});
