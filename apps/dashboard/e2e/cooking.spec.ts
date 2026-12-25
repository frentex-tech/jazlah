import { expect, test, type Page } from '@playwright/test';
import { addDays, riyadhToday } from '../src/lib/date';
import { follow, getJson, kitchensFlag as flag, signInAs } from './helpers';
import { pickDate } from './pickers';

// KIT-DSH-1 «مهام الطبخ» on src/features/cooking/backend.mock.ts. Today: 0482 unassigned in North Riyadh (only the
// central kitchen can take it: North Riyadh's kitchen is full, Al Kharj's doesn't serve the zone, Diriyah's is paused),
// 0479 unassigned in South Riyadh (no kitchen serves it: the no-kitchen notice, assign by 06:00), 0475 meat_preparing,
// 0471 received. One mock store for the run: expected figures are read from the API where another test can move them;
// the flag is turned off after each test.

type Summary = { days: { date: string; count: number }[]; date: string; kpis: Record<'unassigned' | 'meatPreparing' | 'atKitchen' | 'readyForPickup', number> };
type Job = { id: string; orderId: string; orderNumber: string; status: string };

const today = riyadhToday();
const number = (date: string, n: string) => `JZ-${date.slice(2).replaceAll('-', '')}-${n}`;
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const jobs = (page: Page) => page.getByRole('table', { name: 'مهام الطبخ' });
const jobRow = (page: Page, orderNumber: string) => jobs(page).getByRole('row').filter({ has: page.getByRole('link', { name: orderNumber, exact: true }) });
const kpi = (page: Page, name: string) => page.getByRole('group', { name: 'ملخص مهام اليوم المختار' }).getByRole('region', { name });
const KPI_NAMES = { unassigned: 'بانتظار الإسناد', meatPreparing: 'اللحم قيد التجهيز', atKitchen: 'عند المطبخ', readyForPickup: 'جاهز للاستلام' } as const;
const summaryOf = (page: Page, date: string) => getJson<Summary>(page, `/api/admin/cooking-jobs/summary?date=${date}`);
async function expectKpis(page: Page, kpis: Summary['kpis']) {
  for (const [key, name] of Object.entries(KPI_NAMES)) await expect(kpi(page, name).getByRole('paragraph')).toHaveText(String(kpis[key as keyof typeof KPI_NAMES]));
}

test.beforeEach(async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/admin/cooking');
  await expect(page.getByRole('heading', { level: 1, name: 'مهام الطبخ' })).toBeVisible();
});
test.afterEach(async ({ page }) => {
  expect(await flag(page, false)).toBe(true);
});

test('day tabs carry their counts; switching a day changes the table and the KPIs', async ({ page }) => {
  const s = await summaryOf(page, today);
  const tabs = page.getByRole('group', { name: 'أيام المهام' }).getByRole('button');
  await expect(tabs).toHaveCount(4);
  // The count badge ends each day button (a missing day counts 0).
  for (let i = 0; i < 4; i++) await expect(tabs.nth(i).locator('span').last()).toHaveText(String(s.days.find((d) => d.date === addDays(today, i))?.count ?? 0));
  await expectKpis(page, s.kpis);
  await expect(jobRow(page, number(today, '0482'))).toBeVisible();
  // Times are Riyadh wall-clock words, never ISO; Arabic plurals in the people column.
  await expect(jobRow(page, number(today, '0482'))).toContainText('اليوم 12:30 ظهرًا');
  await expect(jobRow(page, number(today, '0482'))).toContainText('8 أشخاص');
  await expect(jobRow(page, number(today, '0475'))).toContainText('20 شخصًا');
  await expect(jobRow(page, number(today, '0460'))).toContainText('اليوم 11:00 صباحًا');
  await expect(jobs(page)).not.toContainText(/\d{4}-\d{2}-\d{2}T/);

  const tomorrow = addDays(today, 1);
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(jobRow(page, number(tomorrow, '0012'))).toBeVisible();
  await expect(jobRow(page, number(tomorrow, '0012'))).toContainText('غدًا 1:00 ظهرًا');
  await expect(jobRow(page, number(today, '0482'))).toHaveCount(0);
  const list = await getJson<{ items: Job[] }>(page, `/api/admin/cooking-jobs?date=${tomorrow}`);
  await expect(jobs(page).getByRole('row').filter({ has: page.getByRole('cell') })).toHaveCount(list.items.length);
  await expectKpis(page, (await summaryOf(page, tomorrow)).kpis);
  // The notice is today's: tomorrow every unassigned job has a kitchen.
  await expect(page.getByRole('status').filter({ hasText: 'لا يوجد لها مطبخ متاح' })).toHaveCount(0);
});

