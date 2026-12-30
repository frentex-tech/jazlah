import { expect, test, type Page } from '@playwright/test';
import { follow, signInAs } from './helpers';
import { pick, pickDate } from './pickers';

// #168 part B, from docs/contracts/v11-part5/visits.md. The mock seeds 9 bookings, `startsAt` ascending, 5 a page:
// 3 Jan completed (نورة), 4 Jan no_show (Al Wadi, no name), 5 Jan checked_in (فهد), 6 Jan expired (عبدالله),
// 7 Jan booked (the contract's محمد العتيبي, 16:00–19:00, 3 visitors, 50 SAR card) | 8 Jan pending_payment (سارة),
// 9 Jan cancelled by the customer (ماجد, refund pending), 10 Jan cancelled by the store (ريم, wallet refunded),
// 11 Jan booked (Al Wadi, free, خالد). Numbers: VS-4821 the contract's; سارة VS-4801, فهد 02, نورة 03, ماجد 04, ريم 05, عبدالله 06, Al Wadi 07/08.
// Read only, so the store never changes; the flag is turned off after each test.

const UI = { nav: 'زيارات المزارع', title: 'زيارات المزارع', notFound: 'الصفحة غير موجودة', empty: 'ما فيه زيارات', next: 'الصفحة التالية' } as const;
// §2, exactly.
const AR = { pending_payment: 'بانتظار الدفع', booked: 'مؤكدة', checked_in: 'تم الحضور', completed: 'تمت الزيارة', cancelled: 'ملغاة', no_show: 'لم يحضر', expired: 'انتهت مهلة الدفع' };
const BOOKING = '0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21';
const WADI = '7a2d3b9f-5c2e-4d4f-8b88-2e3f40516171';

async function flag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visits: v }) })).ok, on);
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'القائمة الرئيسية' }).first();
const table = (page: Page) => page.getByRole('table').first();
const dataRows = (page: Page) => table(page).getByRole('row').filter({ has: page.getByRole('link') });
const row = (page: Page, text: string) => dataRows(page).filter({ hasText: text });
const tab = (page: Page, name: string) => page.getByRole('tablist').getByRole('tab', { name, exact: true });

test.afterEach(async ({ page }) => {
  expect(await flag(page, false)).toBe(true);
});

test('flag off: no nav item, the list and the detail are not found, the API answers FEATURE_DISABLED', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  await page.goto('/admin');
  await expect(nav(page).getByRole('link', { name: UI.nav })).toHaveCount(0);
  await page.goto('/admin/visits');
  await expect(page.getByRole('status').filter({ hasText: UI.notFound })).toBeVisible();
  await page.goto(`/admin/visits/${BOOKING}`);
  await expect(page.getByRole('status').filter({ hasText: UI.notFound })).toBeVisible();
  await expect(page.getByText('محمد العتيبي')).toHaveCount(0);
  for (const url of ['/api/admin/visits', `/api/admin/visits/${BOOKING}`]) {
    const r = await page.evaluate(async (u) => { const res = await fetch(u); return { status: res.status, code: ((await res.json()) as { code?: string }).code }; }, url);
    expect(r).toEqual({ status: 404, code: 'FEATURE_DISABLED' });
  }
});

test('the list: startsAt ascending, contract labels, Riyadh times, plural visitors, free fee, refunds, paging', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin');
  await follow(page, nav(page).getByRole('link', { name: UI.nav }), /\/admin\/visits$/);
  await expect(page.getByRole('heading', { level: 1, name: UI.title })).toBeVisible();

  await expect(dataRows(page)).toHaveCount(5);
  // P5U-7: at 1440 every column fits the card, the status column is not cut.
  expect(await table(page).evaluate((el) => {
    for (let n: Element | null = el; n; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 1) return false;
    return true;
  })).toBe(true);
  const texts = await dataRows(page).allInnerTexts();
  expect(texts[0]).toContain('نورة القحطاني');
  expect(texts[4]).toContain('محمد العتيبي');
  const b = row(page, 'محمد العتيبي');
  // The number leads the row, left to right inside the RTL page.
  expect(texts[4]!.trimStart().startsWith('VS-4821')).toBe(true);
  await expect(b.getByRole('link', { name: /VS-4821/ }).locator('bdi[dir=ltr]')).toHaveText('VS-4821');
  await expect(b).toContainText(AR.booked);
  await expect(b).toContainText('الخميس'); // 2027-01-07
  await expect(b).toContainText('4:00 م'); // 13:00Z is 16:00 in Riyadh
  await expect(b).toContainText('7:00 م');
  await expect(b).toContainText('3 زوار');
  await expect(b).toContainText('50.00 ر.س');
  await expect(b).toContainText('بطاقة');
  await expect(b).toContainText('جزلة');
  await expect(row(page, 'نورة القحطاني')).toContainText('زائر واحد');
  await expect(row(page, '+966501234507')).toContainText('مجانية');
  await expect(row(page, '+966501234507')).toContainText('مزرعة الوادي');
  await expect(row(page, 'عبدالله الحربي')).toContainText(AR.expired);
  await expect(row(page, 'عبدالله الحربي')).toContainText('بلا استرداد');

  await page.getByRole('button', { name: UI.next }).click();
  await expect(page).toHaveURL(/cursor=/);
  await expect(dataRows(page)).toHaveCount(4);
  await expect(row(page, 'خالد بن عبدالرحمن بن سعود المطيري')).toBeVisible();
  // P5U2-4: a long name stays on one line, so name + phone fit inside the row with its padding.
  expect(await row(page, 'خالد بن عبدالرحمن بن سعود المطيري').evaluate((r) => {
    const box = r.getBoundingClientRect();
    return [...r.querySelectorAll('[role="cell"] *')].every((n) => {
      const b = n.getBoundingClientRect();
      return b.height === 0 || (b.top >= box.top + 4 && b.bottom <= box.bottom - 4);
    });
  })).toBe(true);
  await expect(row(page, 'ماجد الشمري')).toContainText('استرداد 50.00 ر.س · قيد الاسترداد');
  await expect(row(page, 'ريم السبيعي')).toContainText('تم الاسترداد');
  await expect(row(page, 'نورة القحطاني')).toHaveCount(0);
});

