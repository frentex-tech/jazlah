import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './helpers';

// Mock (src/features/flags/backend.mock.ts): every flag starts off. One mock store for the run: the test turns its flag
// off again at the end.

const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();
const loyaltySwitch = (page: Page) => page.getByRole('switch', { name: 'الولاء والنقاط' });

test('a flag hides its nav item until an admin turns it on, after confirming', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin/settings/features');
  await expect(page.getByRole('heading', { level: 1, name: 'الميزات' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'الميزات' })).toHaveAttribute('aria-current', 'page');
  await expect(nav(page).getByRole('link', { name: 'الولاء والنقاط' })).toHaveCount(0);
  await expect(nav(page).getByRole('link', { name: 'سهم الخير' })).toHaveCount(0);

  // Cancelling the confirmation changes nothing.
  await loyaltySwitch(page).click();
  await page.getByRole('dialog').getByRole('button', { name: 'إلغاء' }).click();
  await expect(loyaltySwitch(page)).toHaveAttribute('aria-checked', 'false');

  await loyaltySwitch(page).click();
  await expect(page.getByRole('dialog', { name: 'تفعيل الولاء والنقاط؟' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'تفعيل' }).click();
  await expect(loyaltySwitch(page)).toHaveAttribute('aria-checked', 'true');
  await expect(nav(page).getByRole('link', { name: 'الولاء والنقاط' })).toBeVisible();
  await expect(nav(page).getByRole('link', { name: 'سهم الخير' })).toHaveCount(0);

  await loyaltySwitch(page).click();
  await page.getByRole('dialog', { name: 'إيقاف الولاء والنقاط؟' }).getByRole('button', { name: 'إيقاف' }).click();
  await expect(loyaltySwitch(page)).toHaveAttribute('aria-checked', 'false');
  await expect(nav(page).getByRole('link', { name: 'الولاء والنقاط' })).toHaveCount(0);
});
