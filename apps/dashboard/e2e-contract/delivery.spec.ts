import type { Page } from '@playwright/test';
import type { components } from '../src/api/schema';
import { adminMe, clientSettings, ORDER_ID, riyadh, VENDOR_ID } from './fixtures';
import { error, expect, signInAs, test } from './stub';
import { pick, pickDate } from '../e2e/pickers';

// DLV-DSH-1 (#100) on the real build: GET /v1/admin/shipments, POST …/{id}/status, GET /v1/admin/cod/outstanding,
// POST /v1/admin/cod/settlements and …/{id}/settle.

type S = components['schemas'];
const SHIPMENT_ID = '5a1e0000-0000-4000-8000-0000000a0480';
const BATCH_ID = '5b1e0000-0000-4000-8000-000000000001';
const shipment = (over: Partial<S['ShipmentResponseDto']> = {}): S['ShipmentResponseDto'] => ({
  id: SHIPMENT_ID, orderId: ORDER_ID, orderNumber: 'JZ-261221-0016', deliveryDate: '2026-12-23', window: { start: '16:00', end: '22:00' }, vendorId: VENDOR_ID, provider: 'manual', externalId: null, status: 'in_transit', active: true,
  courierName: 'ماجد الحربي', courierPhone: '+966551234567', trackingUrl: null, codAmountHalalas: 8900, attempts: 1, createdAt: '2026-12-21T09:00:00.000Z', history: [], ...over,
});
const toast = (page: Page, text: string) => expect(page.getByRole('status').getByText(text)).toBeVisible();

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 }); // the side nav badge
});

test('shipments: the page and its next page, a status move sends ChangeShipmentStatusDto, a refused move says so', async ({ page, api }) => {
  let current = shipment();
  api.on('get', '/v1/admin/shipments', 200, (c) => (c.query.get('cursor') === 'p2' ? { items: [shipment({ id: '5a1e0000-0000-4000-8000-0000000a0470', status: 'delivered', codAmountHalalas: 0 })], nextCursor: null } : { items: [current], nextCursor: 'p2' }));
  api.on('post', '/v1/admin/shipments/{id}/status', 200, (c) => (current = shipment({ status: c.body.status })));
  await page.goto('/admin/delivery');
  const table = page.getByRole('table', { name: 'الشحنات' });
  const row = table.getByRole('row').filter({ hasText: '#000A0480' });
  await expect(row).toContainText('في الطريق');
  await expect(row).toContainText('89.00');
  await expect(row.getByRole('link', { name: 'JZ-261221-0016' })).toHaveAttribute('href', `/admin/orders/${ORDER_ID}`);
  await expect(row).toContainText('23 ديسمبر 2026'); // the delivery day, not the day the shipment was made (QA U-2)
  await expect(row).toContainText('4:00 م – 10:00 م');
  // The move sits in the status cell, not the narrow actions cell it overflowed (QA7 V-6).
  await expect(row.getByRole('cell').filter({ hasText: 'في الطريق' }).getByRole('button', { name: 'تحديث حالة الشحنة 000A0480' })).toBeVisible();

  await page.getByRole('button', { name: 'تحديث حالة الشحنة 000A0480' }).click();
  const dialog = page.getByRole('dialog');
  await pick(dialog.getByRole('combobox', { name: 'الحالة الجديدة' }), 'failed');
  await dialog.getByRole('button', { name: 'تحديث الحالة' }).click();
  await toast(page, 'صارت الشحنة: تعذّر التوصيل');
  expect(api.callsTo('post', `/v1/admin/shipments/${SHIPMENT_ID}/status`)[0]!.body).toEqual({ status: 'failed' });
  await expect(row).toContainText('تعذّر التوصيل');

  api.on('post', '/v1/admin/shipments/{id}/status', 409, error('CONFLICT', { from: 'failed', to: 'returned' }));
  await page.getByRole('button', { name: 'تحديث حالة الشحنة 000A0480' }).click();
  await pick(dialog.getByRole('combobox', { name: 'الحالة الجديدة' }), 'returned');
  await dialog.getByRole('button', { name: 'تحديث الحالة' }).click();
  await toast(page, 'تعذّر تحديث الحالة. حدّث الصفحة وحاول مجددًا.');
  await page.keyboard.press('Escape'); // the dialog stays open on a refusal
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'الصفحة التالية' }).click();
  await expect(table).toContainText('#000A0470');
  expect(api.callsTo('get', '/v1/admin/shipments').at(-1)!.query.get('cursor')).toBe('p2');
});

