import type { Page } from '@playwright/test';
import { adminMe, clientSettings, order, ORDER_ID, riyadh, summary, vendor, VENDOR_ID, vendorProfile } from './fixtures';
import { error, expect, signInAs, test } from './stub';
import { pick, pickDate } from '../e2e/pickers';
const OTHER_VENDOR = '6f1c1b1e-1111-4111-8111-000000000009';
// ORD-DSH-1 (#88) on the real build: GET /v1/{admin,vendor}/orders(/{id}), named order actions, and the board's
// live path. The stub API is not socket.io, so the server's relay cannot connect: every stream ends at once
// (onUnavailable) and the board settles on the bounded poll — exactly the fallback the contract promises
// (orders.md, "Realtime order notifications"): this suite pins that fallback end to end.

const table = (page: Page) => page.getByRole('table', { name: 'الطلبات' });
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text)).toBeVisible();
const page1 = (...items: ReturnType<typeof summary>[]) => ({ items, nextCursor: null });
/**
 * Waits until the screen stops reading `path`. Against this non-socket stub, every successful poll retries the stream,
 * which fails and starts a fresh poll whose first read is a new diff baseline: a reply changed before that read is
 * absorbed into the baseline (no "new" tint). Settled means no read for a full interval.
 */
async function settled(api: { callsTo: (m: 'get', p: string) => unknown[] }, path: string) {
  let last = -1;
  await expect
    .poll(() => {
      const n = api.callsTo('get', path).length;
      const same = n === last && n >= 2;
      last = n;
      return same;
    }, { intervals: [800], timeout: 15_000 })
    .toBe(true);
}

test.beforeEach(async ({ api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 }); // the side nav badge
  api.on('get', '/v1/admin/vendors', 200, { items: [vendor()], nextCursor: null });
  api.on('get', '/v1/vendor/profile', 200, vendorProfile()); // the vendor side nav's store card
});

test('the admin board reads the list with the contract query, and filters', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/orders', 200, page1(summary(), summary({ id: '0a0a0a0a-2222-4222-8222-000000000002', number: 'JZ-261123-0002', status: 'preparing', paymentMethod: 'mada', customer: { id: '0b0b0b0b-3333-4333-8333-000000000002', name: null, phone: '+966500000000' } })));
  await page.goto('/admin/orders');
  // The board's live layer settles first (its own open hint, then the poll baseline
  // once the stream ends against this non-socket stub), so the filter reads come last.
  await expect.poll(() => api.callsTo('get', '/v1/admin/orders').length).toBeGreaterThanOrEqual(2);
  const row = table(page).getByRole('row').filter({ hasText: 'JZ-261123-0001' });
  await expect(row).toContainText('سعد العتيبي');
  await expect(row).toContainText('مجازر الفلاح');
  await expect(row).toContainText('بانتظار التأكيد');
  await expect(row).toContainText('193.00');
  await expect(table(page).getByRole('row').filter({ hasText: 'JZ-261123-0002' })).toContainText('—'); // no customer name

  await pick(page.getByLabel('الحالة', { exact: true }), 'new');
  await pick(page.getByLabel('طريقة الدفع'), 'cod');
  await pick(page.getByLabel('المتجر', { exact: true }), { label: 'مجازر الفلاح' });
  await pickDate(page.getByLabel('التاريخ', { exact: true }), riyadh(1));
  await expect.poll(() => api.callsTo('get', '/v1/admin/orders').at(-1)?.query.toString()).toBe(
    new URLSearchParams({ status: 'new', paymentMethod: 'cod', vendorId: vendor().id, fulfilmentDate: riyadh(1) }).toString(),
  );
});

test('the vendor side nav names the store from GET /v1/vendor/profile', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/vendor/orders', 200, page1());
  await page.goto('/vendor/orders');
  await expect(page.getByRole('navigation', { name: 'القائمة الرئيسية' }).getByText('مجازر الفلاح')).toBeVisible();
});

test('a new order appears without a refresh (polling), tinted', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/vendor/orders', 200, page1(summary()));
  await page.clock.install();
  await page.goto('/vendor/orders');
  await expect(table(page).getByText('JZ-261123-0001')).toBeVisible();
  // The live layer reads its own pages first (an open hint, then the poll baselines once the refused stream ends
  // against this non-socket stub, and again after the retried stream fails): wait for the last baseline.
  await settled(api, '/v1/vendor/orders');
  const fresh = summary({ id: '0a0a0a0a-2222-4222-8222-000000000009', number: 'JZ-261123-0009', createdAt: new Date().toISOString() });
  api.on('get', '/v1/vendor/orders', 200, page1(fresh, summary()));
  await page.clock.runFor(16_000);
  const row = table(page).getByRole('row').filter({ hasText: 'JZ-261123-0009' });
  await expect(row).toBeVisible();
  await expect(row).toHaveClass(/row-new/);
});

