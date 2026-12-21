import { readFile } from 'node:fs/promises';
import type { Schemas } from '../src/api/client';
import { clientSettings, order, ORDER_ID, summary, vendor } from './fixtures';
import { error, expect, signInAs, test } from './stub';

// ADM-DSH-2 (#114) on the real build: GET /v1/admin/orders/export, the courier through GET /v1/admin/shipments?orderId=
// then POST /v1/admin/shipments/{id}/assign, and GET/POST /v1/admin/customers*.

const CUSTOMER_ID = '0b0b0b0b-3333-4333-8333-000000000001';
const SHIPMENT_ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';
const customer = (over: Partial<Schemas['AdminCustomerResponseDto']> = {}): Schemas['AdminCustomerResponseDto'] => ({
  id: CUSTOMER_ID, name: 'سعد العتيبي', phone: '+966551234567', status: 'active', ordersCount: 4, totalSpentHalalas: 120000,
  lastOrderAt: '2026-12-18T09:00:00.000Z', createdAt: '2026-11-01T09:00:00.000Z', email: null, walletBalanceHalalas: 5000,
  marketingConsent: true, blockedReason: null, blockedAt: null, ...over,
});
const shipment = (over: Partial<Schemas['ShipmentResponseDto']> = {}): Schemas['ShipmentResponseDto'] => ({
  id: SHIPMENT_ID, orderId: ORDER_ID, orderNumber: 'JZ-261123-0001', deliveryDate: '2026-11-23', window: null, vendorId: vendor().id, provider: 'manual', externalId: null, status: 'created', active: true,
  courierName: null, courierPhone: null, trackingUrl: null, codAmountHalalas: 19300, attempts: 1, createdAt: '2026-11-23T07:00:00.000Z', history: [], ...over,
});
const toast = (page: import('@playwright/test').Page, text: string) => expect(page.getByRole('status').getByText(text).last()).toBeVisible();

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/vendors', 200, { items: [vendor()], nextCursor: null });
});

test('the export sends from/to and saves the content with one BOM', async ({ page, api }) => {
  api.on('get', '/v1/admin/orders', 200, { items: [summary()], nextCursor: null });
  api.on('get', '/v1/admin/orders/export', 200, { fileName: 'jazlah-orders.csv', content: 'number,status\nJZ-261123-0001,new\n' });
  await page.goto('/admin/orders');
  await page.getByRole('button', { name: 'تصدير' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('dialog', { name: 'تصدير الطلبات' }).getByRole('button', { name: 'تصدير' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('jazlah-orders.csv');
  expect(await readFile((await file.path())!, 'utf8')).toBe('\uFEFFnumber,status\nJZ-261123-0001,new\n');
  const q = api.callsTo('get', '/v1/admin/orders/export').at(-1)!.query;
  expect([...q.keys()].sort()).toEqual(['from', 'lang', 'to']);
  expect(q.get('lang')).toBe('ar'); // the UI language (QA U-16)
  expect(q.get('from')! <= q.get('to')!).toBe(true);
});

test('the courier is assigned on the order’s active shipment and read back from order.courier', async ({ page, api }) => {
  let courier: Schemas['OrderResponseDto']['courier'] = null;
  api.on('get', '/v1/admin/orders', 200, { items: [], nextCursor: null }); // the live layer's poll
  api.on('get', '/v1/admin/orders/{id}', 200, () => order({ status: 'out_for_delivery', allowedTransitions: [], courier }));
  api.on('get', '/v1/admin/shipments', 200, { items: [shipment({ id: '7f3a2c1e-0b9d-4e5f-8a6b-000000000000', active: false, status: 'failed' }), shipment()], nextCursor: null });
  api.on('post', '/v1/admin/shipments/{id}/assign', 200, ({ body }) => {
    const b = body as Schemas['AssignShipmentDto'];
    courier = { name: b.courierName, phone: b.courierPhone };
    return shipment({ status: 'assigned', courierName: b.courierName, courierPhone: b.courierPhone });
  });
  await page.goto(`/admin/orders/${ORDER_ID}`);
  const card = page.getByRole('region', { name: 'المندوب' });
  await card.getByRole('button', { name: 'تعيين مندوب' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('اسم المندوب').fill('خالد العنزي');
  await dialog.getByLabel('جوال المندوب').fill('598765432');
  await dialog.getByRole('button', { name: 'حفظ' }).click();
  await toast(page, 'عُيّن المندوب');
  await expect(card).toContainText('خالد العنزي');
  expect(api.callsTo('get', '/v1/admin/shipments').at(-1)?.query.get('orderId')).toBe(ORDER_ID);
  expect(api.callsTo('post', `/v1/admin/shipments/${SHIPMENT_ID}/assign`).at(-1)?.body).toEqual({ courierName: 'خالد العنزي', courierPhone: '+966598765432' });
});

test('customers: the list query, the detail with last orders, and block with a reason', async ({ page, api }) => {
  api.on('get', '/v1/admin/customers', 200, { items: [customer()], nextCursor: null });
  api.on('get', '/v1/admin/customers/{id}', 200, customer());
  api.on('get', '/v1/admin/orders', 200, { items: [summary()], nextCursor: null });
  api.on('post', '/v1/admin/customers/{id}/block', 200, ({ body }) => customer({ status: 'blocked', blockedReason: (body as { reason: string }).reason, blockedAt: '2026-12-18T10:00:00.000Z' }));
  await page.goto('/admin/customers');
  await page.getByRole('searchbox', { name: 'بحث', exact: true }).fill('0551234567');
  await expect.poll(() => api.callsTo('get', '/v1/admin/customers').at(-1)?.query.toString()).toBe('q=0551234567');
  await page.getByRole('link', { name: 'سعد العتيبي' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'سعد العتيبي' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'آخر الطلبات' }).getByRole('link', { name: 'JZ-261123-0001' })).toBeVisible();
  expect(api.callsTo('get', '/v1/admin/orders').at(-1)?.query.toString()).toBe(new URLSearchParams({ q: '+966551234567', limit: '5' }).toString());

  await page.getByRole('button', { name: 'تعليق الحساب' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('سبب التعليق').fill('  طلبات وهمية  ');
  await dialog.getByRole('button', { name: 'تعليق الحساب' }).click();
  await toast(page, 'عُلّق الحساب');
  expect(api.callsTo('post', `/v1/admin/customers/${CUSTOMER_ID}/block`).at(-1)?.body).toEqual({ reason: 'طلبات وهمية' });
});

test('a missing customer shows not found', async ({ page, api }) => {
  api.on('get', '/v1/admin/customers/{id}', 404, error('NOT_FOUND'));
  await page.goto(`/admin/customers/${CUSTOMER_ID}`);
  await expect(page.getByRole('main').getByText(/غير موجود|لم نجد/).first()).toBeVisible();
});
