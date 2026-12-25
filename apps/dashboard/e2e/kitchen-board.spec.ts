import { expect, test, type Page } from '@playwright/test';
import { addDays, riyadhToday } from '../src/lib/date';
import { riyadhClock } from '../src/features/kitchens/time';
import { getJson, kitchensFlag as flag, signInAs } from './helpers';

// KIT-DSH-1 «لوحة المطبخ» on src/features/kitchen-board/backend.mock.ts (مطبخ الريان): today 0042 mandi × 4 with the meat
// on its way (عقيقة, a customer note), then jobs on the next days; 14 finished jobs in the last 30 days (0051 18 minutes
// late, 0052 cancelled, 0054 8 minutes late, 0060 14 minutes late on the second page). One mock store for the run: counts
// are compared with the API, and only 0042 is moved on; the flag is turned off after each test.

type Job = { id: string; orderNumber: string; status: string };
type Board = { items: Job[]; counts: { new: number; cooking: number; ready: number; handedOver: number } };

const today = riyadhToday();
const COLUMNS = [['جديد', 'new'], ['قيد الطبخ', 'cooking'], ['جاهز', 'ready'], ['تم التسليم', 'handedOver']] as const;
const column = (page: Page, name: string) => page.getByRole('tabpanel').getByRole('region', { name, exact: true });
const card = (page: Page, n: string) => page.getByRole('tabpanel').getByRole('button', { name: new RegExp(`JZ-\\d{6}-${n}`) });
const sheet = (page: Page) => page.getByRole('dialog');
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const board = (page: Page) => getJson<Board>(page, `/api/kitchen/jobs?from=${today}&to=${addDays(today, 6)}`);
// The task path's step time as riyadhClock prints it (the Figma periods: «9:40 صباحًا», «2:34 ظهرًا», «7:40 مساءً»), any hour.
const CLOCK = '\\d{1,2}:\\d{2} (?:صباحًا|ظهرًا|عصرًا|مساءً)';
const step = (label: string) => new RegExp(`${label}${CLOCK}$`);
// A Saudi mobile in any of its forms: +9665…, 9665…, 05….
const PHONE = /(\+?966|\b0)\s?5\d/;

test.beforeEach(async ({ page, context }) => {
  await signInAs(context, ['admin', 'kitchen']);
  expect(await flag(page, true)).toBe(true);
  await page.goto('/kitchen');
  await expect(page.getByRole('heading', { level: 1, name: 'لوحة المطبخ · اليوم' })).toBeVisible();
});
test.afterEach(async ({ page }) => {
  expect(await flag(page, false)).toBe(true);
});

test('each column shows its count and as many cards', async ({ page }) => {
  const { counts } = await board(page);
  for (const [name, key] of COLUMNS) {
    const c = column(page, name);
    await expect(c.getByRole('heading', { level: 2 })).toHaveText(name);
    await expect(c.getByText(String(counts[key]), { exact: true })).toBeVisible();
    await expect(c.getByRole('button')).toHaveCount(counts[key]);
  }
});

// The step pattern holds at every Riyadh hour, so the sheet's checks pass morning and afternoon alike (they read the real clock).
test('the step time pattern matches riyadhClock at every hour of the day', () => {
  for (let h = 0; h < 24; h++) {
    for (const m of ['00', '30']) expect(riyadhClock(`2026-12-24T${String(h).padStart(2, '0')}:${m}:00Z`, 'ar')).toMatch(new RegExp(`^${CLOCK}$`));
  }
});