test('the vendor moves an order with its allowedTransitions; a refused move reloads the order', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  // The order as the API holds it: a live re-read (an order hint, the poll's resync) sees the move, as on the real API.
  let current = order({ status: 'confirmed', paymentMethod: 'mada', allowedTransitions: ['preparing'] });
  api.on('get', '/v1/vendor/orders', 200, page1(summary({ status: 'confirmed', paymentMethod: 'mada' })));
  api.on('get', '/v1/vendor/orders/{id}', 200, () => current);
  api.on('post', '/v1/vendor/orders/{id}/start-preparing', 200, () => (current = order({ status: 'preparing', allowedTransitions: ['ready'] })));
  await page.goto(`/vendor/orders/${ORDER_ID}`);
  await expect(page.getByRole('heading', { level: 1, name: 'الطلب JZ-261123-0001' })).toBeVisible();
  // The line's options from the contract: size weight, cutting, packaging enum, exclusions.
  await expect(page.getByText('500 جم · تقطيع: ستيك · تغليف: كيس مفرّغ · بدون: الدهن')).toBeVisible();
  await expect(page.getByText('حي الملقا، شارع أنس بن مالك، 12، الرياض')).toBeVisible();
  await expect(page.getByText('ملاحظة العنوان: البوابة الثانية')).toBeVisible();

  const actions = page.getByRole('group', { name: 'تحديث حالة الطلب' });
  await expect(actions.getByRole('button')).toHaveCount(1); // only what allowedTransitions offers
  await actions.getByRole('button', { name: 'بدء التجهيز' }).click();
  await toast(page, 'تم تحديث حالة الطلب إلى «قيد التجهيز»');
  expect(api.callsTo('post', `/v1/vendor/orders/${ORDER_ID}/start-preparing`)[0]!.body).toEqual({});
  await expect(actions.getByRole('button', { name: 'جاهز' })).toBeVisible();

  // Moved elsewhere meanwhile: ORDER_TRANSITION_NOT_ALLOWED, and the order is read again.
  // The refusal is the moment the API's order is already cancelled: a re-read before the click still offers «جاهز».
  api.on('post', '/v1/vendor/orders/{id}/mark-ready', 409, () => {
    current = order({ status: 'cancelled', allowedTransitions: [], cancelReason: 'طلب العميل الإلغاء' });
    return error('ORDER_TRANSITION_NOT_ALLOWED', { from: 'preparing', to: 'ready' });
  });
  const reads = api.callsTo('get', `/v1/vendor/orders/${ORDER_ID}`).length;
  await actions.getByRole('button', { name: 'جاهز' }).click();
  await toast(page, 'تغيّرت حالة الطلب');
  await expect.poll(() => api.callsTo('get', `/v1/vendor/orders/${ORDER_ID}`).length).toBeGreaterThan(reads); // live re-reads may add more
  await expect(actions).toHaveCount(0);
  await expect(page.getByText('طلب العميل الإلغاء')).toBeVisible();
});

