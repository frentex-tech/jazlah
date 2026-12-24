import { expect, test, type Page } from '@playwright/test';
import { addDays, riyadhToday } from '../src/lib/date';
import { follow, getJson, kitchensFlag as flag, signInAs } from './helpers';

// KIT-DSH-1 scaffold: /admin/kitchens, /admin/kitchens/new, /admin/cooking and the /kitchen board, behind the `kitchens`
// flag. One mock store for the run: the flag is turned on here and off again after each test (other specs assume it off).

// Far from Riyadh (UTC+14): for part of the day the browser's own date is not Riyadh's, so the first day tab proves it.
test.use({ timezoneId: 'Pacific/Kiritimati' });

const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();
const h1 = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
const notFound = (page: Page) => expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
// The frame's day label «الجمعة 13 نوفمبر» (Intl's comma dropped), a calendar day formatted in UTC.
const dayLabel = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { ...opts, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`)).replace('،', '');

test.afterEach(async ({ page, context }) => {
  await signInAs(context, ['admin', 'kitchen']); // a test may have left a «-limited» token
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
  await expect(nav(page).getByRole('button', { name: 'تسجيل الخروج' })).toBeEnabled();
  expect(await page.evaluate(async () => (await fetch('/api/kitchen/jobs/finished')).status)).toBe(404);
});

test('a «-limited» admin gets the denied state; the kitchen board needs a kitchen session', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/kitchen');
  await expect(page).toHaveURL(/\/login\?panel=kitchen/);

  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);
  for (const [url, title] of [['/admin/kitchens', 'المطابخ'], ['/admin/cooking', 'مهام الطبخ']] as const) {
    await page.goto(url);
    await h1(page, title);
    await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
  }
  await expect(page.getByRole('button', { name: 'إسناد يدوي' })).toHaveCount(0);
});

test('with the flag on: kitchens from the vendors list, its links, and the cooking jobs day tabs in Riyadh time', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/vendors');
  await follow(page, page.getByRole('link', { name: 'المطابخ', exact: true }), /\/admin\/kitchens$/);
  await h1(page, 'المطابخ');
  await expect(nav(page).getByRole('link', { name: 'المتاجر' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('link', { name: 'إضافة مطبخ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'تصدير' })).toBeEnabled();

  await follow(page, page.getByRole('link', { name: 'عرض المهام' }), /\/admin\/cooking$/);
  await h1(page, 'مهام الطبخ');
  await expect(nav(page).getByRole('link', { name: 'مهام الطبخ' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('button', { name: 'إسناد يدوي' })).toBeVisible();
  const today = riyadhToday();
  const { days } = await getJson<{ days: { date: string; count: number }[] }>(page, '/api/admin/cooking-jobs/summary');
  const count = (i: number) => days.find((d) => d.date === addDays(today, i))?.count ?? 0;
  const tabs = page.getByRole('group', { name: 'أيام المهام' }).getByRole('button');
  await expect(tabs).toHaveCount(4);
  await expect(tabs.nth(0)).not.toContainText('،');
  // Each tab ends with its day's job count.
  await expect(tabs.nth(0)).toHaveText(`اليوم · ${dayLabel(today, { weekday: 'long', day: 'numeric', month: 'long' })}${count(0)}`);
  await expect(tabs.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(tabs.nth(1)).toHaveText(`غدًا${count(1)}`);
  await expect(tabs.nth(2)).toHaveText(`${dayLabel(addDays(today, 2), { weekday: 'long', day: 'numeric' })}${count(2)}`);
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(tabs.nth(0)).toHaveAttribute('aria-pressed', 'false');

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
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(url.endsWith('/cooking') ? new RegExp(`^${title} · `) : title);
    await expect(page.getByRole('main').getByText(action, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByRole('tab', { name: 'Today and upcoming' })).toHaveAttribute('aria-selected', 'true');
});
