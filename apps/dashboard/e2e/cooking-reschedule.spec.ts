import { expect, test, type Page } from '@playwright/test';
import { addDays, riyadhToday } from '../src/lib/date';
import { getJson, kitchensFlag as flag, signInAs } from './helpers';
import { pick } from './pickers';

// KIT-DSH-1 «إعادة جدولة» of a cooking job (§5.7) on src/features/cooking/backend.mock.ts. North Riyadh's and Al Kharj's
// kitchens are booked out from three days on: 0004 (day 2, North Riyadh) moved there goes to the central kitchen (it
// still serves its zone; a reschedule never makes a job unassigned), 0018 (tomorrow, Al Kharj, the only kitchen of its zone) gets DAY_FULL. 0021 (tomorrow)
// is an Eid al-Adha order: season days tomorrow to day 3, three slots each, the second slot of day 2 full. The days come
// from the job's own list: an available day always passes, a FULL one (no kitchen) is disabled.

type Job = { id: string; orderId: string; orderNumber: string; status: string };
type Settings = { bookingHorizonDays: number; closedDays: { date: string; scope: string }[] };

const today = riyadhToday();
const number = (date: string, n: string) => `JZ-${date.slice(2).replaceAll('-', '')}-${n}`;
const toast = (page: Page, text: string | RegExp) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const jobs = (page: Page) => page.getByRole('table', { name: 'مهام الطبخ' });
const jobRow = (page: Page, orderNumber: string) => jobs(page).getByRole('row').filter({ has: page.getByRole('link', { name: orderNumber, exact: true }) });
const tab = (page: Page, i: number) => page.getByRole('group', { name: 'أيام المهام' }).getByRole('button').nth(i);
const tabCount = (page: Page, i: number) => tab(page, i).locator('span').last();
const kpi = (page: Page, name: string) => page.getByRole('group', { name: 'ملخص مهام اليوم المختار' }).getByRole('region', { name }).getByRole('paragraph');
const slot = (day: number, i: number) => `c00c1700-0006-4000-8000-${String(day * 10 + i).padStart(12, '0')}`;

/** The first day from `from` days on that a cooked delivery can take: inside the horizon, not a closed delivery day. */
async function openDay(page: Page, from = 3) {
  const s = await getJson<Settings>(page, '/api/admin/settings/operations');
  for (let i = from; i < s.bookingHorizonDays; i++) {
    const d = addDays(today, i);
    if (!s.closedDays.some((c) => c.date === d && c.scope !== 'pickup')) return d;
  }
  throw new Error('no open day in the horizon');
}
const countOf = async (page: Page, date: string) =>
  (await getJson<{ days: { date: string; count: number }[] }>(page, `/api/admin/cooking-jobs/summary?date=${date}`)).days.find((d) => d.date === date)?.count ?? 0;