test('an admin confirms or rejects a cash-on-delivery order', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  // The order as the API holds it: a live re-read after the move sees it, as on the real API.
  let current = order();
  api.on('get', '/v1/admin/orders/{id}', 200, () => current);
  api.on('post', '/v1/admin/orders/{id}/transition', 200, (c) =>
    (current = order({ status: 'cancelled', allowedTransitions: [], cancelReason: c.body.note ?? null })),
  );
  // The answer is the full detail, timeline included (#780): the page shows it at once (QA8 K-2).
  const accepted = { at: '2026-11-23T09:00:00.000Z', kind: 'status_changed' as const, labelAr: 'الحالة: مؤكد', labelEn: 'Status: confirmed', amountHalalas: null, actorName: 'سارة', occasionPart: null };
  // The answer is the full detail, as the next read would be (QA9 L-4: proven below without the re-read).
  api.on('post', '/v1/admin/orders/{id}/accept', 200, () => {
    current = order({ status: 'confirmed', allowedTransitions: ['preparing', 'cancelled'], timeline: [accepted] });
    return current;
  });
  await page.goto(`/admin/orders/${ORDER_ID}`);
  await expect(page.getByText('دفع عند الاستلام: راجع الطلب قبل إرساله للمتجر.')).toBeVisible();
  // Reschedule is for a ready or failed delivery only: off here, with the reason (QA U-17).
  await expect(page.getByRole('button', { name: 'إعادة جدولة' })).toBeDisabled();
  await expect(page.getByText('إعادة الجدولة متاحة حين يكون الطلب جاهزًا أو تعذّر توصيله.')).toBeVisible();

  await page.getByRole('button', { name: 'رفض الطلب' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('سبب الإلغاء').fill('العنوان خارج التغطية');
  await dialog.getByRole('button', { name: 'رفض الطلب' }).click();
  await toast(page, 'أُلغي الطلب JZ-261123-0001');
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/transition`)[0]!.body).toEqual({ to: 'cancelled', note: 'العنوان خارج التغطية' });
  await expect(page.getByText('العنوان خارج التغطية')).toBeVisible();

  current = order(); // a new COD order again, for the confirm path
  await page.reload();
  await expect(page.getByRole('button', { name: 'تأكيد الطلب' })).toBeVisible();
  // Every detail read from here on is held 4s (live events re-read too, so they can't be counted): the line must come
  // from the answer itself. The old code kept the shown timeline until a re-read, so it would show none here.
  await page.route(`**/api/admin/orders/${ORDER_ID}`, async (r) => {
    if (r.request().method() === 'GET') await new Promise((f) => setTimeout(f, 4_000));
    await r.continue();
  });
  await page.getByRole('button', { name: 'تأكيد الطلب' }).click();
  await toast(page, 'تم تأكيد الطلب JZ-261123-0001');
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/accept`)).toHaveLength(1);
  await expect(page.getByRole('region', { name: 'السجل الكامل' }).getByRole('listitem')).toContainText('الحالة: مؤكد', { timeout: 2_000 });
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/transition`)).toHaveLength(1);
});

test('an admin cancels with a partial refund to the card: the contract body, then a refused amount and a flag that is off', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  const paid = order({
    status: 'confirmed', paymentMethod: 'mada', totalHalalas: 19300, allowedTransitions: ['preparing'], // cancel follows canCancel (QA F-4)
    payment: { method: 'mada', status: 'captured', paymentId: 'pay_1', walletHalalas: 0, walletRestoredHalalas: 0, walletPaidHalalas: 0, cardOrCashPaidHalalas: 19300, walletGivenBackHalalas: 0, cardLast4: '4821' },
  });
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  let current = paid;
  api.on('get', '/v1/admin/orders/{id}', 200, () => current);
  api.on('post', '/v1/admin/orders/{id}/cancel', 200, (c) =>
    (current = order({ ...paid, status: 'cancelled', allowedTransitions: [], canCancel: false, cancelReason: c.body.reason,
      refunds: [{ id: 'r1', amountHalalas: c.body.refundHalalas ?? 19300, destination: 'original', status: 'pending', reason: c.body.reason, createdAt: '2026-11-23T09:00:00.000Z', overdue: false }] })),
  );
  await page.goto(`/admin/orders/${ORDER_ID}`);
  await page.getByRole('button', { name: 'إلغاء واسترجاع' }).first().click();
  const dialog = page.getByRole('dialog');
  const amount = dialog.getByLabel('المبلغ المسترد (ر.س)');
  await expect(amount).toHaveValue('193.00');
  // Over what can go back: said while typing, and the summary still names the card (QA7 V-1).
  await amount.fill('200');
  await expect(dialog.getByText('اكتب مبلغًا من 0 إلى 193.00 ر.س')).toBeVisible();
  await expect(dialog.getByText('سيُسترجع مبلغ 193.00 ر.س إلى بطاقة مدى ••4821 خلال 3 إلى 5 أيام عمل.')).toBeVisible();
  await amount.fill('50');
  await expect(dialog.getByText('اكتب مبلغًا من 0 إلى 193.00 ر.س')).toHaveCount(0);
  await expect(dialog.getByText('سيُسترجع مبلغ 50.00 ر.س إلى بطاقة مدى ••4821 خلال 3 إلى 5 أيام عمل.')).toBeVisible();
  await dialog.getByLabel('سبب الإلغاء').fill('نفاد المنتج');
  await dialog.getByRole('button', { name: 'تأكيد الإلغاء' }).click();
  await toast(page, 'أُلغي الطلب JZ-261123-0001');
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/cancel`)[0]!.body).toEqual({ reason: 'نفاد المنتج', refundTo: 'card', refundHalalas: 5000 });
  await expect(page.getByText('50.00 ر.س · قيد التنفيذ')).toBeVisible();

  // All of it to the wallet sends no amount; a refused amount lands on the field; the flag off says so.
  current = paid;
  await page.reload();
  api.on('post', '/v1/admin/orders/{id}/cancel', 422, error('REFUND_EXCEEDS_PAID', { refundableHalalas: 10000 }));
  await page.getByRole('button', { name: 'إلغاء واسترجاع' }).first().click();
  await dialog.getByRole('button', { name: 'محفظة العميل' }).click();
  await dialog.getByLabel('سبب الإلغاء').fill('طلب العميل');
  await dialog.getByRole('button', { name: 'تأكيد الإلغاء' }).click();
  await expect(dialog.getByText('اكتب مبلغًا من 0 إلى 100.00 ر.س')).toBeVisible();
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/cancel`)[1]!.body).toEqual({ reason: 'طلب العميل', refundTo: 'wallet' });
  api.on('post', '/v1/admin/orders/{id}/cancel', 404, error('FEATURE_DISABLED'));
  await dialog.getByRole('button', { name: 'تأكيد الإلغاء' }).click();
  await toast(page, 'الإلغاء مع الاسترداد غير مفعّل. فعّله من الإعدادات ← المزايا.');
});

test('a cancel reason the system wrote reads in words; an unknown code is never shown raw; typed text shows as is (QA r4 N-7)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  for (const [path, reason, label, text] of [
    ['', 'occasion_cancelled', 'سبب الإلغاء', 'ألغى العميل طلب المناسبة'],
    ['', 'changed_mind: بغيت أغيّر الموعد', 'سبب الإلغاء', 'غيّر العميل رأيه · بغيت أغيّر الموعد'],
    ['', 'other', 'سبب الإلغاء', 'سبب آخر'],
    ['', 'payment_timeout', 'سبب الإلغاء', 'أُلغي تلقائيًا من النظام'],
    ['', 'تغيّرت الخطة', 'سبب الإلغاء', 'تغيّرت الخطة'],
    ['/en', 'occasion_cancelled', 'Cancellation reason', 'Customer cancelled the occasion request'], // last: /en sets NEXT_LOCALE
  ] as const) {
    api.on('get', '/v1/admin/orders/{id}', 200, order({ status: 'cancelled', allowedTransitions: [], canCancel: false, cancelReason: reason }));
    await page.goto(`${path}/admin/orders/${ORDER_ID}`);
    await expect(page.getByRole('term').filter({ hasText: label }).locator('xpath=following-sibling::dd[1]')).toHaveText(text);
  }
});

test('a delivered order cannot be cancelled: the button is off with its reason (QA F-4)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  api.on('get', '/v1/admin/orders/{id}', 200, order({ status: 'delivered', allowedTransitions: [], canCancel: false }));
  await page.goto(`/admin/orders/${ORDER_ID}`);
  for (const b of await page.getByRole('button', { name: 'إلغاء واسترجاع' }).all()) await expect(b).toBeDisabled();
  await expect(page.getByText('الطلب مكتمل.')).toBeVisible();
});

test('cancel off in the settings: the button is off and says so; on, the cancel rule is said (QA G-3)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  api.on('get', '/v1/admin/orders/{id}', 200, order({ status: 'confirmed', allowedTransitions: ['preparing'], canCancel: false }));
  await page.goto(`/admin/orders/${ORDER_ID}`);
  for (const b of await page.getByRole('button', { name: 'إلغاء واسترجاع' }).all()) await expect(b).toBeDisabled();
  await expect(page.getByText('الإلغاء متوقف من الإعدادات.')).toBeVisible();

  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { cancellation: true }));
  await page.reload();
  await expect(page.getByText('الإلغاء متاح حتى تسليم الطلب، ولا يُتاح بعد التسليم أو الإرجاع أو الإلغاء.')).toBeVisible();
  await expect(page.getByText('الإلغاء متوقف من الإعدادات.')).toHaveCount(0);
});

test('an admin reschedules a ready delivery: the days from reschedule-days, a full one not offered, the contract body, the order read again (QA U-17)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  let current = order({ status: 'ready', allowedTransitions: ['picked_up', 'cancelled'] });
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  api.on('get', '/v1/admin/orders/{id}', 200, () => current);
  // The API leaves the current day out and gives each unavailable day its reason.
  const day = (n: number, full = false) => ({ date: riyadh(n), isAvailable: !full, reason: full ? ('FULL' as const) : null, window: full ? null : { start: '16:00', end: '22:00' }, label: null, hijriDay: null, slots: null });
  api.on('get', '/v1/admin/orders/{id}/reschedule-days', 200, { items: [day(2, true), day(3)] });
  api.on('post', '/v1/admin/orders/{id}/reschedule', 200, ({ body }) => {
    const date = (body as { date: string }).date;
    // The API's reschedule line names the new day (QA U-4): the page shows it as given.
    const moved = { at: '2026-11-23T09:00:00.000Z', kind: 'delivery_rescheduled' as const, labelAr: `إعادة جدولة التوصيل إلى ${date}`, labelEn: `Delivery rescheduled to ${date}`, amountHalalas: null, actorName: 'سارة', occasionPart: null };
    current = order({ ...current, fulfilmentDate: date, timeline: [moved] });
    return { id: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b', orderId: ORDER_ID, orderNumber: current.number, deliveryDate: current.fulfilmentDate, window: current.window, vendorId: VENDOR_ID, provider: 'manual', externalId: null, status: 'created' as const, active: true, courierName: null, courierPhone: null, trackingUrl: null, codAmountHalalas: 0, attempts: 1, createdAt: '2026-11-23T07:00:00.000Z', history: [] };
  });
  await page.goto(`/admin/orders/${ORDER_ID}`);
  await page.getByRole('button', { name: 'إعادة جدولة' }).click();
  const dialog = page.getByRole('dialog', { name: 'إعادة جدولة التوصيل' });
  await dialog.getByLabel('اليوم الجديد').click();
  const list = page.getByRole('listbox');
  await expect(list.getByRole('option').filter({ hasText: 'مكتمل' })).toHaveAttribute('aria-disabled', 'true'); // day 2: FULL
  await expect(list.getByRole('option')).toHaveCount(3); // «اختر» and the two days the API offers
  await list.locator('[role=option]:not([aria-disabled])').last().click();
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await toast(page, 'تم حفظ الموعد الجديد');
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/reschedule`)[0]!.body).toEqual({ date: riyadh(3) });
  const line = page.getByRole('region', { name: 'السجل الكامل' }).getByRole('listitem');
  await expect(line).toContainText(`إعادة جدولة التوصيل إلى ${riyadh(3)}`);
  await expect(line).toContainText('بواسطة سارة');
});

