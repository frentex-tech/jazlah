import type { Page } from '@playwright/test';
import type { Schemas } from '../src/api/client';
import { pick } from '../e2e/pickers';
import { adminMe, clientSettings, order, ORDER_ID, riyadh, VENDOR_ID } from './fixtures';
import { error, expect, signInAs, test, TOKEN } from './stub';

// KIT-DSH-1 (#128) on the real build: «مهام الطبخ» on GET /v1/admin/cooking-jobs(/summary), its «إعادة جدولة» on
// GET …/{id}/reschedule-days and POST …/{id}/reschedule (kitchens.md §5.7), the order's «الطبخ» card on
// OrderResponseDto.cookingJob.job (§5.6), and the kitchen board's ACCOUNT_DISABLED (§5.8). Bodies typed by schema.d.ts.

type Job = Schemas['AdminCookingJobResponseDto'];
const LIST = '/v1/admin/cooking-jobs';
const SUMMARY = '/v1/admin/cooking-jobs/summary';
const CENTRAL = { id: 'c00c1700-0003-4000-8000-000000000001', name: { ar: 'مطبخ جزلة المركزي', en: 'Jazlah Central Kitchen' } };
const NORTH = { id: 'c00c1700-0003-4000-8000-000000000002', name: { ar: 'مطبخ شمال الرياض', en: 'North Riyadh Kitchen' } };
const NONE = { assignedAt: null, meatPreparingAt: null, meatSentAt: null, meatReceivedAt: null, cookingAt: null, readyAt: null, pickedUpAt: null, deliveredAt: null, cancelledAt: null };

/** A job due today 16:00 Riyadh; `n` makes its ids and number its own. */
const job = (n: number, over: Partial<Job> = {}): Job => ({
  id: `c00c1700-0004-4000-8000-${String(n).padStart(12, '0')}`, orderId: `c00c1700-0005-4000-8000-${String(n).padStart(12, '0')}`,
  orderNumber: `JZ-261224-${String(n).padStart(4, '0')}`, orderType: 'cooked', status: 'assigned',
  items: [{ dish: { id: 'c00c1700-0002-4000-8000-000000000001', name: { ar: 'مندي لحم', en: 'Lamb mandi' } }, quantity: 2, servings: 8, notes: null }],
  quantity: 2, servings: 8, kitchen: NORTH, zone: { id: 'c00c1700-0001-4000-8000-000000000001', name: { ar: 'شمال الرياض', en: 'North Riyadh' } },
  dueAt: `${riyadh(0)}T13:00:00.000Z`, assignBy: `${riyadh(0)}T06:00:00.000Z`, assignedBy: 'auto', customerNotes: null, occasionTypeName: null,
  vendorName: { ar: 'جزلة', en: 'Jazlah' }, meatCourier: null, timestamps: NONE, lateMinutes: null, ...over,
});
const summaryOf = (count: number): Schemas['CookingJobsSummaryResponseDto'] => ({
  days: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ date: riyadh(i), count: i === 0 ? count : 0 })), date: riyadh(0),
  kpis: { unassigned: 0, meatPreparing: count, atKitchen: 0, readyForPickup: 0 }, noKitchen: { count: 0, assignBy: null },
});
const day = (date: string, over: Partial<Schemas['RescheduleDayListResponseDto']['items'][number]> = {}): Schemas['RescheduleDayListResponseDto']['items'][number] => ({
  date, isAvailable: true, reason: null, window: { start: '16:00', end: '18:00' }, label: null, hijriDay: null, slots: null, ...over,
});

const jobRow = (page: Page, number: string) => page.getByRole('table', { name: 'مهام الطبخ' }).getByRole('row').filter({ has: page.getByRole('link', { name: number, exact: true }) });
const toast = (page: Page, text: RegExp) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();
const openDialog = async (page: Page, j: Job) => {
  await jobRow(page, j.orderNumber).getByRole('button', { name: 'إعادة جدولة' }).click();
  return page.getByRole('dialog', { name: `إعادة جدولة الطلب ${j.orderNumber}` });
};

test.beforeEach(async ({ api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { kitchens: true }));
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 }); // the side nav badge
});