test('the title names the day shown; the date picker opens a day past the four tabs', async ({ page }) => {
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toContainText('مهام الطبخ · ');
  const tabs = page.getByRole('group', { name: 'أيام المهام' }).getByRole('button');
  const later = addDays(today, 10);
  await pickDate(page.getByRole('button', { name: 'اختر يومًا آخر' }), later);
  // «مهام الطبخ · الأحد 3 يناير»: the weekday, the picked day's number, its month.
  await expect(h1).toHaveText(new RegExp(`^مهام الطبخ · \\S+ ${Number(later.slice(8))} \\S+$`));
  for (let i = 0; i < 4; i++) await expect(tabs.nth(i)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('لا مهام طبخ في هذا اليوم').or(jobs(page))).toBeVisible();
  await tabs.nth(0).click();
  await expect(tabs.nth(0)).toHaveAttribute('aria-pressed', 'true');
});

test('the status cell shows the kitchen’s lateness as the kitchen panel’s finished tab', async ({ page }) => {
  await expect(jobRow(page, number(today, '0460'))).toContainText('تأخر 95 دقيقة');
  await expect(jobRow(page, number(today, '0455'))).toContainText('في الموعد');
  await expect(jobRow(page, number(today, '0482'))).not.toContainText(/تأخر|في الموعد/);
});