test('an Eid al-Adha order reschedules to a slot of the new day: its own slot is not offered, another day drops the pick, save waits for a slot, the body names it, ADHA_SLOT_REQUIRED says the API message', async ({ page, context, api }) => {
  const OLD = 'a1b2c3d4-0000-4000-8000-000000000001';
  const FULL = 'b2c3d4e5-0000-4000-8000-000000000002';
  const OPEN = 'c3d4e5f6-0000-4000-8000-000000000003';
  await signInAs(context, ['admin']);
  const adha = order({ orderType: 'adha', status: 'ready', fulfilmentDate: riyadh(3), allowedTransitions: ['out_for_delivery', 'cancelled'], window: { start: '07:00', end: '11:00' }, adha: { slotId: OLD, slotStart: '07:00', slotEnd: '11:00', cancelUntil: '2027-05-14T04:00:00.000Z' } });
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  api.on('get', '/v1/admin/orders/{id}', 200, adha);
  const slot = (id: string, start: string, end: string, remaining: number) => ({ id, start, end, capacity: 40, remaining, isAvailable: remaining > 0 });
  api.on('get', '/v1/admin/orders/{id}/reschedule-days', 200, {
    // Its own day is kept: another slot of it is a move (#131); its own slot is not.
    items: [
      { date: riyadh(3), isAvailable: true, reason: null, window: null, label: { ar: 'ثاني أيام العيد', en: 'Second day of Eid' }, hijriDay: 11, slots: [slot(OLD, '07:00', '11:00', 5), slot(OPEN, '13:00', '17:00', 12)] },
      { date: riyadh(4), isAvailable: true, reason: null, window: null, label: { ar: 'ثالث أيام العيد', en: 'Third day of Eid' }, hijriDay: 12, slots: [slot(FULL, '07:00', '11:00', 0)] },
    ],
  });
  api.on('post', '/v1/admin/orders/{id}/reschedule', 409, { ...error('ADHA_SLOT_REQUIRED', { reason: 'notOnDate' }), message: 'الفترة المختارة ليست من فترات هذا اليوم.' });
  await page.goto(`/admin/orders/${ORDER_ID}`);

  const open = async () => {
    await page.getByRole('button', { name: 'إعادة جدولة' }).click();
    const dialog = page.getByRole('dialog', { name: 'إعادة جدولة التوصيل' });
    await expect(dialog.getByRole('button', { name: 'حفظ الموعد' })).toBeDisabled(); // no slot yet
    return dialog;
  };
  let dialog = await open();
  const list = page.getByRole('listbox');
  await dialog.getByLabel('الفترة').click();
  await expect(list.locator(`[role=option][data-value="${OLD}"]`)).toHaveAttribute('aria-disabled', 'true'); // its own slot
  await list.locator(`[role=option][data-value="${OPEN}"]`).click();
  await expect(dialog.getByRole('button', { name: 'حفظ الموعد' })).toBeEnabled();
  // Another day drops the picked slot; that day's only slot is full.
  await pick(dialog.getByLabel('اليوم الجديد'), riyadh(4));
  await expect(dialog.getByRole('button', { name: 'حفظ الموعد' })).toBeDisabled();
  await pick(dialog.getByLabel('اليوم الجديد'), riyadh(3));
  await pick(dialog.getByLabel('الفترة'), OPEN);
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await toast(page, 'الفترة المختارة ليست من فترات هذا اليوم.');
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/reschedule`)[0]!.body).toEqual({ date: riyadh(3), slotId: OPEN });

  api.on('post', '/v1/admin/orders/{id}/reschedule', 200, { id: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b', orderId: ORDER_ID, orderNumber: adha.number, deliveryDate: riyadh(3), window: { start: '13:00', end: '17:00' }, vendorId: VENDOR_ID, provider: 'manual', externalId: null, status: 'created' as const, active: true, courierName: null, courierPhone: null, trackingUrl: null, codAmountHalalas: 0, attempts: 1, createdAt: '2026-11-23T07:00:00.000Z', history: [] });
  dialog = await open();
  await pick(dialog.getByLabel('الفترة'), OPEN);
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await toast(page, 'تم حفظ الموعد الجديد');
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/reschedule`)[1]!.body).toEqual({ date: riyadh(3), slotId: OPEN });
});