test.beforeEach(async ({ page, context }) => {
  await signInAs(context, ['admin']);
  expect(await flag(page, true)).toBe(true);
  // Every test starts from the seed, whatever an earlier attempt or spec moved (test builds only).
  expect(await page.evaluate(async () => (await fetch('/api/mock-cooking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status)).toBe(204);
  await page.goto('/admin/cooking');
  await expect(page.getByRole('heading', { level: 1, name: 'مهام الطبخ' })).toBeVisible();
});
test.afterEach(async ({ page }) => {
  expect(await flag(page, false)).toBe(true);
});

test('rescheduling an assigned job moves it, then the tabs and the KPIs are read again', async ({ page }) => {
  const tomorrow = addDays(today, 1);
  const job = number(tomorrow, '0015');
  const day = await openDay(page);
  const before = await countOf(page, tomorrow);
  await tab(page, 1).click();
  const preparing = Number(await kpi(page, 'اللحم قيد التجهيز').textContent());
  await jobRow(page, job).getByRole('button', { name: 'إعادة جدولة' }).click();
  const dialog = page.getByRole('dialog', { name: `إعادة جدولة الطلب ${job}` });
  await expect(dialog).toContainText('ينتقل يوم توصيل الطلب معها');
  await pick(dialog.getByLabel('اليوم الجديد'), day);
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await toast(page, new RegExp(`نُقل الطلب ${job} إلى .+ · مُسند للمطبخ`));
  await expect(dialog).toHaveCount(0);
  await expect(jobRow(page, job)).toHaveCount(0);
  await expect(tabCount(page, 1)).toHaveText(String(before - 1));
  await expect(kpi(page, 'اللحم قيد التجهيز')).toHaveText(String(preparing - 1));
});

test('a job whose kitchen is full on the new day moves to another fitting kitchen', async ({ page }) => {
  const day2 = addDays(today, 2);
  const job = number(day2, '0004');
  const day = await openDay(page);
  const before = await countOf(page, day2);
  await tab(page, 2).click();
  await jobRow(page, job).getByRole('button', { name: 'إعادة جدولة' }).click();
  const dialog = page.getByRole('dialog', { name: `إعادة جدولة الطلب ${job}` });
  await pick(dialog.getByLabel('اليوم الجديد'), day);
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await toast(page, new RegExp(`نُقل الطلب ${job} إلى .+ · مُسند للمطبخ`));
  await expect(dialog).toHaveCount(0);
  await expect(tabCount(page, 2)).toHaveText(String(before - 1));
  await page.goto(`/admin/cooking?date=${day}`);
  await expect(jobRow(page, job)).toContainText('مطبخ جزلة المركزي');
  await expect(jobRow(page, job)).not.toContainText('مطبخ شمال الرياض');
  await expect(jobRow(page, job).getByRole('button', { name: 'إعادة إسناد' })).toBeVisible();
});

test('a day no kitchen can take is disabled «مكتمل», and a job with no day to go to says so', async ({ page }) => {
  const tomorrow = addDays(today, 1);
  const job = number(tomorrow, '0018');
  const day = await openDay(page);
  // Later days of its zone are full; the others closed or past the cut-off (as the operations settings say now).
  const { items } = await getJson<{ items: Job[] }>(page, `/api/admin/cooking-jobs?date=${tomorrow}`);
  const days = await getJson<{ items: { isAvailable: boolean }[] }>(page, `/api/admin/cooking-jobs/${items.find((j) => j.orderNumber === job)!.id}/reschedule`);
  const open = days.items.filter((d) => d.isAvailable).length;
  await tab(page, 1).click();
  await jobRow(page, job).getByRole('button', { name: 'إعادة جدولة' }).click();
  const dialog = page.getByRole('dialog', { name: `إعادة جدولة الطلب ${job}` });
  const field = dialog.getByLabel('اليوم الجديد');
  await expect(field).toBeVisible();
  await expect(dialog.getByRole('status').filter({ hasText: 'لا يوجد يوم متاح لنقل هذه المهمة الآن.' })).toHaveCount(open === 0 ? 1 : 0);
  await field.click();
  const list = page.getByRole('listbox');
  const full = list.locator(`[role=option][data-value="${day}"]`);
  await expect(full).toHaveAttribute('aria-disabled', 'true');
  await expect(full).toContainText('مكتمل');
  await expect(list.locator('[role=option]:not([aria-disabled])')).toHaveCount(open);
});

test('DAY_FULL from a race shows on the day field and the dialog stays open', async ({ page }) => {
  // 0012 (tomorrow, Central Riyadh): the central kitchen takes it any day. The day fills up between the list and the
  // click (the mock can't race it): the API's DAY_FULL.
  const job = number(addDays(today, 1), '0012');
  const day = await openDay(page);
  await page.route('**/api/admin/cooking-jobs/*/reschedule', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 409, json: { code: 'DAY_FULL' } }) : r.fallback()));
  await tab(page, 1).click();
  await jobRow(page, job).getByRole('button', { name: 'إعادة جدولة' }).click();
  const dialog = page.getByRole('dialog', { name: `إعادة جدولة الطلب ${job}` });
  const field = dialog.getByLabel('اليوم الجديد');
  await pick(field, day);
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await expect(field).toHaveAccessibleDescription('هذا اليوم مكتمل ولا يوجد مطبخ يستوعب المهمة فيه. اختر يومًا آخر.');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog).toBeVisible();
  await page.unroute('**/api/admin/cooking-jobs/*/reschedule');
});

test('no «إعادة جدولة» once the job is ready or picked up', async ({ page }) => {
  for (const n of ['0460', '0455']) {
    await expect(jobRow(page, number(today, n))).toBeVisible();
    await expect(jobRow(page, number(today, n)).getByRole('button', { name: 'إعادة جدولة' })).toHaveCount(0);
  }
  await expect(jobRow(page, number(today, '0471')).getByRole('button', { name: 'إعادة جدولة' })).toBeVisible();
});

