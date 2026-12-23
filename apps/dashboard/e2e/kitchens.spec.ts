import { expect, test, type Page } from '@playwright/test';
import { addDays, riyadhToday } from '../src/lib/date';
import { follow, signInAs } from './helpers';

// KIT-DSH-1 scaffold: /admin/kitchens, /admin/kitchens/new, /admin/cooking and the /kitchen board, behind the `kitchens`
// flag. One mock store for the run: the flag is turned on here and off again after each test (other specs assume it off).

// Far from Riyadh (UTC+14): for part of the day the browser's own date is not Riyadh's, so the first day tab proves it.
test.use({ timezoneId: 'Pacific/Kiritimati' });

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kitchens: v }) })).ok, on);
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();
const h1 = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
const notFound = (page: Page) => expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
// The frame's day label «الجمعة 13 نوفمبر» (Intl's comma dropped), a calendar day formatted in UTC.
const dayLabel = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { ...opts, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`)).replace('،', '');

test.afterEach(async ({ page }) => {
  expect(await flag(page, false)).toBe(true);
});

test('with the flag off the kitchens pages are hidden and the kitchen panel says the service is off', async ({ page, context }) => {
  await signInAs(context, ['admin', 'kitchen']);
  await page.goto('/admin/vendors');
  await h1(page, 'المتاجر');
  await expect(nav(page).getByRole('link', { name: 'مهام الطبخ' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'المطابخ', exact: true })).toHaveCount(0);
  for (const url of ['/admin/kitchens', '/admin/kitchens/new', '/admin/cooking']) {
    await page.goto(url);
    await notFound(page);
  }

  await page.goto('/kitchen');
  await h1(page, 'لوحة المطبخ · اليوم');
  await expect(page.getByRole('status').filter({ hasText: 'خدمة الطبخ غير مفعّلة حاليًا' })).toBeVisible();
  await expect(nav(page).getByRole('link', { name: 'الطلبات الجارية' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('tab', { name: 'اليوم والقادم' })).toHaveCount(0);
});

test('with the flag on: kitchens from the vendors list, its links, and the cooking jobs day tabs in Riyadh time', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/vendors');
  await follow(page, page.getByRole('link', { name: 'المطابخ', exact: true }), /\/admin\/kitchens$/);
  await h1(page, 'المطابخ');
  await expect(nav(page).getByRole('link', { name: 'المتاجر' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('link', { name: 'إضافة مطبخ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'تصدير' })).toBeDisabled();

  await follow(page, page.getByRole('link', { name: 'عرض المهام' }), /\/admin\/cooking$/);
  await h1(page, 'مهام الطبخ');
  await expect(nav(page).getByRole('link', { name: 'مهام الطبخ' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('button', { name: 'إسناد يدوي' })).toBeVisible();
  const today = riyadhToday();
  const tabs = page.getByRole('tablist', { name: 'أيام المهام' }).getByRole('tab');
  await expect(tabs).toHaveCount(4);
  await expect(tabs.nth(0)).not.toContainText('،');
  await expect(tabs.nth(0)).toHaveText(`اليوم · ${dayLabel(today, { weekday: 'long', day: 'numeric', month: 'long' })}`);
  await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.nth(1)).toHaveText('غدًا');
  await expect(tabs.nth(2)).toHaveText(dayLabel(addDays(today, 2), { weekday: 'long', day: 'numeric' }));
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'false');

  await page.goto('/admin/kitchens');
  await follow(page, page.getByRole('link', { name: 'إضافة مطبخ' }), /\/admin\/kitchens\/new$/);
  await h1(page, 'مطبخ جديد');
  await expect(nav(page).getByRole('link', { name: 'المتاجر' })).toHaveAttribute('aria-current', 'page');
});

test('with the flag on the kitchen board switches between its tabs', async ({ page, context }) => {
  await signInAs(context, ['admin', 'kitchen']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/kitchen');
  await h1(page, 'لوحة المطبخ · اليوم');
  await expect(page.getByRole('button', { name: 'طباعة بطاقات التحضير' })).toBeVisible();
  const current = page.getByRole('tab', { name: 'اليوم والقادم' });
  const finished = page.getByRole('tab', { name: 'المنتهية' });
  await expect(current).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel').getByRole('region', { name: 'قيد الطبخ' })).toBeVisible();
  await finished.click();
  await expect(finished).toHaveAttribute('aria-selected', 'true');
  await expect(current).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByRole('tabpanel').getByRole('region', { name: 'قيد الطبخ' })).toHaveCount(0);
  await current.click();
  await expect(page.getByRole('tabpanel').getByRole('region', { name: 'قيد الطبخ' })).toBeVisible();
});

test('English renders the kitchens pages with dir=ltr', async ({ page, context }) => {
  await signInAs(context, ['admin', 'kitchen']);
  expect(await flag(page, true)).toBe(true);
  for (const [url, title, action] of [
    ['/en/admin/kitchens', 'Kitchens', 'Add kitchen'],
    ['/en/admin/kitchens/new', 'New kitchen', 'Cancel'],
    ['/en/admin/cooking', 'Cooking jobs', 'Assign manually'],
    ['/en/kitchen', 'Kitchen board · Today', 'Print prep cards'],
  ] as const) {
    await page.goto(url);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.getByRole('main').getByText(action, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByRole('tab', { name: 'Today and upcoming' })).toHaveAttribute('aria-selected', 'true');
});