test('the list and the summary: the contract paths, the day query and the admin token; «إعادة جدولة» from unassigned to cooking only', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  const statuses = ['unassigned', 'assigned', 'meat_preparing', 'meat_sent', 'received', 'cooking', 'ready', 'picked_up'] as const;
  const jobs = statuses.map((status, i) => job(i + 1, { status, kitchen: status === 'unassigned' ? null : NORTH }));
  api.on('get', LIST, 200, { items: jobs, nextCursor: null });
  api.on('get', SUMMARY, 200, summaryOf(jobs.length));
  await page.goto('/admin/cooking');
  await expect(page.getByRole('heading', { level: 1, name: 'مهام الطبخ' })).toBeVisible();
  for (const [i, j] of jobs.entries()) {
    await expect(jobRow(page, j.orderNumber)).toBeVisible();
    await expect(jobRow(page, j.orderNumber).getByRole('button', { name: 'إعادة جدولة' })).toHaveCount(i < 6 ? 1 : 0);
  }
  const list = api.callsTo('get', LIST).at(-1)!;
  expect(list.query.toString()).toBe(new URLSearchParams({ date: riyadh(0) }).toString());
  expect(list.auth).toBe(`Bearer ${TOKEN.admin}`);
  const sum = api.callsTo('get', SUMMARY).at(-1)!;
  expect(sum.query.toString()).toBe(new URLSearchParams({ date: riyadh(0) }).toString());
  expect(sum.auth).toBe(`Bearer ${TOKEN.admin}`);
});

test('an ordinary job: the days from reschedule-days, a FULL one disabled, POST exactly {date}, the toast with the answer’s status, the list and summary read again; DAY_FULL on the day field', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  const j = job(12);
  api.on('get', LIST, 200, { items: [j], nextCursor: null });
  api.on('get', SUMMARY, 200, summaryOf(1));
  api.on('get', '/v1/admin/cooking-jobs/{id}/reschedule-days', 200, { items: [day(riyadh(2)), day(riyadh(3), { isAvailable: false, reason: 'FULL', window: null })] });
  // The north kitchen is full on the new day: the API moves the job to the central one (D10), never back unassigned.
  api.on('post', '/v1/admin/cooking-jobs/{id}/reschedule', 409, error('DAY_FULL'));
  await page.goto('/admin/cooking');

  let dialog = await openDialog(page, j);
  const field = dialog.getByLabel('اليوم الجديد');
  await field.click();
  const options = page.getByRole('listbox');
  await expect(options.locator(`[role=option][data-value="${riyadh(3)}"]`)).toHaveAttribute('aria-disabled', 'true');
  await expect(options.locator(`[role=option][data-value="${riyadh(3)}"]`)).toContainText('مكتمل');
  await options.locator(`[role=option][data-value="${riyadh(2)}"]`).click(); // (Escape would close the dialog too)
  expect(api.callsTo('get', `/v1/admin/cooking-jobs/${j.id}/reschedule-days`)[0]!.auth).toBe(`Bearer ${TOKEN.admin}`);
  // A race filled the day: DAY_FULL on the day field, the days read again, the dialog stays.
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription('هذا اليوم مكتمل ولا يوجد مطبخ يستوعب المهمة فيه. اختر يومًا آخر.');
  await expect(dialog).toBeVisible();
  await expect.poll(() => api.callsTo('get', `/v1/admin/cooking-jobs/${j.id}/reschedule-days`).length).toBe(2);
  await dialog.getByRole('button', { name: 'إلغاء' }).click();

  api.on('post', '/v1/admin/cooking-jobs/{id}/reschedule', 200, ({ body }) => ({ ...j, dueAt: `${body.date}T13:00:00.000Z`, kitchen: CENTRAL }));
  const lists = api.callsTo('get', LIST).length;
  const sums = api.callsTo('get', SUMMARY).length;
  dialog = await openDialog(page, j);
  await pick(dialog.getByLabel('اليوم الجديد'), riyadh(2));
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await toast(page, new RegExp(`نُقل الطلب ${j.orderNumber} إلى .+ · مُسند للمطبخ`));
  await expect(dialog).toHaveCount(0);
  expect(api.callsTo('post', `/v1/admin/cooking-jobs/${j.id}/reschedule`).at(-1)!.body).toEqual({ date: riyadh(2) });
  await expect.poll(() => api.callsTo('get', LIST).length).toBeGreaterThan(lists);
  await expect.poll(() => api.callsTo('get', SUMMARY).length).toBeGreaterThan(sums);
});