test('shipments: the status filter is sent to the API and starts from the first page; clearing it drops it', async ({ page, api }) => {
  api.on('get', '/v1/admin/shipments', 200, (c) => {
    if (c.query.get('status') === 'failed') return { items: [shipment({ status: 'failed' })], nextCursor: null };
    return c.query.get('cursor') === 'p2' ? { items: [shipment({ id: '5a1e0000-0000-4000-8000-0000000a0470', status: 'delivered' })], nextCursor: null } : { items: [shipment()], nextCursor: 'p2' };
  });
  await page.goto('/admin/delivery');
  const table = page.getByRole('table', { name: 'الشحنات' });
  await page.getByRole('button', { name: 'الصفحة التالية' }).click();
  await expect(table).toContainText('#000A0470');

  await pick(page.getByRole('combobox', { name: 'الحالة' }), 'failed');
  await expect(table.getByRole('row').filter({ hasText: '#000A0480' })).toContainText('تعذّر التوصيل');
  const filtered = api.callsTo('get', '/v1/admin/shipments').at(-1)!.query;
  expect(filtered.get('status')).toBe('failed');
  expect(filtered.get('cursor')).toBeNull();

  await page.getByRole('button', { name: 'مسح الفلاتر', exact: true }).click();
  await expect(table).toContainText('في الطريق');
  expect(api.callsTo('get', '/v1/admin/shipments').at(-1)!.query.get('status')).toBeNull();
});

test('shipments: the delivery-day filter sends from/to, from its first page (QA U-2)', async ({ page, api }) => {
  api.on('get', '/v1/admin/shipments', 200, { items: [shipment()], nextCursor: null });
  await page.goto('/admin/delivery');
  await expect(page.getByRole('table', { name: 'الشحنات' })).toContainText('#000A0480');
  await pickDate(page.getByLabel('من يوم التوصيل'), riyadh(1));
  await expect.poll(() => api.callsTo('get', '/v1/admin/shipments').at(-1)!.query.get('from')).toBe(riyadh(1));
  await pickDate(page.getByLabel('إلى يوم التوصيل'), riyadh(2));
  await expect.poll(() => api.callsTo('get', '/v1/admin/shipments').at(-1)!.query.get('to')).toBe(riyadh(2));
  expect(api.callsTo('get', '/v1/admin/shipments').at(-1)!.query.get('from')).toBe(riyadh(1));

  api.on('get', '/v1/admin/shipments', 200, { items: [], nextCursor: null });
  await pick(page.getByRole('combobox', { name: 'الحالة' }), 'failed');
  await expect(page.getByText('لا شحنات تطابق التصفية')).toBeVisible();
  await page.getByRole('button', { name: 'مسح الفلاتر', exact: true }).first().click();
  await expect.poll(() => api.callsTo('get', '/v1/admin/shipments').at(-1)!.query.toString()).toBe('');
});

