import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick } from './pickers';

// Mock (src/features/ratings/backend.mock.ts): six ratings of the admin vendors mock's stores, newest first; سعد العتيبي's
// is the abusive one (1 star). An access token ending in «-limited» is refused. One mock store for the run: the flag is
// turned on here and off after each test; the hidden comment is shown again at the end.

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  await page.evaluate(async (v) => fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ratings: v }) }), on);
  await page.reload();
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();
const table = (page: Page) => page.getByRole('table', { name: 'التقييمات' });

test.beforeEach(async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await flag(page, true);
});
test.afterEach(async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await flag(page, false);
});

test('filter the low ratings, hide an abusive comment with a reason, then show it again', async ({ page }) => {
  await follow(page, nav(page).getByRole('link', { name: 'التقييمات' }), /\/admin\/ratings$/);
  await expect(page.getByRole('heading', { level: 1, name: 'التقييمات' })).toBeVisible();
  await expect(table(page).getByRole('row')).toHaveCount(7); // header + 6
  await expect(table(page).getByRole('row').filter({ hasText: 'نورة الحربي' })).toContainText('بدون تعليق');
  await expect(table(page).getByRole('row').filter({ hasText: 'نورة الحربي' }).getByRole('button')).toHaveCount(0);

  await pick(page.getByRole('combobox', { name: 'تقييم المتجر', exact: true }), '2');
  await expect(table(page).getByRole('row')).toHaveCount(3); // سعد (1) and فهد (2)
  await expect(page.getByText('2 نجوم أو أقل').first()).toBeVisible();

  const row = table(page).getByRole('row').filter({ hasText: 'سعد العتيبي' });
  await row.getByRole('button', { name: /^إخفاء تعليق الطلب / }).click();
  const dialog = page.getByRole('dialog', { name: 'إخفاء التعليق؟' });
  await dialog.getByRole('button', { name: 'إخفاء التعليق' }).click();
  await expect(dialog.getByText('اكتب سبب الإخفاء.')).toBeVisible();
  await dialog.getByLabel('سبب الإخفاء').fill('إساءة لصاحب المتجر');
  await dialog.getByRole('button', { name: 'إخفاء التعليق' }).click();
  await expect(page.getByRole('status').getByText('أُخفي التعليق، ونجومه لا تزال تُحتسب في المتوسط.').last()).toBeVisible();
  await expect(row).toContainText('مخفي');
  await expect(row).toContainText('السبب: إساءة لصاحب المتجر');

  await pick(page.getByRole('combobox', { name: 'الظهور', exact: true }), 'true');
  await expect(table(page).getByRole('row')).toHaveCount(2);
  await row.getByRole('button', { name: /^إظهار تعليق الطلب / }).click();
  await expect(page.getByRole('status').getByText('أصبح التعليق ظاهرًا مرة أخرى.').last()).toBeVisible();
  await expect(row).not.toContainText('مخفي');
});

test('an admin without the ratings permission sees the denied state', async ({ page, context }) => {
  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);
  await page.goto('/admin/ratings');
  await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('the flag hides ratings', async ({ page }) => {
  await flag(page, false);
  await expect(nav(page).getByRole('link', { name: 'التقييمات' })).toHaveCount(0);
  await page.goto('/admin/ratings');
  await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
});