test('an Eid al-Adha job: slots on SlotField, save waits for a slot, its own and a full slot disabled, POST {date, slotId}; ADHA_SLOT_REQUIRED and RESCHEDULE_SAME_DAY on the slot field', async ({ page, context, api }) => {
  const OWN = 'a1b2c3d4-0000-4000-8000-000000000001';
  const OTHER = 'a1b2c3d4-0000-4000-8000-000000000002';
  const FULL = 'a1b2c3d4-0000-4000-8000-000000000003';
  const NEXT = 'a1b2c3d4-0000-4000-8000-000000000004';
  const slot = (id: string, start: string, end: string, remaining: number) => ({ id, start, end, capacity: 12, remaining, isAvailable: remaining > 0 });
  await signInAs(context, ['admin']);
  const j = job(21, { orderType: 'adha', orderId: ORDER_ID, dueAt: `${riyadh(1)}T03:00:00.000Z` });
  api.on('get', LIST, 200, { items: [j], nextCursor: null });
  api.on('get', SUMMARY, 200, summaryOf(1));
  // The job's own slot is its order's `adha.slotId`.
  api.on('get', '/v1/admin/orders/{id}', 200, order({ orderType: 'adha', adha: { slotId: OWN, slotStart: '06:00', slotEnd: '08:00', cancelUntil: '2027-05-14T04:00:00.000Z' } }));
  api.on('get', '/v1/admin/cooking-jobs/{id}/reschedule-days', 200, {
    items: [
      day(riyadh(1), { window: null, hijriDay: 10, slots: [slot(OWN, '06:00', '08:00', 8), slot(OTHER, '08:00', '10:00', 4)] }),
      day(riyadh(2), { window: null, hijriDay: 11, slots: [slot(FULL, '06:00', '08:00', 0), slot(NEXT, '08:00', '10:00', 6)] }),
    ],
  });
  api.on('post', '/v1/admin/cooking-jobs/{id}/reschedule', 422, error('ADHA_SLOT_REQUIRED', { reason: 'missing' }));
  await page.goto('/admin/cooking');

  const dialog = await openDialog(page, j);
  const save = dialog.getByRole('button', { name: 'حفظ الموعد' });
  const slots = dialog.getByLabel('الفترة');
  const list = page.getByRole('listbox');
  await expect(save).toBeDisabled();
  await pick(dialog.getByLabel('اليوم الجديد'), riyadh(1));
  await expect(save).toBeDisabled(); // no slot yet
  await expect.poll(() => api.callsTo('get', `/v1/admin/orders/${ORDER_ID}`).length).toBeGreaterThan(0);
  await slots.click();
  await expect(list.locator(`[role=option][data-value="${OWN}"]`)).toHaveAttribute('aria-disabled', 'true'); // its own slot
  await list.locator(`[role=option][data-value="${OTHER}"]`).click(); // another slot of its own day is a move
  await expect(save).toBeEnabled();
  await pick(dialog.getByLabel('اليوم الجديد'), riyadh(2));
  await expect(save).toBeDisabled(); // another day drops the pick
  await slots.click();
  await expect(list.locator(`[role=option][data-value="${FULL}"]`)).toHaveAttribute('aria-disabled', 'true');
  await list.locator(`[role=option][data-value="${NEXT}"]`).click();
  await expect(save).toBeEnabled();

  await save.click();
  await expect(slots).toHaveAttribute('aria-invalid', 'true');
  await expect(slots).toHaveAccessibleDescription('طلب الأضحى يحتاج موعدًا من مواعيد اليوم الجديد. اختر الموعد.');
  expect(api.callsTo('post', `/v1/admin/cooking-jobs/${j.id}/reschedule`).at(-1)!.body).toEqual({ date: riyadh(2), slotId: NEXT });

  api.on('post', '/v1/admin/cooking-jobs/{id}/reschedule', 409, error('RESCHEDULE_SAME_DAY'));
  await save.click();
  await expect(slots).toHaveAttribute('aria-invalid', 'true');
  await expect(slots).toHaveAccessibleDescription('المهمة في هذا اليوم والموعد أصلًا. اختر يومًا أو موعدًا آخر.');
  await expect(dialog.getByLabel('اليوم الجديد')).not.toHaveAttribute('aria-invalid', 'true');

  api.on('post', '/v1/admin/cooking-jobs/{id}/reschedule', 200, ({ body }) => ({ ...j, dueAt: `${body.date}T05:00:00.000Z` }));
  await save.click();
  await toast(page, new RegExp(`نُقل الطلب ${j.orderNumber} إلى .+ · مُسند للمطبخ`));
  expect(api.callsTo('post', `/v1/admin/cooking-jobs/${j.id}/reschedule`).at(-1)!.body).toEqual({ date: riyadh(2), slotId: NEXT });
});

