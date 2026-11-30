import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './helpers';

/** Clicks the row's last plain cell (no link there), retrying a click that lands before hydration. */
async function openFromRow(page: Page, table: string, url: RegExp) {
  const cell = page.getByRole('table', { name: table }).getByRole('row').nth(1).getByRole('cell').filter({ hasNot: page.locator('a,button') }).last();
  await expect(async () => {
    if (!url.test(page.url())) await cell.click({ timeout: 2_000 });
    await expect(page).toHaveURL(url, { timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
}

for (const [panel, path, table, url] of [
  ['admin', '/admin/vendors', 'المتاجر', /\/admin\/vendors\/[^/]+$/],
  ['admin', '/admin/catalog/products', 'المنتجات', /\/admin\/catalog\/products\/[^/]+$/],
  ['admin', '/admin/marketing/coupons', 'الكوبونات', /\/admin\/marketing\/coupons\/[^/]+$/],
  ['vendor', '/vendor/products', 'منتجاتي', /\/vendor\/products\/[^/]+(\/review)?$/],
] as const) {
  test(`a click anywhere on a row opens its detail: ${path}`, async ({ page, context }) => {
    await signInAs(context, [panel]);
    await page.goto(path);
    await openFromRow(page, table, url);
  });
}

test('a review queue row opens its review dialog', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/catalog/review');
  const cell = page.getByRole('row').nth(1).getByRole('cell').filter({ hasNot: page.locator('a,button') }).last();
  await expect(async () => {
    await cell.click({ timeout: 2_000 });
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
});

test('the vendor side nav names the panel and the store', async ({ page, context }) => {
  await signInAs(context, ['vendor']);
  await page.goto('/vendor');
  const nav = page.getByRole('navigation', { name: 'القائمة الرئيسية' });
  await expect(nav.getByText('البائع', { exact: true })).toBeVisible();
  await expect(nav.getByText('متجرك')).toBeVisible();
});