test('filters by status and vendor in the URL, and an empty range', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/visits');
  await expect(dataRows(page)).toHaveCount(5);

  await tab(page, AR.cancelled).click();
  await expect(page).toHaveURL(/status=cancelled/);
  await expect(dataRows(page)).toHaveCount(2);
  for (const t of await dataRows(page).allInnerTexts()) expect(t).toContain(AR.cancelled);

  await tab(page, 'الكل').click();
  await expect(page).not.toHaveURL(/status=/);
  await pick(page.getByRole('main').getByLabel('المتجر'), WADI);
  await expect(page).toHaveURL(new RegExp(`vendorId=${WADI}`));
  await expect(dataRows(page)).toHaveCount(2);
  for (const t of await dataRows(page).allInnerTexts()) expect(t).toContain('مزرعة الوادي');

  // A reload keeps the view.
  await page.reload();
  await expect(dataRows(page)).toHaveCount(2);

  await tab(page, AR.checked_in).click();
  await expect(page.getByText(UI.empty, { exact: true })).toBeVisible();
  await page.goto('/admin/visits');
  await pickDate(page.getByRole('main').getByLabel('من تاريخ'), '2027-02-01');
  await expect(page).toHaveURL(/from=2027-02-01/);
  await expect(page.getByText(UI.empty, { exact: true })).toBeVisible();
});

test('the detail: read only, every field, back to the list', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/visits?status=cancelled');
  await follow(page, row(page, 'ريم السبيعي').getByRole('link', { name: /VS-4805/ }), /\/admin\/visits\/.+/);
  const main = page.getByRole('main');
  await expect(page.getByRole('heading', { level: 1, name: /VS-4805/ })).toBeVisible();
  await expect(main).toContainText(AR.cancelled);
  await expect(main).toContainText('+966501234505');
  await expect(main).toContainText('10 زوار');
  await expect(main).toContainText('المحفظة');
  await expect(main).toContainText('المزرعة مغلقة للصيانة');
  await expect(main).toContainText('ألغاه');
  await expect(main).toContainText('تم الاسترداد');
  await expect(main).toContainText('أُنشئ الحجز');
  await expect(main).toContainText('أُلغي الحجز');
  await expect(main).toContainText('ما ينطبق على هذا الحجز'); // P5U2-3: a cancelled booking's credit
  // §11: no admin actions; the only button is back.
  await expect(main.getByRole('button')).toHaveText(['رجوع']);
  await follow(page, main.getByRole('button', { name: 'رجوع' }), /\/admin\/visits\?status=cancelled/);

  await page.goto(`/admin/visits/${BOOKING}`);
  await expect(page.getByRole('heading', { level: 1, name: /VS-4821/ })).toBeVisible();
  await expect(main).toContainText('محمد العتيبي');
  await expect(main).toContainText('مدفوع'); // payment captured
  await expect(main).toContainText('يصير متاح بعد تسجيل الحضور'); // booked: the fee credit is not earned yet

  // P5U-8: the booking's animals, read only (no cancel for the admin).
  await page.goto('/admin/visits/0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c02');
  await expect(page.getByRole('heading', { level: 1, name: /VS-4802/ })).toBeVisible();
  const animals = main.getByRole('region', { name: 'الحيوانات' }).getByRole('listitem');
  await expect(animals).toHaveCount(2);
  await expect(animals.first()).toContainText('AN-3101');
  await expect(animals.first()).toContainText('SA-1024');
  await expect(animals.first()).toContainText('عربون مدفوع');
  await expect(animals.nth(1)).toContainText('عربون مستحق');
  await expect(main).toContainText('انخصم مع أول حيوان انسجّل'); // P5U2-3: the first animal took the credit
  await expect(main.getByRole('button')).toHaveText(['رجوع']);
  await page.goto(`/admin/visits/${BOOKING}`);
  await expect(main.getByRole('region', { name: 'الحيوانات' })).toContainText('ما انسجّل أي حيوان من هذه الزيارة.');

  await page.goto('/admin/visits/00000000-0000-4000-8000-000000000000');
  await expect(main).toContainText('الحجز مو موجود');
});

test('an orders-only staff: the list loads, without the vendor filter (its vendors are the settings area\'s)', async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  // The staff mock's «-orders» token: only the `orders` area, so GET /api/admin/visits/vendors is PERMISSION_DENIED.
  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-orders' }]);
  await page.goto('/admin/visits');
  await expect(dataRows(page)).toHaveCount(5);
  await expect(page.getByRole('main').getByLabel('من تاريخ')).toBeVisible();
  await expect(page.getByRole('main').getByLabel('المتجر', { exact: true })).toHaveCount(0);
});