test('an admin refunds a returned order: the contract body and Idempotency-Key, a retry keeps the key, a stale order reloads (QA R-U-4)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  const returned = order({
    status: 'returned', paymentMethod: 'card', totalHalalas: 30000, allowedTransitions: [], refundableHalalas: 25000, refundableCardHalalas: 25000,
    payment: { method: 'card', status: 'captured', paymentId: 'pay_1', walletHalalas: 5000, walletRestoredHalalas: 0, walletPaidHalalas: 5000, cardOrCashPaidHalalas: 25000, walletGivenBackHalalas: 5000, cardLast4: '4821' },
  });
  let current = returned;
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  api.on('get', '/v1/admin/orders/{id}', 200, () => current);
  api.on('post', '/v1/admin/orders/{id}/refund', 422, error('REFUND_EXCEEDS_PAID', { refundableHalalas: 15000 }));
  await page.goto(`/admin/orders/${ORDER_ID}`);
  await expect(page.getByText('رجع إلى المحفظة', { exact: true })).toBeVisible();
  await expect(page.getByText('محجوز بانتظار الاسترداد')).toBeVisible();

  await page.getByRole('button', { name: 'استرداد', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'استرداد مبلغ الطلب JZ-261123-0001؟' });
  await expect(dialog.getByLabel('المبلغ المسترد (ر.س)')).toHaveValue('250.00');
  await dialog.getByLabel('المبلغ المسترد (ر.س)').fill('200');
  await dialog.getByLabel('سبب الاسترداد').fill('رجع الطلب بعد تعذّر التوصيل');
  await dialog.getByRole('button', { name: 'تأكيد الاسترداد' }).click();
  await expect(dialog.getByText('اكتب مبلغًا أكبر من 0 وحتى 150.00 ر.س')).toBeVisible();

  api.on('post', '/v1/admin/orders/{id}/refund', 200, (c) =>
    (current = order({ ...returned, refundableHalalas: 5000, refundableCardHalalas: 0,
      refunds: [{ id: 'r1', amountHalalas: (c.body as { refundHalalas: number }).refundHalalas, destination: 'original', status: 'pending', reason: 'رجع', createdAt: '2026-11-23T09:00:00.000Z', overdue: false }] })),
  );
  await dialog.getByLabel('المبلغ المسترد (ر.س)').fill('120');
  await dialog.getByRole('button', { name: 'تأكيد الاسترداد' }).click();
  await toast(page, 'تم استرداد 120.00 ر.س من الطلب JZ-261123-0001');
  const [refused, done] = api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/refund`);
  expect(done!.body).toEqual({ reason: 'رجع الطلب بعد تعذّر التوصيل', refundTo: 'card', refundHalalas: 12000 });
  expect(done!.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
  expect(done!.idempotencyKey).toBe(refused!.idempotencyKey); // the same attempt
  await expect(page.getByText('120.00 ر.س · قيد التنفيذ')).toBeVisible();

  // Someone else changed it meanwhile: the order reloads.
  api.on('post', '/v1/admin/orders/{id}/refund', 409, error('ORDER_NOT_RETURNED', { status: 'cancelled' }));
  await page.getByRole('button', { name: 'استرداد', exact: true }).click();
  await expect(dialog.getByText('سيُضاف مبلغ 50.00 ر.س إلى محفظة العميل فورًا.')).toBeVisible();
  await dialog.getByLabel('سبب الاسترداد').fill('باقي المبلغ');
  const reads = api.callsTo('get', `/v1/admin/orders/${ORDER_ID}`).length;
  await dialog.getByRole('button', { name: 'تأكيد الاسترداد' }).click();
  await toast(page, 'تغيّرت حالة الطلب، حدّثنا الصفحة');
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/refund`)[2]!.body).toEqual({ reason: 'باقي المبلغ', refundTo: 'wallet' });
  await expect.poll(() => api.callsTo('get', `/v1/admin/orders/${ORDER_ID}`).length).toBeGreaterThan(reads);
});