test('delivery-only staff assign a courier from the shipments row, with no links to the orders area (QA U-6)', async ({ page, api }) => {
  let current = shipment({ status: 'created', courierName: null, courierPhone: null });
  api.on('get', '/v1/admin/me', 200, adminMe({ isOwner: false, permissions: ['delivery'] }));
  api.on('get', '/v1/admin/shipments', 200, () => ({ items: [current], nextCursor: null }));
  api.on('post', '/v1/admin/shipments/{id}/assign', 200, (c) => (current = shipment({ status: 'assigned', courierName: c.body.courierName, courierPhone: c.body.courierPhone })));
  await page.goto('/admin/delivery');
  const table = page.getByRole('table', { name: 'الشحنات' });
  await expect(table).toContainText('#000A0480');
  await expect(table.getByRole('link', { name: 'JZ-261221-0016' })).toHaveCount(0);
  await expect(table).toContainText('JZ-261221-0016'); // the number, as text
  await expect(page.getByRole('navigation', { name: 'صفحات التوصيل' }).getByRole('link', { name: 'التوصيل الفاشل' })).toHaveCount(0);

  await page.getByRole('button', { name: 'تعيين مندوب للشحنة 000A0480' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('اسم المندوب').fill(' مندوب جزلة ');
  await dialog.getByLabel('جوال المندوب').fill('512345678');
  await dialog.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, 'عُيّن المندوب');
  expect(api.callsTo('post', `/v1/admin/shipments/${SHIPMENT_ID}/assign`)[0]!.body).toEqual({ courierName: 'مندوب جزلة', courierPhone: '+966512345678' });
  await expect(table.getByRole('row').filter({ hasText: '#000A0480' })).toContainText('مندوب جزلة');
  await expect(page.getByRole('button', { name: 'تعيين مندوب للشحنة 000A0480' })).toHaveText('تغيير المندوب');
});

test('delivery-only staff reschedule a failed delivery from the shipments row: the offered days, the contract body, no order read (QA U-6)', async ({ page, api }) => {
  let current = shipment({ status: 'failed' });
  api.on('get', '/v1/admin/me', 200, adminMe({ isOwner: false, permissions: ['delivery'] }));
  api.on('get', '/v1/admin/shipments', 200, () => ({ items: [current], nextCursor: null }));
  const day = (n: number, reason: S['CheckoutDayResponseDto']['reason'] = null) => ({ date: riyadh(n), isAvailable: !reason, reason, window: reason ? null : { start: '16:00', end: '22:00' }, label: null, hijriDay: null, slots: null });
  api.on('get', '/v1/admin/orders/{id}/reschedule-days', 200, { items: [day(1, 'FULL'), day(2), day(3)] });
  api.on('post', '/v1/admin/orders/{id}/reschedule', 200, (c) => (current = shipment({ status: 'created', attempts: 2, deliveryDate: c.body.date, courierName: null, courierPhone: null })));
  await page.goto('/admin/delivery');
  await page.getByRole('button', { name: 'إعادة جدولة الشحنة 000A0480' }).click();
  const dialog = page.getByRole('dialog', { name: 'إعادة جدولة الطلب JZ-261221-0016' });
  await dialog.getByLabel('اليوم الجديد').click();
  const list = page.getByRole('listbox');
  await expect(list.getByRole('option').filter({ hasText: 'مكتمل' })).toHaveAttribute('aria-disabled', 'true');
  await list.locator('[role=option]:not([aria-disabled])').last().click();
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await toast(page, 'تم حفظ الموعد الجديد');
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/reschedule`)[0]!.body).toEqual({ date: riyadh(3) });
  expect(api.callsTo('get', `/v1/admin/orders/${ORDER_ID}/reschedule-days`)).toHaveLength(1);
  expect(api.callsTo('get', `/v1/admin/orders/${ORDER_ID}`)).toHaveLength(0); // the `orders` area's read, never made
  await expect(page.getByRole('table', { name: 'الشحنات' }).getByRole('row').filter({ hasText: '#000A0480' })).toContainText('بانتظار مندوب');
});

test('an Eid al-Adha shipment reschedules to a slot: the day comes with slots, save waits for one, the body names it', async ({ page, api }) => {
  const OPEN = 'c3d4e5f6-0000-4000-8000-000000000003';
  let current = shipment({ status: 'failed' });
  api.on('get', '/v1/admin/me', 200, adminMe({ isOwner: false, permissions: ['delivery'] }));
  api.on('get', '/v1/admin/shipments', 200, () => ({ items: [current], nextCursor: null }));
  api.on('get', '/v1/admin/orders/{id}/reschedule-days', 200, {
    items: [{ date: riyadh(3), isAvailable: true, reason: null, window: null, label: { ar: 'ثاني أيام العيد', en: 'Second day of Eid' }, hijriDay: 11, slots: [
      { id: 'b2c3d4e5-0000-4000-8000-000000000002', start: '07:00', end: '11:00', capacity: 40, remaining: 0, isAvailable: false },
      { id: OPEN, start: '13:00', end: '17:00', capacity: 40, remaining: 12, isAvailable: true },
    ] }],
  });
  api.on('post', '/v1/admin/orders/{id}/reschedule', 200, (c) => (current = shipment({ status: 'created', attempts: 2, deliveryDate: c.body.date, courierName: null, courierPhone: null })));
  await page.goto('/admin/delivery');
  await page.getByRole('button', { name: 'إعادة جدولة الشحنة 000A0480' }).click();
  const dialog = page.getByRole('dialog', { name: 'إعادة جدولة الطلب JZ-261221-0016' });
  await expect(dialog.getByRole('button', { name: 'حفظ الموعد' })).toBeDisabled();
  await dialog.getByLabel('الفترة').click();
  const list = page.getByRole('listbox');
  await expect(list.getByRole('option').filter({ hasText: 'متبقي 0' })).toHaveAttribute('aria-disabled', 'true');
  await list.locator(`[role=option][data-value="${OPEN}"]`).click();
  await dialog.getByRole('button', { name: 'حفظ الموعد' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.callsTo('post', `/v1/admin/orders/${ORDER_ID}/reschedule`)[0]!.body).toEqual({ date: riyadh(3), slotId: OPEN });
});

test('cash on delivery: CreateCodSettlementDto from the picked cash, then the batch settled', async ({ page, api }) => {
  const held = { shipmentId: SHIPMENT_ID, orderId: ORDER_ID, provider: 'manual', amountHalalas: 23400, settlementId: null };
  let items: S['CodOutstandingItemResponseDto'][] = [held];
  api.on('get', '/v1/admin/cod/outstanding', 200, () => ({ totalHalalas: items.reduce((n, i) => n + i.amountHalalas, 0), items }));
  const batch = (status: 'pending' | 'settled'): S['CodSettlementResponseDto'] => ({
    id: BATCH_ID, provider: 'manual', reference: 'RCPT-1201', period: '2026-12', totalHalalas: 23400, status, settledAt: status === 'settled' ? '2026-12-21T10:00:00.000Z' : null, createdAt: '2026-12-21T09:30:00.000Z', shipmentIds: [SHIPMENT_ID],
  });
  api.on('post', '/v1/admin/cod/settlements', 201, () => ((items = [{ ...held, settlementId: BATCH_ID }]), batch('pending')));
  api.on('post', '/v1/admin/cod/settlements/{id}/settle', 200, () => ((items = []), batch('settled')));
  await page.goto('/admin/delivery/cod');
  await expect(page.getByRole('region', { name: 'نقد لم يُسوَّ' })).toContainText('234.00');
  await page.getByRole('checkbox', { name: 'اختيار الشحنة 000A0480' }).check();
  await page.getByRole('button', { name: 'إنشاء تسوية' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('مرجع التسوية').fill(' RCPT-1201 ');
  await dialog.getByLabel('الفترة').fill('2026-12');
  await dialog.getByRole('button', { name: 'إنشاء تسوية' }).click();
  await toast(page, 'أُنشئت التسوية بمبلغ');
  expect(api.callsTo('post', '/v1/admin/cod/settlements')[0]!.body).toEqual({ provider: 'manual', reference: 'RCPT-1201', period: '2026-12', shipmentIds: [SHIPMENT_ID] });

  await page.getByRole('region', { name: 'تسويات بانتظار الاستلام' }).getByRole('button', { name: 'تأكيد الاستلام' }).click();
  await toast(page, 'سُجّل استلام النقد.');
  expect(api.callsTo('post', `/v1/admin/cod/settlements/${BATCH_ID}/settle`)).toHaveLength(1);
  await expect(page.getByText('لا نقد بانتظار التسوية')).toBeVisible();
});

test('delivery staff without finance: no cash tab, and the cash page is refused', async ({ page, api }) => {
  api.on('get', '/v1/admin/me', 200, adminMe({ isOwner: false, permissions: ['delivery'] }));
  api.on('get', '/v1/admin/shipments', 200, { items: [shipment()], nextCursor: null });
  api.on('get', '/v1/admin/cod/outstanding', 403, error('PERMISSION_DENIED'));
  await page.goto('/admin/delivery');
  const tabs = page.getByRole('navigation', { name: 'صفحات التوصيل' });
  await expect(tabs.getByRole('link', { name: 'الشحنات' })).toBeVisible();
  await expect(tabs.getByRole('link', { name: 'تسويات الدفع عند الاستلام' })).toHaveCount(0);
  await page.goto('/admin/delivery/cod');
  await expect(page.getByText('ليست لديك صلاحية')).toBeVisible();
  expect(api.callsTo('get', '/v1/admin/cod/outstanding')).toHaveLength(0); // refused before any read, so no 403 (QA7 V-5)
});