test('an Eid al-Adha job picks a slot: none yet, full and current slots disabled, then it sends the slot', async ({ page }) => {
  const tomorrow = addDays(today, 1);
  const day2 = addDays(today, 2);
  const job = number(tomorrow, '0021');
  const { items } = await getJson<{ items: Job[] }>(page, `/api/admin/cooking-jobs?date=${tomorrow}`);
  const adha = items.find((j) => j.orderNumber === job)!;
  // The order's own slot (`adha.slotId`): the orders mock has no Adha order, so the page's read of it is answered here.
  await page.route(`**/api/admin/orders/${adha.orderId}`, (r) => r.fulfill({ json: { id: adha.orderId, adha: { slotId: slot(1, 0) } } }));
  await tab(page, 1).click();
  await jobRow(page, job).getByRole('button', { name: 'إعادة جدولة' }).click();
  const dialog = page.getByRole('dialog', { name: `إعادة جدولة الطلب ${job}` });
  const save = dialog.getByRole('button', { name: 'حفظ الموعد' });
  await expect(save).toBeDisabled();
  const list = page.getByRole('listbox');

  // Its own day: its own slot is not a move.
  await pick(dialog.getByLabel('اليوم الجديد'), tomorrow);
  await expect(save).toBeDisabled();
  await dialog.getByLabel('الفترة').click();
  await expect(list.locator(`[role=option][data-value="${slot(1, 0)}"]`)).toHaveAttribute('aria-disabled', 'true');
  await expect(list.locator(`[role=option][data-value="${slot(1, 0)}"]`)).toContainText('الموعد الحالي');
  await list.locator(`[role=option][data-value="${slot(1, 1)}"]`).click(); // another slot of its own day is a move
  await expect(save).toBeEnabled();

  // Another day drops the slot; its full slot can't be picked.
  await pick(dialog.getByLabel('اليوم الجديد'), day2);
  await expect(save).toBeDisabled();
  await dialog.getByLabel('الفترة').click();
  await expect(list.locator(`[role=option][data-value="${slot(2, 1)}"]`)).toHaveAttribute('aria-disabled', 'true');
  await expect(list.locator(`[role=option][data-value="${slot(2, 1)}"]`)).toContainText('مكتمل');
  await list.locator(`[role=option][data-value="${slot(2, 2)}"]`).click();
  await expect(save).toBeEnabled();
  // The API wanting a slot of the day (notOnDate, the season changed meanwhile): said on the slot field.
  await page.route('**/api/admin/cooking-jobs/*/reschedule', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 422, json: { code: 'ADHA_SLOT_REQUIRED', details: { reason: 'notOnDate' } } }) : r.fallback()), { times: 1 });
  await save.click();
  await expect(dialog.getByLabel('الفترة')).toHaveAccessibleDescription('طلب الأضحى يحتاج موعدًا من مواعيد اليوم الجديد. اختر الموعد.');
  await expect(dialog.getByLabel('الفترة')).toHaveAttribute('aria-invalid', 'true');
  // Its own slot again from a race (the list said otherwise): the refusal is on the slot field, not the day.
  await page.route('**/api/admin/cooking-jobs/*/reschedule', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 409, json: { code: 'RESCHEDULE_SAME_DAY' } }) : r.fallback()), { times: 1 });
  await save.click();
  await expect(dialog.getByLabel('الفترة')).toHaveAccessibleDescription('المهمة في هذا اليوم والموعد أصلًا. اختر يومًا أو موعدًا آخر.');
  await expect(dialog.getByLabel('الفترة')).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog.getByRole('alert')).toHaveText('المهمة في هذا اليوم والموعد أصلًا. اختر يومًا أو موعدًا آخر.');
  await expect(dialog.getByLabel('اليوم الجديد')).not.toHaveAttribute('aria-invalid', 'true');
  const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith(`/api/admin/cooking-jobs/${adha.id}/reschedule`));
  await save.click();
  expect((await sent).postDataJSON()).toEqual({ date: day2, slotId: slot(2, 2) });
  await toast(page, new RegExp(`نُقل الطلب ${job} إلى .+ · مُسند للمطبخ`));
  await expect(jobRow(page, job)).toHaveCount(0);
});

test('English: dir=ltr, the dialog’s own words, its own day not offered', async ({ page }) => {
  await page.goto('/en/admin/cooking');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  const job = number(today, '0471');
  const row = page.getByRole('row').filter({ has: page.getByRole('link', { name: job, exact: true }) });
  await row.getByRole('button', { name: 'Reschedule' }).click();
  const dialog = page.getByRole('dialog', { name: `Reschedule order ${job}` });
  await expect(dialog).toContainText('The meat is at the kitchen, so the kitchen keeps the job');
  await expect(dialog.getByRole('button', { name: 'Save the day' })).toBeDisabled();
  await dialog.getByLabel('New day').click();
  const list = page.getByRole('listbox');
  await expect(list.locator(`[role=option][data-value="${addDays(today, 3)}"]`)).toBeVisible();
  await expect(list.locator(`[role=option][data-value="${today}"]`)).toHaveCount(0);
  await list.locator('[role=option]:not([aria-disabled])').first().click();
  await expect(dialog.getByRole('button', { name: 'Save the day' })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
});
