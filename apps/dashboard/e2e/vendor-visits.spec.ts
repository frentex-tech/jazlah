import { expect, test, type Locator, type Page } from '@playwright/test';
import { addDays, riyadhToday } from '../src/lib/date';
import { sar } from '../src/lib/money';
import { follow, getJson, signInAs } from './helpers';
import { pickDate } from './pickers';

// #168 part A: the vendor's farm visits (visits.md §3.4–§3.6, §5.3; animals.md §4) on the mock
// (src/features/visits/backend.mock.ts), seeded relative to Riyadh today: today booked 16:00 (محمد العتيبي, 3, card),
// booked 00:00 (فهد القحطاني, 2, wallet, kept: no-show offered at any hour), checked_in 09:00 (عبدالرحمن الدوسري, 4); tomorrow booked with no name (1);
// yesterday completed with animal SA-4471 and a no_show; today+3 customer-cancelled; today+4 kept under a date override;
// today+8 free; Fridays closed by a weekday override. One mock store per server, and this file's tests run in order on
// one worker (file-level parallelism): each test owns its bookings (1 check-in, 2 cancel, 3 animals) and puts back the days, slots and settings
// it changes. The `visits` flag is turned on per test and off after each (other specs assume it off).

// The currency labels are matched by their start: the SAR sign in them is the messages' choice.
const today = riyadhToday();
const booking = (n: number) => `5a000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const WEEKDAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const weekdayOf = (date: string) => WEEKDAY[new Date(`${date}T00:00:00Z`).getUTCDay()]!;
/** The Saturday that starts the week of `date` (the calendar's weeks run Saturday → Friday). */
const weekStart = (date: string) => addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 1) % 7));
const dayName = (date: string, locale = 'ar') =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

const nav = (page: Page) => page.getByRole('navigation', { name: /^(القائمة الرئيسية|Main menu)$/ }).first();
const h1 = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
const panel = (page: Page) => page.getByRole('tabpanel');
const section = (page: Page, heading: string) => page.locator('section').filter({ has: page.getByRole('heading', { name: heading, exact: true }) });
/** The value of a «key: value» row (features/feed/kv.tsx); `has` is relative to the row, so built from the page. */
const kv = (scope: Page | Locator, key: string) =>
  scope.locator('dl > div').filter({ has: ('goto' in scope ? scope : scope.page()).locator('dt').getByText(key, { exact: true }) }).locator('dd');

/** Turns the `visits` flag on or off through the admin API; true when the store took it. */
async function visitsFlag(page: Page, on: boolean) {
  if (!page.url().includes('/admin')) await page.goto('/admin');
  return page.evaluate(async (v) => (await fetch('/api/admin/settings/features', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visits: v }) })).ok, on);
}

/** Signed in as admin + vendor with the flag on, on the calendar (reached from the nav, as a vendor does). */
async function calendar(page: Page, context: Parameters<typeof signInAs>[0], locale = '') {
  await signInAs(context, ['admin', 'vendor']);
  expect(await visitsFlag(page, true)).toBe(true);
  await page.goto(`${locale}/vendor`);
  await follow(page, nav(page).getByRole('link', { name: locale ? 'Visits & livestock' : 'الزيارات والمواشي' }), /\/vendor\/visits$/);
  await expect(page.getByRole('tab')).toHaveCount(7);
}

/** Pages to the week of `date` from this week and selects its column. */
async function selectDay(page: Page, date: string) {
  for (let i = 0; i < (Date.parse(weekStart(date)) - Date.parse(weekStart(today))) / (7 * 86_400_000); i++) await page.getByRole('button', { name: 'الأسبوع التالي' }).click();
  const tab = page.getByRole('tab').nth((new Date(`${date}T00:00:00Z`).getUTCDay() + 1) % 7);
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await expect(panel(page).getByRole('heading')).toContainText(dayName(date));
  return tab;
}

test.afterEach(async ({ page, context }) => {
  await signInAs(context, ['admin', 'vendor']); // a test may have left a «-novisits» token
  expect(await visitsFlag(page, false)).toBe(true);
});

test('flag off: no visits nav item, the pages are not found, the API says FEATURE_DISABLED', async ({ page, context }) => {
  await signInAs(context, ['admin', 'vendor']);
  expect(await visitsFlag(page, false)).toBe(true);
  await page.goto('/vendor');
  await expect(nav(page).getByRole('link', { name: 'المنتجات' }).or(nav(page).getByRole('link').first())).toBeVisible();
  await expect(nav(page).getByRole('link', { name: 'الزيارات والمواشي' })).toHaveCount(0);
  for (const url of ['/vendor/visits', `/vendor/visits/${booking(1)}`, '/vendor/visits/slots', '/vendor/visits/settings']) {
    await page.goto(url);
    await expect(page.getByRole('status').filter({ hasText: 'الصفحة غير موجودة' })).toBeVisible();
  }
  const res = await page.evaluate(async () => {
    const r = await fetch('/api/vendor/visits/settings');
    return { status: r.status, code: (await r.json()).code };
  });
  expect(res).toEqual({ status: 404, code: 'FEATURE_DISABLED' });
});

test('flag on: the week, today in the day panel in Riyadh 12 h time with visitor plurals, other days and weeks', async ({ page, context }) => {
  await calendar(page, context);
  await h1(page, 'جدول الزيارات');
  await expect(nav(page).getByRole('link', { name: 'الزيارات والمواشي' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText(`${dayName(weekStart(today))} – ${dayName(addDays(weekStart(today), 6))}`)).toBeVisible();

  // Today is selected first; its three shown bookings (the cancelled ones stay on their detail).
  const p = panel(page);
  await expect(p.getByRole('heading')).toHaveText(`اليوم ${dayName(today)}`);
  await expect(p.getByRole('link')).toHaveCount(3);
  await expect(p.getByRole('link', { name: /4:00 م · محمد العتيبي/ })).toContainText('3 زوار');
  await expect(p.getByRole('link', { name: /12:00 ص · فهد القحطاني/ })).toContainText('زائران');
  await expect(p.getByRole('link', { name: /9:00 ص · عبدالرحمن الدوسري/ })).toContainText('4 زوار');
  const text = await p.innerText();
  expect(text).not.toContain('16:00');
  expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}|T\d{2}:/);

  // Fridays are closed by the store's weekday override, unless a date override opens one (today+4 is open).
  if (addDays(weekStart(today), 6) !== addDays(today, 4)) await expect(page.getByRole('tab').nth(6)).toContainText('مغلق');

  // Another day: tomorrow's one visitor with no name (pages on if tomorrow starts the next week).
  const tomorrow = addDays(today, 1);
  await selectDay(page, tomorrow);
  if (weekdayOf(tomorrow) !== 'fri') await expect(p.getByRole('link', { name: /9:00 ص · عميل/ })).toContainText('زائر واحد');

  // Next and previous week.
  await page.goto('/vendor/visits');
  await page.getByRole('button', { name: 'الأسبوع التالي' }).click();
  const next = addDays(weekStart(today), 7);
  await expect(page.getByText(`${dayName(next)} – ${dayName(addDays(next, 6))}`)).toBeVisible();
  if (addDays(next, 6) !== addDays(today, 4)) await expect(page.getByRole('tab').nth(6)).toContainText('مغلق');
  await page.getByRole('button', { name: 'الأسبوع السابق' }).click();
  await page.getByRole('button', { name: 'الأسبوع السابق' }).click();
  const prev = addDays(weekStart(today), -7);
  await expect(page.getByText(`${dayName(prev)} – ${dayName(addDays(prev, 6))}`)).toBeVisible();

  // English: «3 visitors», «4:00 PM».
  await page.goto('/en/vendor/visits');
  await expect(p.getByRole('link', { name: /4:00 PM · محمد العتيبي/ })).toContainText('3 visitors');
  await expect(p.getByRole('link', { name: /12:00 AM · فهد القحطاني/ })).toContainText('2 visitors');
});

test('at 390 px the week scrolls inside its strip, never the page (QA P5U-2)', async ({ page, context }) => {
  await calendar(page, context);
  await page.setViewportSize({ width: 390, height: 844 }); // after the nav: at this width it sits in the menu
  await expect(page.getByRole('tab').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const strip = page.getByRole('tablist');
  expect(await strip.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true); // the days scroll sideways inside
});

test('at 1440 px the week strip opens on the chosen day (today), not on the past days (QA P5U2-2)', async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await calendar(page, context);
  // Clipped by the strip's own scroll box counts as out of view.
  await expect(page.getByRole('tablist').getByRole('tab', { selected: true })).toBeInViewport({ ratio: 1 });
});

test('close an empty day and open it again; closing a day with bookings says they are kept', async ({ page, context }) => {
  await calendar(page, context);
  const free = [2, 5, 6, 7].map((n) => addDays(today, n)).find((d) => weekdayOf(d) !== 'fri')!;
  const tab = await selectDay(page, free);
  await expect(panel(page)).toContainText('ما فيه حجوزات في هذا اليوم.');
  await panel(page).getByRole('button', { name: 'إغلاق اليوم' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(`إغلاق ${dayName(free)}؟`);
  await expect(dialog).toContainText('العملاء ما يقدرون يحجزون زيارة في هذا اليوم.');
  await dialog.getByRole('button', { name: 'إغلاق اليوم' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(`تم إغلاق ${dayName(free)}.`)).toBeVisible();
  await expect(tab).toContainText('مغلق');
  await expect(panel(page)).toContainText('هذا اليوم مقفل للزيارات.');

  await panel(page).getByRole('button', { name: 'فتح اليوم' }).click();
  await expect(page.getByText(`تم فتح ${dayName(free)}.`)).toBeVisible();
  await expect(tab).not.toContainText('مغلق');
  await expect(panel(page).getByRole('button', { name: 'إغلاق اليوم' })).toBeVisible();

  // A day with one active booking: the dialog says it stays. Dismissed, so nothing changes.
  const busy = [1, 4].map((n) => addDays(today, n)).find((d) => weekdayOf(d) !== 'fri')!;
  await page.goto('/vendor/visits');
  await selectDay(page, busy);
  await panel(page).getByRole('button', { name: 'إغلاق اليوم' }).click();
  await expect(dialog).toContainText('عندك حجز واحد فيه، ويبقى مثل ما هو، وتقدر تلغيه من تفاصيله.'); // QA P5U-4: singular agreement
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  // A week with no bookings keeps its columns, says it is empty, and its days can be closed.
  const far = [21, 20].map((n) => addDays(today, n)).find((d) => weekdayOf(d) !== 'fri')!;
  await page.goto('/vendor/visits');
  const farTab = await selectDay(page, far);
  await expect(page.getByRole('status').filter({ hasText: 'ما فيه زيارات هذا الأسبوع' })).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(7);
  await expect(page.getByRole('button', { name: 'تصدير' })).toBeDisabled();
  await expect(panel(page)).toContainText('ما فيه حجوزات في هذا اليوم.');
  await panel(page).getByRole('button', { name: 'إغلاق اليوم' }).click();
  await dialog.getByRole('button', { name: 'إغلاق اليوم' }).click();
  await expect(farTab).toContainText('مغلق');
  await panel(page).getByRole('button', { name: 'فتح اليوم' }).click();
  await expect(farTab).not.toContainText('مغلق');
});

test('booking detail: status, phone, fee; check-in equals a fresh GET; cancel needs a reason and refunds', async ({ page, context }) => {
  await calendar(page, context);
  await expect(panel(page).getByRole('link', { name: /4:00 م · محمد العتيبي/ })).toContainText('VS-4821');
  await follow(page, panel(page).getByRole('link', { name: /4:00 م · محمد العتيبي/ }), new RegExp(`/vendor/visits/${booking(1)}$`));
  await h1(page, 'حجز زيارة VS-4821');
  const card = section(page, 'الحجز');
  await expect(kv(card, 'الحالة')).toHaveText('مؤكدة');
  await expect(kv(card, 'الوقت')).toHaveText('4:00 م – 7:00 م');
  await expect(kv(card, 'عدد الزوار')).toHaveText('3 زوار');
  await expect(page.locator('a[href="tel:+966500000011"]')).toBeVisible();
  await expect(kv(page, 'رسوم الزيارة')).toHaveText(sar(5000, 'ar'));
  await expect(kv(page, 'طريقة الدفع')).toHaveText('بطاقة');
  // Its no-show depends on the clock (offered from 16:00), so only check-in and cancel are asserted.
  await expect(page.getByRole('button', { name: 'إلغاء الزيارة' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'تسجيل الحيوان' })).toHaveCount(0);

  const answer = page.waitForResponse((r) => r.url().endsWith(`/api/vendor/visits/${booking(1)}/check-in`) && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'تسجيل الحضور' }).click();
  const posted = await (await answer).json();
  await expect(kv(card, 'الحالة')).toHaveText('تم الحضور');
  await expect(page.getByRole('link', { name: 'تسجيل الحيوان' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'تسجيل الحضور' })).toHaveCount(0);
  expect(posted).toEqual(await getJson(page, `/api/vendor/visits/${booking(1)}`));
  const shown = await page.locator('main').innerText();
  await page.reload();
  await expect(kv(card, 'الحالة')).toHaveText('تم الحضور');
  expect(await page.locator('main').innerText()).toBe(shown);

  // Cancel the wallet booking: an empty or one-letter reason is refused, the refund is shown.
  await page.goto('/vendor/visits');
  await follow(page, panel(page).getByRole('link', { name: /فهد القحطاني/ }), new RegExp(`/vendor/visits/${booking(2)}$`));
  await expect(kv(card, 'الحالة')).toHaveText('مؤكدة');
  await expect(kv(card, 'الوقت')).toHaveText('12:00 ص – 3:00 ص');
  await expect(page.getByRole('button', { name: 'لم يحضر' })).toBeVisible(); // started at 00:00: at any hour of today
  await page.getByRole('button', { name: 'إلغاء الزيارة' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'إلغاء الزيارة' }).click();
  await expect(dialog).toContainText('اكتب سبب من 2 إلى 300 حرف.');
  await dialog.getByLabel('سبب الإلغاء').fill('ظ');
  await dialog.getByRole('button', { name: 'إلغاء الزيارة' }).click();
  await expect(dialog).toContainText('اكتب سبب من 2 إلى 300 حرف.');
  await dialog.getByLabel('سبب الإلغاء').fill('ظرف طارئ في المزرعة');
  await dialog.getByRole('button', { name: 'إلغاء الزيارة' }).click();
  await expect(dialog).toBeHidden();
  await expect(kv(card, 'الحالة')).toHaveText('ملغاة');
  await expect(kv(card, 'ألغاها')).toHaveText('المتجر');
  await expect(kv(card, 'سبب الإلغاء')).toHaveText('ظرف طارئ في المزرعة');
  await expect(kv(page, 'المبلغ المسترد')).toHaveText(`${sar(5000, 'ar')}تم الاسترداد`);
  await expect(page.getByRole('button', { name: /إلغاء الزيارة|تسجيل الحضور|لم يحضر/ })).toHaveCount(0);
  await expect(kv(page, 'خصم الرسوم من سعر الحيوان')).toHaveText('ما ينطبق على هذا الحجز'); // QA P5U-5: refunded, not «متاح»
  await page.reload();
  await expect(kv(card, 'الحالة')).toHaveText('ملغاة');

  // Tomorrow's booking: neither check-in nor no-show yet, only cancel.
  await page.goto('/vendor/visits');
  await selectDay(page, addDays(today, 1));
  await follow(page, panel(page).getByRole('link', { name: /عميل/ }), new RegExp(`/vendor/visits/${booking(4)}$`));
  await expect(kv(card, 'الحالة')).toHaveText('مؤكدة');
  await expect(page.getByRole('button', { name: 'إلغاء الزيارة' })).toBeVisible();
  await expect(page.getByRole('button', { name: /تسجيل الحضور|لم يحضر/ })).toHaveCount(0);
});

test('register animals from a checked-in booking: checks, sizes, duplicate tag, deposit 0, cancel one', async ({ page, context }) => {
  const run = String(Date.now() % 1_000_000);
  const [first, second] = [`SA-${run}1`, `SA-${run}2`];
  const detail = new RegExp(`/vendor/visits/${booking(3)}$`);
  await calendar(page, context);
  await follow(page, panel(page).getByRole('link', { name: /عبدالرحمن الدوسري/ }), detail);
  await expect(kv(section(page, 'الحجز'), 'الحالة')).toHaveText('تم الحضور');
  await expect(section(page, 'الحيوانات')).toContainText('ما انسجّل أي حيوان من هذه الزيارة للحين.');
  await follow(page, page.getByRole('link', { name: 'تسجيل الحيوان' }), /\/animal$/);
  await h1(page, 'تسجيل حيوان');
  await expect(section(page, 'العميل')).toContainText('عبدالرحمن الدوسري');
  const submit = page.getByRole('button', { name: 'تسجيل الحيوان' });

  // Empty: the product, tag and price are asked for.
  await submit.click();
  await expect(page.getByText('اختر المنتج والحجم.')).toBeVisible();
  await expect(page.getByText('اكتب رقم الأذن، بحد أقصى 32 حرف.')).toBeVisible();
  await expect(page.getByText('اكتب السعر المتفق عليه.')).toBeVisible();

  // A product shows its sizes; a one-size product picks it.
  await expect(page.getByRole('radio', { name: 'جذع' })).toHaveCount(0);
  await page.getByRole('radio', { name: 'حري' }).click();
  await expect(page.getByRole('radio', { name: 'حاشي' })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: 'نعيمي' }).click();
  await expect(page.getByRole('radio', { name: 'جذع' })).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByRole('radio', { name: 'ثني' })).toBeVisible();
  await page.getByRole('radio', { name: 'ثني' }).click();
  await expect(page.getByText('اختر المنتج والحجم.')).toHaveCount(0);

  // Deposit above the price.
  await page.getByLabel('رقم الأذن').fill(first);
  await page.getByLabel(/^السعر \(/).fill('1500');
  await page.getByLabel(/^العربون \(/).fill('2000');
  await submit.click();
  await expect(page.getByText('العربون ما يزيد عن السعر.')).toBeVisible();
  await page.getByLabel(/^العربون \(/).fill('300');
  await submit.click();
  await expect(page).toHaveURL(detail);
  await expect(page.getByText(`تم تسجيل الحيوان ${first}، ووصل للعميل إشعار.`)).toBeVisible();
  const row = (tag: string) => section(page, 'الحيوانات').getByRole('listitem').filter({ hasText: tag });
  await expect(row(first)).toContainText('عربون مستحق');
  await expect(row(first)).toContainText(sar(150000, 'ar'));
  // QA P5U-5: the credit went to this first animal, so the booking no longer offers it.
  await expect(kv(page, 'خصم الرسوم من سعر الحيوان')).toHaveText('انخصم مع أول حيوان انسجّل');

  // The seeded animal's tag is taken; then deposit 0 is paid at once.
  await follow(page, page.getByRole('link', { name: 'تسجيل الحيوان' }), /\/animal$/);
  await page.getByRole('radio', { name: 'حري' }).click();
  await page.getByLabel('رقم الأذن').fill('SA-4471');
  await page.getByLabel(/^السعر \(/).fill('900');
  await page.getByLabel(/^العربون \(/).fill('0');
  await submit.click();
  await expect(page.getByText('رقم الأذن مستخدم لحيوان آخر.')).toBeVisible();
  await expect(page).toHaveURL(/\/animal$/);
  await page.getByLabel('رقم الأذن').fill(second);
  await submit.click();
  await expect(page).toHaveURL(detail);
  await expect(row(second)).toContainText('عربون مدفوع');
  await expect(row(first)).toContainText('عربون مستحق');

  // Cancel the first one with a note (3 letters at least).
  await row(first).getByRole('button', { name: `إلغاء الحيوان ${first}؟` }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('السبب').fill('لا');
  await dialog.getByRole('button', { name: 'إلغاء الحيوان' }).click();
  await expect(dialog).toContainText('اكتب سبب من 3 إلى 300 حرف.');
  await dialog.getByLabel('السبب').fill('العميل غيّر رأيه');
  await dialog.getByRole('button', { name: 'إلغاء الحيوان' }).click();
  await expect(dialog).toBeHidden();
  await expect(row(first)).toContainText('ملغى');
  await expect(row(first).getByRole('button')).toHaveCount(0);
  await expect(row(second)).toContainText('عربون مدفوع');
});

test('slots: edit a weekday with a bad slot, save, back to the default; add and remove a date override', async ({ page, context }) => {
  await calendar(page, context);
  await follow(page, page.getByRole('navigation', { name: 'صفحات الزيارات' }).getByRole('link', { name: 'المواعيد' }), /\/vendor\/visits\/slots$/);
  await h1(page, 'مواعيد الزيارات');
  const sat = section(page, 'أيام الأسبوع').getByRole('listitem').filter({ hasText: 'السبت' });
  await expect(sat).toContainText('الافتراضي من المنصة');
  await expect(sat).toContainText('9:00 ص – 12:00 م · السعة 20');
  await sat.getByRole('button', { name: 'تعديل' }).click();
  await sat.getByRole('button', { name: 'إضافة موعد' }).click();
  const third = sat.getByRole('list').getByRole('listitem').nth(2);
  await third.getByLabel('من').fill('20:00');
  await third.getByLabel('إلى').fill('19:00');
  await third.getByLabel('السعة (زوار)').fill('5');
  await sat.getByRole('button', { name: 'حفظ' }).click();
  await expect(sat.getByRole('alert')).toHaveText('بداية كل موعد لازم تكون قبل نهايته.');
  await third.getByLabel('إلى').fill('21:00');
  await sat.getByRole('button', { name: 'حفظ' }).click();
  await expect(page.getByText('تم حفظ المواعيد.')).toBeVisible();
  await expect(sat).toContainText('مخصّص');
  await expect(sat).toContainText('8:00 م – 9:00 م · السعة 5');
  await page.reload();
  await expect(sat).toContainText('8:00 م – 9:00 م · السعة 5');

  await sat.getByRole('button', { name: 'تعديل' }).click();
  await sat.getByRole('button', { name: 'رجوع للافتراضي' }).click();
  await expect(page.getByText('السبت رجع للافتراضي.')).toBeVisible();
  await expect(sat).toContainText('الافتراضي من المنصة');
  await expect(sat).not.toContainText('السعة 5');

  // A date override: today+10 closed, listed, then removed.
  const day = addDays(today, 10);
  const dates = section(page, 'أيام محددة');
  await dates.getByRole('button', { name: 'إضافة يوم' }).click();
  await pickDate(dates.getByLabel('اليوم', { exact: true }), day);
  await dates.getByRole('button', { name: 'حفظ' }).click();
  await expect(page.getByText('تم حفظ المواعيد.')).toBeVisible();
  const longDay = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
  const item = dates.getByRole('listitem').filter({ hasText: longDay });
  await expect(item).toContainText('مغلق');
  await item.getByRole('button', { name: 'حذف' }).click();
  await expect(item).toHaveCount(0);
});

test('settings: fee and credit saved and kept after a reload; a latitude outside the kingdom is refused', async ({ page, context }) => {
  await calendar(page, context);
  await follow(page, page.getByRole('navigation', { name: 'صفحات الزيارات' }).getByRole('link', { name: 'الإعدادات' }), /\/vendor\/visits\/settings$/);
  await h1(page, 'إعدادات الزيارات');
  const fee = page.getByLabel(/^الرسوم \(/);
  const credit = page.getByRole('switch', { name: 'خصم الرسوم من سعر الحيوان' });
  const save = page.getByRole('button', { name: 'حفظ الإعدادات' });
  await expect(fee).toHaveValue('50.00');
  await expect(credit).toHaveAttribute('aria-checked', 'true');
  await fee.fill('1001');
  await save.click();
  await expect(page.getByText(/^مبلغ من 0 إلى 1,000 /)).toBeVisible();
  await fee.fill('75');
  await credit.click();
  await save.click();
  await expect(page.getByText('تم حفظ إعدادات الزيارات.')).toBeVisible();
  await page.reload();
  await expect(fee).toHaveValue('75.00');
  await expect(credit).toHaveAttribute('aria-checked', 'false');

  // Arrival instructions (AR/EN, optional): the seed has Arabic only; English is added, kept after a reload, then cleared.
  const ar = page.getByLabel('تعليمات الوصول (عربي)');
  const en = page.getByLabel('تعليمات الوصول (إنجليزي)');
  await expect(ar).toHaveValue('ادخل من البوابة الشمالية واتصل عند الوصول.');
  await expect(en).toHaveValue('');
  await en.fill('Use the north gate.');
  await save.click();
  await expect(page.getByText('تم حفظ إعدادات الزيارات.').first()).toBeVisible();
  await page.reload();
  await expect(en).toHaveValue('Use the north gate.');
  await en.fill('');
  await save.click();
  await expect(page.getByText('تم حفظ إعدادات الزيارات.').first()).toBeVisible();

  await page.getByLabel('خط العرض').fill('40');
  await save.click();
  await expect(page.getByText('خط عرض داخل المملكة، من 16 إلى 33.')).toBeVisible();
  await page.getByLabel('خط العرض').fill('24.7136');
  await fee.fill('50');
  await credit.click();
  await save.click();
  await expect(page.getByText('تم حفظ إعدادات الزيارات.')).toBeVisible();
  await page.reload();
  await expect(fee).toHaveValue('50.00');
  await expect(credit).toHaveAttribute('aria-checked', 'true');
});

test('a store without visits enabled: the calendar says so; the settings read with the notice', async ({ page, context }) => {
  await signInAs(context, ['admin', 'vendor']);
  expect(await visitsFlag(page, true)).toBe(true);
  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_vendor', value: 'mock-at-vendor-novisits' }]);
  await page.goto('/vendor');
  await follow(page, nav(page).getByRole('link', { name: 'الزيارات والمواشي' }), /\/vendor\/visits$/);
  const off = page.getByRole('status').filter({ hasText: 'الزيارات مو مفعّلة لمتجرك' });
  await expect(off).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(0);
  await follow(page, page.getByRole('link', { name: 'عرض الإعدادات' }), /\/vendor\/visits\/settings$/);
  await expect(page.getByText('مدير المنصة ما فعّل الزيارات لمتجرك للحين، وما تقدر تحفظ الإعدادات لين يفعّلها.')).toBeVisible();
  await expect(page.getByLabel(/^الرسوم \(/)).toHaveValue('50.00');
  await expect(kv(page, 'الزيارات')).toHaveText('غير مفعّلة');
  await expect(page.getByRole('button', { name: 'حفظ الإعدادات' })).toBeDisabled();
  await follow(page, page.getByRole('navigation', { name: 'صفحات الزيارات' }).getByRole('link', { name: 'المواعيد' }), /\/vendor\/visits\/slots$/);
  await expect(off).toBeVisible();
});

for (const [locale, width] of [['en', 1024], ['ar', 1440]] as const) {
  test(`no horizontal page overflow on the calendar and the detail: ${locale.toUpperCase()} at ${width}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 900 });
    const prefix = locale === 'en' ? '/en' : '';
    await calendar(page, context, prefix);
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    await expect(panel(page).getByRole('link').first()).toBeVisible();
    expect(await fits()).toBe(true);
    await follow(page, panel(page).getByRole('link').first(), /\/vendor\/visits\/5a000000-/);
    await expect(page.getByRole('heading', { level: 1, name: locale === 'en' ? /./ : 'حجز زيارة' })).toBeVisible();
    await expect(page.locator('a[href^="tel:"]')).toBeVisible();
    expect(await fits()).toBe(true);
  });
}