test('a cancelled order with money still held: «استرداد» and the held line, the same body and Idempotency-Key (QA G-2)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  const cancelled = order({
    status: 'cancelled', paymentMethod: 'mada', totalHalalas: 19300, allowedTransitions: [], canCancel: false, refundableHalalas: 14300, refundableCardHalalas: 0,
    payment: { method: 'mada', status: 'refunded', paymentId: 'pay_1', walletHalalas: 0, walletRestoredHalalas: 0, walletPaidHalalas: 0, cardOrCashPaidHalalas: 19300, walletGivenBackHalalas: 0, cardLast4: '4821' },
    refunds: [{ id: 'r1', amountHalalas: 5000, destination: 'original', status: 'pending', reason: 'نفاد المنتج', createdAt: '2026-11-23T09:00:00.000Z', overdue: false }],
  });
  let current = cancelled;
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  api.on('get', '/v1/admin/orders/{id}', 200, () => current);
  api.on('post', '/v1/admin/orders/{id}/refund', 200, () => (current = order({ ...cancelled, refundableHalalas: 0 })));
  await page.goto(`/admin/orders/${ORDER_ID}`);
  await expect(page.getByText('محجوز بانتظار الاسترداد')).toBeVisible();
  await page.getByRole('button', { name: 'استرداد', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'استرداد مبلغ الطلب JZ-261123-0001؟' });
  await expect(dialog.getByText('سيُضاف مبلغ 143.00 ر.س إلى محفظة العميل فورًا.')).toBeVisible();
  await dialog.getByLabel('سبب الاسترداد').fill('باقي المبلغ');
  await dialog.getByRole('button', { name: 'تأكيد الاسترداد' }).click();
  await toast(page, 'تم استرداد 143.00 ر.س من الطلب JZ-261123-0001');
  const [call] = api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/refund`);
  expect(call!.body).toEqual({ reason: 'باقي المبلغ', refundTo: 'wallet' });
  expect(call!.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
  // Nothing held any more: no button, no held line.
  await expect(page.getByRole('button', { name: 'استرداد', exact: true })).toHaveCount(0);
  await expect(page.getByText('محجوز بانتظار الاسترداد')).toHaveCount(0);
});

test('the internal note: PATCH UpdateOrderInternalNoteDto, then cleared; the full timeline in the API\'s words (ADM-DSH-2 #114)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  let current = order({
    status: 'confirmed', allowedTransitions: ['preparing'],
    timeline: [
      { at: '2026-11-23T07:00:00.000Z', kind: 'status_changed', labelAr: 'الحالة: جديد', labelEn: 'Status: new', amountHalalas: null, actorName: null, occasionPart: null },
      { at: '2026-11-23T08:00:00.000Z', kind: 'refund_created', labelAr: 'استرداد إلى المحفظة (تم)', labelEn: 'Refund to the wallet (succeeded)', amountHalalas: 3400, actorName: 'سارة', occasionPart: null },
    ],
  });
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  api.on('get', '/v1/admin/orders/{id}', 200, () => current);
  // As the API since #780: the answer is the full detail. Its extra line is only in the answer, so it shows the
  // page took the answer as is, with no re-read putting the old timeline back (QA8 K-2).
  const noted = { at: '2026-11-23T09:00:00.000Z', kind: 'status_changed' as const, labelAr: 'الحالة: مؤكد', labelEn: 'Status: confirmed', amountHalalas: null, actorName: 'سارة', occasionPart: null };
  api.on('patch', '/v1/admin/orders/{id}/internal-note', 200, (c) => {
    current = order({ ...current, internalNote: c.body.note || null });
    return { ...current, timeline: [...current.timeline, noted] };
  });
  await page.goto(`/admin/orders/${ORDER_ID}`);
  const history = page.getByRole('region', { name: 'السجل الكامل' });
  await expect(history.getByRole('listitem')).toHaveCount(2);
  await expect(history.getByRole('listitem').nth(1)).toContainText('استرداد إلى المحفظة (تم) · 34.00');
  await expect(history.getByRole('listitem').nth(1)).toContainText('بواسطة سارة');

  const note = page.getByRole('region', { name: 'ملاحظة داخلية' });
  await expect(note.getByRole('button', { name: 'حفظ الملاحظة' })).toBeDisabled();
  await note.getByLabel('الملاحظة').fill('  العميل طلب التوصيل بعد العصر  ');
  await note.getByRole('button', { name: 'حفظ الملاحظة' }).click();
  await toast(page, 'حُفظت الملاحظة');
  expect(api.callsTo('patch', `/v1/admin/orders/${ORDER_ID}/internal-note`)[0]!.body).toEqual({ note: 'العميل طلب التوصيل بعد العصر' });
  const reads = api.callsTo('get', `/v1/admin/orders/${ORDER_ID}`).length;
  await expect(history.getByRole('listitem')).toHaveCount(3);
  await expect(history.getByRole('listitem').nth(2)).toContainText('الحالة: مؤكد');
  expect(api.callsTo('get', `/v1/admin/orders/${ORDER_ID}`)).toHaveLength(reads);
  await page.reload();
  await expect(note.getByLabel('الملاحظة')).toHaveValue('العميل طلب التوصيل بعد العصر');
  await note.getByLabel('الملاحظة').fill('');
  await note.getByRole('button', { name: 'حفظ الملاحظة' }).click();
  await toast(page, 'حُذفت الملاحظة');
  expect(api.callsTo('patch', `/v1/admin/orders/${ORDER_ID}/internal-note`)[1]!.body).toEqual({ note: '' });
});

test('the «بانتظار الاسترداد» view sends refundPending=true and shows the amount still to refund (ADM-DSH-2 #114, QA7 V-2)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/orders', 200, page1(summary({ status: 'cancelled', totalHalalas: 6400, refundPendingHalalas: 4400 })));
  await page.goto('/admin/orders');
  await expect(page.getByRole('columnheader', { name: 'المتبقي للاسترداد' })).toHaveCount(0);
  const views = page.getByRole('group', { name: 'عروض محفوظة' });
  await views.getByRole('button', { name: 'بانتظار الاسترداد' }).click();
  await expect(views.getByRole('button', { name: 'بانتظار الاسترداد' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => api.callsTo('get', '/v1/admin/orders').at(-1)?.query.get('refundPending')).toBe('true');
  await expect(page.getByRole('columnheader', { name: 'المتبقي للاسترداد' })).toBeVisible();
  const row = page.getByRole('row').filter({ hasText: 'JZ-261123-0001' });
  await expect(row).toContainText('64.00');
  await expect(row).toContainText('44.00');
  await views.getByRole('button', { name: 'تعذّر التسليم' }).click();
  await expect.poll(() => api.callsTo('get', '/v1/admin/orders').at(-1)?.query.get('status')).toBe('delivery_failed');
  expect(api.callsTo('get', '/v1/admin/orders').at(-1)!.query.get('refundPending')).toBeNull();
});

test('the COD review offers only what allowedTransitions holds', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  api.on('get', '/v1/admin/orders/{id}', 200, order({ allowedTransitions: [] }));
  await page.goto(`/admin/orders/${ORDER_ID}`);
  await expect(page.getByRole('heading', { level: 1, name: 'الطلب JZ-261123-0001' })).toBeVisible();
  await expect(page.getByText('دفع عند الاستلام: راجع الطلب قبل إرساله للمتجر.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'تأكيد الطلب' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'رفض الطلب' })).toHaveCount(0);

  api.on('get', '/v1/admin/orders/{id}', 200, order({ allowedTransitions: ['cancelled'] }));
  await page.reload();
  await expect(page.getByRole('button', { name: 'رفض الطلب' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'تأكيد الطلب' })).toHaveCount(0);
});

test('PERMISSION_DENIED and NOT_FOUND', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/vendor/orders', 403, error('PERMISSION_DENIED'));
  api.on('get', '/v1/vendor/orders/{id}', 404, error('NOT_FOUND'));
  await page.goto('/vendor/orders');
  await expect(page.getByRole('status').filter({ hasText: 'ليست لديك صلاحية' })).toBeVisible();
  await page.goto(`/vendor/orders/${ORDER_ID}`);
  await expect(page.getByText('الطلب غير موجود')).toBeVisible();
});

test('an orders-only admin (no vendors permission) gets JAZLA’s order actions from GET /v1/admin/me (QA U-21)', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/me', 200, adminMe({ isOwner: false, permissions: ['orders'], platformVendorId: VENDOR_ID }));
  api.on('get', '/v1/admin/vendors', 403, error('PERMISSION_DENIED'));
  api.on('get', '/v1/admin/orders', 200, page1()); // the shell's order search
  let current = order({ status: 'ready', allowedTransitions: ['out_for_delivery'] });
  api.on('get', '/v1/admin/orders/{id}', 200, () => current);
  await page.goto(`/admin/orders/${ORDER_ID}`);
  await expect(page.getByRole('button', { name: 'طلب مندوب' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'حفظ توثيق الطزاجة' })).toBeVisible();
  // The assign API is the `delivery` area's (QA U-6): no button that can only be refused.
  await expect(page.getByText('لم يُعيَّن مندوب بعد')).toBeVisible();
  await expect(page.getByRole('button', { name: 'تعيين مندوب' })).toHaveCount(0);

  current = order({ status: 'ready', allowedTransitions: ['out_for_delivery'], vendor: { ...order().vendor, id: OTHER_VENDOR } });
  await page.reload();
  await expect(page.getByText('JZ-261123-0001').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'طلب مندوب' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'حفظ توثيق الطزاجة' })).toHaveCount(0);
  expect(api.callsTo('get', '/v1/admin/vendors')).toHaveLength(0);
});

test('an occasion order with its balance unpaid: start-preparing answers OCCASION_BALANCE_UNPAID, said plainly, and the order is read again', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/vendor/orders', 200, page1(summary({ status: 'confirmed', paymentMethod: 'mada' })));
  api.on('get', '/v1/vendor/orders/{id}', 200, order({ orderType: 'occasion', status: 'confirmed', paymentMethod: 'mada', allowedTransitions: ['preparing'] }));
  api.on('post', '/v1/vendor/orders/{id}/start-preparing', 409, error('OCCASION_BALANCE_UNPAID'));
  await page.goto(`/vendor/orders/${ORDER_ID}`);
  const actions = page.getByRole('group', { name: 'تحديث حالة الطلب' });
  const reads = () => api.callsTo('get', `/v1/vendor/orders/${ORDER_ID}`).length;
  const before = reads();
  await actions.getByRole('button', { name: 'بدء التجهيز' }).click();
  await toast(page, 'لا يبدأ التجهيز قبل سداد المتبقي من طلب المناسبة، أو اختيار الدفع عند الاستلام.');
  await expect.poll(reads).toBeGreaterThan(before);
  await expect(actions.getByRole('button', { name: 'بدء التجهيز' })).toBeVisible(); // still confirmed
});

test('a code the page has no text for says the API\'s own message instead of a generic failure', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/vendor/orders', 200, page1(summary({ status: 'confirmed', paymentMethod: 'mada' })));
  api.on('get', '/v1/vendor/orders/{id}', 200, order({ status: 'confirmed', paymentMethod: 'mada', allowedTransitions: ['preparing'] }));
  api.on('post', '/v1/vendor/orders/{id}/start-preparing', 409, { ...error('PAYMENT_IN_PROGRESS'), message: 'دفعة الباقي لسه قيد التنفيذ، استنى نتيجتها.' });
  await page.goto(`/vendor/orders/${ORDER_ID}`);
  await page.getByRole('group', { name: 'تحديث حالة الطلب' }).getByRole('button', { name: 'بدء التجهيز' }).click();
  await toast(page, 'دفعة الباقي لسه قيد التنفيذ، استنى نتيجتها.');
});

test('an occasion order shows its service fee, what is paid, the cash still due and a link to its request; an ordinary order shows none of them', async ({ page, context, api }) => {
  const REQUEST = '4e2a9c71-8b3d-4f60-a1e5-7c9d0b2f3a48';
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/orders', 200, page1(summary()));
  api.on('get', '/v1/admin/orders/{id}', 200, order({ orderType: 'occasion', occasionRequestId: REQUEST, serviceFeeHalalas: 49567, paidHalalas: 299570, cashToCollectHalalas: 698997, totalHalalas: 998567 }));
  await page.goto(`/admin/orders/${ORDER_ID}`);
  const pay = page.locator('dl').filter({ hasText: 'رسوم الخدمة' });
  await expect(pay.getByText('495.67 ر.س')).toBeVisible();
  await expect(pay.getByText('2,995.70 ر.س')).toBeVisible();
  await expect(pay.getByText('6,989.97 ر.س')).toBeVisible();
  await expect(page.getByRole('link', { name: 'عرض طلب المناسبة' })).toHaveAttribute('href', `/admin/occasions/${REQUEST}`);

  api.on('get', '/v1/admin/orders/{id}', 200, order());
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'الطلب JZ-261123-0001' })).toBeVisible();
  for (const label of ['رسوم الخدمة', 'المدفوع', 'نقدًا عند الاستلام', 'طلب المناسبة']) await expect(page.getByText(label, { exact: true })).toHaveCount(0);
});
