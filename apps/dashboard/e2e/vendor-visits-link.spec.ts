import { expect, test } from '@playwright/test';
import { follow, signInAs } from './helpers';

// #168 part B: the vendor page links to its farm-visit settings (visits.md §5.4), for staff with the `settings` area only.
// JAZLA is the one vendor with a fixed id in the admin-vendors mock; the visits settings mock uses the same id.
const JAZLA = '9e000000-0000-4000-8000-000000000001';
const LINK = 'إعدادات الزيارات';

test('«إعدادات الزيارات» opens the visits settings with that vendor\'s sheet', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto(`/admin/vendors/${JAZLA}`);
  await follow(page, page.getByRole('link', { name: LINK, exact: true }), new RegExp(`/admin/settings/visits\\?vendor=${JAZLA}$`));
  const sheet = page.getByRole('dialog', { name: 'زيارات جزلة' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByLabel('رسوم الزيارة (ر.س)')).toHaveValue('50.00');
});

test('a staff without the settings area sees no visits link', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  // The staff mock's «-vendors» token: the `vendors` area only, so the vendor page opens but not the visits settings.
  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-vendors' }]);
  await page.goto(`/admin/vendors/${JAZLA}`);
  await expect(page.getByText('المتجر نشط', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: LINK, exact: true })).toHaveCount(0);
});
