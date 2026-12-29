import { STATUSES } from '../src/features/orders/types';
import { clientSettings, order, ORDER_ID, riyadh, summary, vendor, vendorProfile } from './fixtures';
import { expect, signInAs, test, TOKEN } from './stub';
import { pick } from '../e2e/pickers';

// VOP-DSH-1 (#109) on the real build: the admin board reads GET /v1/admin/orders/board (one Riyadh day, a column per
// status); the vendor board reads its day from GET /v1/vendor/orders; the quick moves are the named order actions.

const board = (date: string, ...orders: ReturnType<typeof summary>[]) => ({ date, columns: STATUSES.map((status) => ({ status, orders: orders.filter((o) => o.status === status) })) });

test.beforeEach(async ({ api }) => {
  api.on('get', '/v1/public/settings/client', 200, clientSettings());
  api.on('get', '/v1/admin/review-queue', 200, { items: [], nextCursor: null, count: 0 });
  api.on('get', '/v1/admin/vendors', 200, { items: [vendor()], nextCursor: null });
  api.on('get', '/v1/vendor/profile', 200, vendorProfile());
});

test('the admin board sends date and vendorId, lays out the lanes, and accepts with the named action', async ({ page, context, api }) => {
  await signInAs(context, ['admin']);
  api.on('get', '/v1/admin/orders', 200, { items: [], nextCursor: null }); // the live layer's poll
  api.on('get', '/v1/admin/orders/board', 200, (c) => board(c.query.get('date')!, summary(), summary({ id: '0a0a0a0a-2222-4222-8222-000000000002', number: 'JZ-261123-0002', status: 'out_for_delivery' }), summary({ id: '0a0a0a0a-2222-4222-8222-000000000003', number: 'JZ-261123-0003', status: 'delivered' })));
  api.on('post', '/v1/admin/orders/{id}/accept', 200, order({ status: 'confirmed' }));
  await page.goto('/admin/orders/board');
  await expect(page.getByRole('region', { name: 'جديدة' }).getByRole('article', { name: 'فتح الطلب JZ-261123-0001' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'مع المندوب' }).getByRole('article', { name: 'فتح الطلب JZ-261123-0002' })).toBeVisible();
  await expect(page.getByRole('article', { name: 'فتح الطلب JZ-261123-0003' })).toHaveCount(0); // delivered: off the board
  expect(api.callsTo('get', '/v1/admin/orders/board').at(-1)?.query.toString()).toBe(`date=${riyadh(0)}`);

  await pick(page.getByLabel('المتجر', { exact: true }), { label: 'مجازر الفلاح' });
  await expect.poll(() => api.callsTo('get', '/v1/admin/orders/board').at(-1)?.query.toString()).toBe(new URLSearchParams({ date: riyadh(0), vendorId: vendor().id }).toString());

  await page.getByRole('button', { name: 'قبول الطلب' }).click();
  await expect.poll(() => api.callsTo('post', '/v1/admin/orders/0a0a0a0a-2222-4222-8222-000000000001/accept').length).toBe(1);
});

test('the vendor board reads its day from the orders list', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/vendor/orders', 200, { items: [summary({ status: 'preparing' })], nextCursor: null });
  await page.goto('/vendor/orders/board');
  await expect(page.getByRole('region', { name: 'قيد التجهيز' }).getByRole('article', { name: 'فتح الطلب JZ-261123-0001' })).toBeVisible();
  expect(api.callsTo('get', '/v1/vendor/orders')[0]?.query.toString()).toBe(new URLSearchParams({ fulfilmentDate: riyadh(0), limit: '50' }).toString());
});

test('live (QA P5U-1): order.updated and order.created on the API socket reach the vendor board without a reload', async ({ page, context, api }) => {
  await signInAs(context, ['vendor']);
  let items: ReturnType<typeof summary>[] = [];
  api.realtime();
  api.on('get', '/v1/vendor/orders', 200, () => ({ items, nextCursor: null }));
  await page.goto('/vendor/orders/board');
  // The dashboard's server joined the API socket with the session's own (JWT-long) access token.
  await expect.poll(() => api.handshakes).toEqual([TOKEN.vendor]);

  items = [summary({ status: 'preparing' })];
  api.emit('order.updated', { orderId: ORDER_ID, status: 'preparing' });
  await expect(page.getByRole('region', { name: 'قيد التجهيز' }).getByRole('article', { name: 'فتح الطلب JZ-261123-0001' })).toBeVisible();

  const created = summary({ id: '0a0a0a0a-2222-4222-8222-000000000002', number: 'JZ-261123-0002' });
  api.on('get', '/v1/vendor/orders/{id}', 200, order({ id: created.id, number: created.number }));
  items = [...items, created];
  api.emit('order.created', { orderId: created.id });
  // The relay re-reads the new order through the session's own route before it pushes it.
  await expect.poll(() => api.callsTo('get', `/v1/vendor/orders/${created.id}`).length).toBe(1);
  await expect(page.getByRole('region', { name: 'جديدة' }).getByRole('article', { name: 'فتح الطلب JZ-261123-0002' })).toBeVisible();
});