test('the order’s «الطبخ» card reads cookingJob.job (kitchen, status, due time), and «جاهز» is the kitchen’s, not the admin’s', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/me', 200, adminMe({ platformVendorId: VENDOR_ID }));
  api.on('get', '/v1/admin/vendors', 200, { items: [], nextCursor: null });
  api.on('get', '/v1/admin/orders', 200, { items: [], nextCursor: null }); // the shell's order search
  const j = job(7, { orderId: ORDER_ID, status: 'meat_preparing', kitchen: CENTRAL, dueAt: `${riyadh(1)}T13:00:00.000Z` });
  const cooked = (cookingJob: Schemas['OrderResponseDto']['cookingJob']) => order({ orderType: 'cooked', status: 'preparing', allowedTransitions: ['ready', 'cancelled'], cookingJob });
  let current = cooked({
    stage: 'preparing', kitchenName: CENTRAL.name, dueAt: j.dueAt,
    stages: (['preparing', 'at_kitchen', 'cooking', 'ready', 'on_the_way'] as const).map((stage) => ({ stage, at: null })), job: j,
  });
  api.on('get', '/v1/admin/orders/{id}', 200, () => current);
  await page.goto(`/admin/orders/${ORDER_ID}`);
  const card = page.getByRole('region', { name: 'الطبخ' });
  await expect(card).toContainText('مطبخ جزلة المركزي');
  await expect(card).toContainText('اللحم قيد التجهيز');
  await expect(card).toContainText('مندي لحم');
  await expect(card).toContainText('4:00');
  const actions = page.getByRole('group', { name: 'تحديث حالة الطلب' });
  await expect(actions.getByRole('button', { name: 'جاهز' })).toHaveCount(0);

  // No job on the order: no card, and «جاهز» is the admin's again.
  current = cooked(null);
  await page.reload();
  await expect(actions.getByRole('button', { name: 'جاهز' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'الطبخ' })).toHaveCount(0);
});

test('the kitchen board: a kitchen account disabled since sign-in (ACCOUNT_DISABLED) is signed out and told why', async ({ page, context, api }) => {
  await signInAs(context, ['kitchen']);
  api.on('get', '/v1/kitchen/jobs', 403, error('ACCOUNT_DISABLED'));
  // The side nav's GET /v1/kitchen/me is read once per tab; the board's poll is what meets the disabled account later.
  api.on('get', '/v1/kitchen/me', 200, { userId: '40404040-1111-4111-8111-000000000009', phone: '+966*******78', audience: 'kitchen', organisationId: CENTRAL.id, sessionId: '40404040-2222-4222-8222-000000000009', kitchen: null });
  api.on('post', '/v1/public/auth/logout', 204, null);
  await page.goto('/kitchen');
  await expect(page).toHaveURL(/\/login\?panel=kitchen&next=%2Fkitchen&reason=disabled$/);
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveText('هذا الحساب موقوف. تواصل مع إدارة جزلة.');
  expect(api.callsTo('get', '/v1/kitchen/jobs')[0]!.auth).toBe(`Bearer ${TOKEN.kitchen}`);
});
