import { expect, test } from '@playwright/test';
import { signInAs } from './helpers';

// Mock (src/features/vendor-schedule/backend.mock.ts): 14 days, Friday off, 40 orders at most, day 0 has 6 orders booked.
// The store's state is shared by the server, so each test puts back what it changed.

test('the store sets its week and its orders a day, never above the agreed limit', async ({ page, context }) => {
  await signInAs(context, ['vendor']);
  await page.goto('/vendor/schedule');
  await expect(page.getByRole('heading', { level: 1, name: 'المواعيد' })).toBeVisible();
  const week = page.getByRole('group', { name: 'أسبوع العمل' });
  await expect(week.getByRole('switch')).toHaveCount(7);
  await expect(week.getByRole('switch', { name: 'الجمعة' })).toHaveAttribute('aria-checked', 'false');

  const orders = page.getByLabel('أقصى عدد طلبات في اليوم');
  await orders.fill('41');
  await page.getByRole('button', { name: 'حفظ الأسبوع' }).click();
  await expect(page.getByText('اكتب رقمًا من 1 إلى 40')).toBeVisible();

  await orders.fill('20');
  await page.getByRole('button', { name: 'حفظ الأسبوع' }).click();
  await expect(page.getByText('من 20 طلب').first()).toBeVisible();
  await page.reload();
  await expect(orders).toHaveValue('20');
  await orders.fill('');
  await page.getByRole('button', { name: 'حفظ الأسبوع' }).click();
  await expect(page.getByText('من 40 طلب').first()).toBeVisible();
});

test('closing a day with orders asks first, and says the orders stay', async ({ page, context }) => {
  await signInAs(context, ['vendor']);
  await page.goto('/vendor/schedule');
  // Whatever weekday it is, today is opened first.
  const today = page.getByRole('listitem').filter({ hasText: '6 من 40 طلب' }).getByRole('switch');
  if ((await today.getAttribute('aria-checked')) === 'false') await today.click();
  await expect(today).toHaveAttribute('aria-checked', 'true');
  await today.click();
  await expect(page.getByRole('dialog')).toContainText('باقية كما هي');
  await page.getByRole('button', { name: 'إغلاق اليوم' }).click();
  await expect(today).toHaveAttribute('aria-checked', 'false');
  await today.click();
  await expect(today).toHaveAttribute('aria-checked', 'true');
});