for (const path of ['/admin/cooking', '/en/admin/cooking']) {
  test(`at 1440px every row action stays inside the table (${path})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(path);
    const table = page.getByRole('table');
    await expect(table.getByRole('link', { name: number(today, '0475'), exact: true })).toBeVisible(); // past the skeleton rows
    const box = (await table.boundingBox())!;
    const actions = table.getByRole('cell').locator('button, a');
    const count = await actions.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const b = (await actions.nth(i).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(box.x);
      expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width);
    }
    // N-4: each status badge stays inside its own cell, so it never runs into the first action.
    const rows = table.getByRole('row').filter({ has: page.getByRole('cell') });
    for (let i = 0; i < (await rows.count()); i++) {
      const cell = rows.nth(i).getByRole('cell').nth(5);
      const c = (await cell.boundingBox())!;
      for (const badge of await cell.locator('span span').all()) {
        const b = (await badge.boundingBox())!;
        expect(b.x).toBeGreaterThanOrEqual(c.x);
        expect(b.x + b.width).toBeLessThanOrEqual(c.x + c.width);
      }
    }
    // N-5: the day picker's placeholder shows in full.
    const picker = page.getByRole('button', { name: path.startsWith('/en') ? 'Pick another day' : 'اختر يومًا آخر' }).locator('span');
    expect(await picker.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
}

test('the no-kitchen notice names the jobs and the Riyadh time to assign them by', async ({ page }) => {
  await expect(page.getByRole('status').filter({ hasText: 'لا يوجد لها مطبخ متاح' })).toHaveText(
    'مهمة واحدة لا يوجد لها مطبخ متاح في منطقتها. أسندها يدويًا قبل الساعة 6:00 صباحًا.',
  );
});

test('«إسناد يدوي» opens the picker of the day’s first unassigned job', async ({ page }) => {
  const { items } = await getJson<{ items: Job[] }>(page, `/api/admin/cooking-jobs?date=${today}&status=unassigned&limit=1`);
  await page.getByRole('button', { name: 'إسناد يدوي' }).click();
  const dialog = page.getByRole('dialog', { name: `إسناد الطلب ${items[0]!.orderNumber} لمطبخ` });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('radiogroup', { name: 'المطابخ المتاحة' })).toBeVisible();
  await dialog.getByRole('button', { name: 'إلغاء' }).click();
  await expect(dialog).toHaveCount(0);
});

test('assigning an unassigned job: unavailable kitchens are disabled, a full kitchen is refused, then it is assigned', async ({ page }) => {
  const job = number(today, '0482');
  const before = (await summaryOf(page, today)).kpis;
  await jobRow(page, job).getByRole('button', { name: 'إسناد لمطبخ' }).click();
  const dialog = page.getByRole('dialog', { name: `إسناد الطلب ${job} لمطبخ` });
  const radio = (name: string) => dialog.getByRole('radio', { name: new RegExp(name) });
  await expect(radio('مطبخ جزلة المركزي')).toBeEnabled();
  await expect(radio('مطبخ شمال الرياض')).toBeDisabled();
  await expect(radio('مطبخ شمال الرياض')).toHaveAccessibleName(/مكتمل/);
  await expect(radio('مطبخ الخرج')).toBeDisabled();
  await expect(radio('مطبخ الخرج')).toHaveAccessibleName(/لا يخدم المنطقة/);
  await expect(radio('مطبخ الدرعية')).toBeDisabled();
  await expect(radio('مطبخ الدرعية')).toHaveAccessibleName(/موقوف مؤقتًا/);

  await dialog.getByRole('button', { name: 'إسناد', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText('اختر مطبخًا أولًا.');

  // The kitchen filled up between the list and the click (the mock can't race it): the API's KITCHEN_FULL.
  await page.route('**/api/admin/cooking-jobs/*/assign', (r) => r.fulfill({ status: 409, json: { code: 'KITCHEN_FULL', details: { date: today, remaining: 0 } } }));
  await radio('مطبخ جزلة المركزي').check();
  await dialog.getByRole('button', { name: 'إسناد', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText('امتلأت سعة هذا المطبخ في يوم الطلب. اختر مطبخًا آخر.');
  await expect(radio('مطبخ جزلة المركزي')).not.toBeChecked();
  await page.unroute('**/api/admin/cooking-jobs/*/assign');

  await radio('مطبخ جزلة المركزي').check();
  await dialog.getByRole('button', { name: 'إسناد', exact: true }).click();
  await toast(page, `أُسند الطلب ${job} إلى مطبخ جزلة المركزي`);
  await expect(dialog).toHaveCount(0);
  await expect(jobRow(page, job)).toContainText('مُسند للمطبخ');
  await expect(jobRow(page, job)).toContainText('مطبخ جزلة المركزي');
  await expect(jobRow(page, job).getByRole('button', { name: 'إعادة إسناد' })).toBeVisible();
  // The KPIs are read again.
  await expectKpis(page, { ...before, unassigned: before.unassigned - 1, meatPreparing: before.meatPreparing + 1 });
});

test('«تم إرسال اللحم» checks the driver, then the job moves on and the KPIs follow', async ({ page }) => {
  const job = number(today, '0475');
  const before = (await summaryOf(page, today)).kpis;
  await jobRow(page, job).getByRole('button', { name: 'تم إرسال اللحم' }).click();
  const dialog = page.getByRole('dialog', { name: `تم إرسال اللحم · ${job}` });
  await expect(dialog).toContainText('سجّل سائق جزلة الذي يوصل اللحم إلى مطبخ جزلة المركزي.');
  await dialog.getByRole('button', { name: 'تأكيد الإرسال' }).click();
  await expect(dialog.getByLabel('اسم السائق')).toHaveAccessibleDescription('اكتب اسمًا من 2 إلى 80 حرفًا');
  await expect(dialog.getByLabel('جوال السائق')).toHaveAccessibleDescription('أدخل رقم جوال سعودي صحيح يبدأ بـ 5');
  await dialog.getByLabel('اسم السائق').fill('سعد الغامدي');
  await dialog.getByLabel('جوال السائق').fill('412345678');
  await dialog.getByRole('button', { name: 'تأكيد الإرسال' }).click();
  await expect(dialog.getByLabel('جوال السائق')).toHaveAccessibleDescription('أدخل رقم جوال سعودي صحيح يبدأ بـ 5');
  await expect(dialog.getByLabel('اسم السائق')).not.toHaveAttribute('aria-invalid', 'true');
  await dialog.getByLabel('جوال السائق').fill('512345678');
  await dialog.getByRole('button', { name: 'تأكيد الإرسال' }).click();
  await toast(page, `سُجّل إرسال اللحم للطلب ${job}`);
  await expect(dialog).toHaveCount(0);
  await expect(jobRow(page, job)).toContainText('اللحم في الطريق للمطبخ');
  await expect(jobRow(page, job).getByRole('link', { name: 'عرض الطلب' })).toBeVisible();
  await expectKpis(page, { ...before, meatPreparing: before.meatPreparing - 1, atKitchen: before.atKitchen + 1 });
});

test('the header links back to the kitchens list', async ({ page }) => {
  await follow(page, page.getByRole('main').getByRole('link', { name: 'المطابخ', exact: true }), /\/admin\/kitchens$/);
  await expect(page.getByRole('heading', { level: 1, name: 'المطابخ' })).toBeVisible();
});

test('a permission lost while the picker is open closes it and shows the denied state', async ({ page, context }) => {
  await jobs(page).getByRole('button', { name: /إسناد لمطبخ|إعادة إسناد/ }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('radio').and(page.locator(':enabled')).first().check();
  await context.addCookies([{ url: `http://localhost:${process.env.PORT ?? 3001}`, httpOnly: true, name: 'jz_at_admin', value: 'mock-at-admin-limited' }]);
  await dialog.getByRole('button', { name: 'إسناد', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
  await signInAs(context, ['admin']); // for the flag in afterEach
});

test('the order number and «عرض الطلب» open the order', async ({ page }) => {
  const { items } = await getJson<{ items: Job[] }>(page, `/api/admin/cooking-jobs?date=${today}`);
  const received = items.find((j) => j.orderNumber.endsWith('-0471'))!;
  const r = jobRow(page, received.orderNumber);
  await follow(page, r.getByRole('link', { name: 'عرض الطلب' }), new RegExp(`/admin/orders/${received.orderId}$`));
  await page.goBack();
  await expect(page).toHaveURL(/\/admin\/cooking$/);
  const first = items[0]!;
  await follow(page, jobs(page).getByRole('link', { name: first.orderNumber, exact: true }), new RegExp(`/admin/orders/${first.orderId}$`));
});