test('a card opens its sheet, with the timeline and no customer details; start, ready and courier are replay safe', async ({ page }) => {
  const job = (await board(page)).items.find((j) => j.orderNumber.endsWith('-0042'))!;
  test.skip(job.status !== 'meat_sent', 'the job was moved on by an earlier attempt in this server run');
  await expect(card(page, '0042')).toContainText('التسليم 12:30 ظهرًا');
  await card(page, '0042').click();
  const s = sheet(page);
  await expect(s.getByRole('heading', { name: 'مندي لحم × 4' })).toBeVisible();
  await expect(s).toContainText('عقيقة');
  await expect(s).toContainText('اللحم في الطريق للمطبخ');
  await expect(s).toContainText('16 شخصًا');
  await expect(s).toContainText('اليوم 12:30 ظهرًا');
  await expect(s).toContainText('في الطريق مع فهد');
  await expect(s.getByRole('region', { name: 'ملاحظات العميل' })).toContainText('بدون بهارات حارة، والأرز منفصل عن اللحم.');
  const timeline = s.getByRole('list', { name: 'مسار المهمة' }).getByRole('listitem');
  await expect(timeline).toHaveCount(6);
  await expect(timeline.nth(0)).toContainText(step('أُسندت للمطبخ'));
  await expect(timeline.nth(2)).toHaveText('استلم المطبخ اللحم—');
  // The kitchen never sees the customer: no phone of any kind, no ISO time.
  await expect(s).not.toContainText(PHONE);
  await expect(s).not.toContainText(/\d{4}-\d{2}-\d{2}T/);

  // Start: a double click sends at most a replay, which the API answers unchanged.
  await s.getByRole('button', { name: 'استلمت اللحم — بدء الطبخ' }).dblclick();
  await expect(s).toContainText('قيد الطبخ');
  await toast(page, 'استُلم اللحم وبدأ الطبخ');
  await expect(timeline.nth(2)).toHaveText(step('استلم المطبخ اللحم'));
  await expect(timeline.nth(3)).toHaveText(step('قيد الطبخ'));
  await s.getByRole('button', { name: 'إغلاق' }).click();
  await expect(column(page, 'قيد الطبخ').getByRole('button', { name: /JZ-\d{6}-0042/ })).toBeVisible();
  await expect(column(page, 'جديد').getByRole('button', { name: /JZ-\d{6}-0042/ })).toHaveCount(0);

  await card(page, '0042').click();
  await s.getByRole('button', { name: 'جاهز — اطلب المندوب' }).dblclick();
  await expect(s).toContainText('جاهز · طلب المندوب');
  await toast(page, 'المهمة جاهزة، وطُلب المندوب');
  await s.getByRole('button', { name: 'اطلب المندوب مرة أخرى' }).click();
  await toast(page, 'طُلب المندوب مرة أخرى');
  await expect(s).toContainText('جاهز · طلب المندوب');
  await expect(page.getByRole('status').getByText('تغيّرت حالة المهمة، حدّثنا اللوحة.')).toHaveCount(0);
  await expect(s).not.toContainText(PHONE);

  // The same action again from another tab: 200 and the job unchanged.
  const replay = await page.evaluate(async (id) => {
    const r = await fetch(`/api/kitchen/jobs/${id}/ready`, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    return { status: r.status, job: (await r.json()) as { status: string } };
  }, job.id);
  expect(replay).toEqual({ status: 200, job: expect.objectContaining({ status: 'ready' }) });
  await s.getByRole('button', { name: 'إغلاق' }).click();
  await expect(column(page, 'جاهز').getByRole('button', { name: /JZ-\d{6}-0042/ })).toBeVisible();
});

test('the finished tab: on time, late in Arabic plurals, cancelled, and paging', async ({ page }) => {
  await page.getByRole('tab', { name: 'المنتهية' }).click();
  const table = page.getByRole('table', { name: 'المنتهية' });
  const row = (n: string) => table.getByRole('row').filter({ hasText: new RegExp(`JZ-\\d{6}-${n}`) });
  await expect(table.getByRole('row').filter({ has: page.getByRole('cell') })).toHaveCount(10);
  await expect(row('0050')).toContainText('في الموعد');
  await expect(row('0050')).toContainText(/أمس \d{1,2}:\d{2} [صم]/);
  await expect(row('0051')).toContainText('تأخر 18 دقيقة');
  await expect(row('0052')).toContainText('ملغاة');
  await expect(row('0052').getByRole('cell').nth(4)).toHaveText('—');
  await expect(row('0054')).toContainText('تأخر 8 دقائق');
  await expect(page.getByText('المهام المنتهية خلال آخر 30 يومًا. للعرض فقط.')).toBeVisible();
  await expect(table).not.toContainText(/\d{4}-\d{2}-\d{2}T/);

  const paging = page.getByRole('navigation', { name: 'التنقل بين الصفحات' });
  await paging.getByRole('button', { name: 'الصفحة التالية' }).click();
  await expect(table.getByRole('row').filter({ has: page.getByRole('cell') })).toHaveCount(4);
  await expect(row('0060')).toContainText('تأخر 14 دقيقة');
  await expect(paging.getByRole('button', { name: 'الصفحة التالية' })).toBeDisabled();
  await paging.getByRole('button', { name: 'الصفحة السابقة' }).click();
  await expect(row('0051')).toBeVisible();
});
