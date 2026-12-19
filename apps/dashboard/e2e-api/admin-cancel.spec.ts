import { expect, test } from '@playwright/test';
import { ADMIN, API_URL, CUSTOMER, apiGet, customerToken, signInTo, toast } from './helpers';

// CAN-API-1 on the real API: a customer's cash-on-delivery pickup order, cancelled from the admin order page. Nothing
// was paid, so nothing is refunded; what this proves is the route, its body and the `cancellation` flag end to end.

type Product = {
  id: string;
  fulfilment: 'delivery' | 'pickup' | 'both';
  isAvailable: boolean;
  sizes: { id: string; isAvailable: boolean }[];
  cuttings: { cuttingStyleId: string }[];
  packagings: { packaging: string }[];
};

async function staffToken(who: { phone: string; code: string }) {
  const post = (path: string, body: unknown) =>
    fetch(`${API_URL}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const id = { phone: who.phone, audience: 'admin' };
  await expect(async () => expect((await post('/v1/public/auth/otp/request', id)).status).toBe(200)).toPass({ intervals: [1_500], timeout: 15_000 });
  const r = await post('/v1/public/auth/otp/verify', { ...id, code: who.code, devicePlatform: 'web' });
  expect(r.status, await r.clone().text()).toBe(200);
  return ((await r.json()) as { accessToken: string }).accessToken;
}

const call = async (token: string, method: string, path: string, body?: unknown, extra: Record<string, string> = {}) => {
  const r = await fetch(`${API_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...extra },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: r.status, body: (await r.json().catch(() => null)) as unknown };
};

/**
 * A placed COD pickup order: the first seeded product that can be picked up, with its first cut and packaging
 * (a product may require them), on the first day offered. The customer needs a name to order.
 */
async function placeCodPickup(token: string) {
  expect((await call(token, 'PATCH', '/v1/customer/profile', { fullName: 'عميل اختبار الإلغاء' })).status).toBe(200);
  const list = await apiGet<{ items: { id: string }[] }>('/v1/public/products?limit=50');
  for (const { id } of list.items) {
    const p = await apiGet<Product>(`/v1/public/products/${id}`);
    const size = p.sizes.find((s) => s.isAvailable);
    if (p.fulfilment === 'delivery' || !p.isAvailable || !size) continue;
    const line = {
      productId: p.id,
      sizeId: size.id,
      quantity: 1,
      replaceCart: true,
      ...(p.cuttings[0] && { cuttingStyleId: p.cuttings[0].cuttingStyleId }),
      ...(p.packagings[0] && { packaging: p.packagings[0].packaging }),
    };
    if ((await call(token, 'POST', '/v1/customer/cart/items', line)).status !== 200) continue;
    const days = await call(token, 'GET', '/v1/customer/checkout/days?method=pickup');
    const day = (days.body as { items?: { date: string; isAvailable: boolean }[] }).items?.find((d) => d.isAvailable);
    if (!day || (await call(token, 'PATCH', '/v1/customer/cart/fulfilment', { method: 'pickup', date: day.date })).status !== 200) continue;
    const placed = await call(token, 'POST', '/v1/customer/orders', { paymentMethod: 'cod' }, { 'Idempotency-Key': crypto.randomUUID() });
    if (placed.status === 201) return (placed.body as { order: { id: string; number: string } }).order;
  }
  throw new Error('no seeded product could be ordered for pickup with cash on delivery');
}

test('an admin cancels a customer’s order on the real API, with the cancellation flag on', async ({ page }) => {
  const admin = await staffToken(ADMIN);
  const flags = (await call(admin, 'GET', '/v1/admin/settings/features')).body as { cancellation: boolean };
  expect((await call(admin, 'PATCH', '/v1/admin/settings/features', { cancellation: true })).status).toBe(200);
  try {
    const order = await placeCodPickup(await customerToken(CUSTOMER));
    await signInTo(page, 'admin', ADMIN);
    await page.goto(`/admin/orders/${order.id}`);
    await page.getByRole('button', { name: 'إلغاء واسترجاع' }).first().click();
    const dialog = page.getByRole('dialog', { name: `إلغاء الطلب ${order.number}؟` });
    await expect(dialog.getByText('لا يوجد مبلغ مدفوع لاسترداده.')).toBeVisible();
    await dialog.getByLabel('سبب الإلغاء').fill('اختبار الإلغاء من لوحة التحكم');
    await dialog.getByRole('button', { name: 'تأكيد الإلغاء' }).click();
    await toast(page, `أُلغي الطلب ${order.number}`);
    await expect(page.getByText('اختبار الإلغاء من لوحة التحكم')).toBeVisible();
    const after = (await call(admin, 'GET', `/v1/admin/orders/${order.id}`)).body as { status: string; cancelReason: string };
    expect(after).toMatchObject({ status: 'cancelled', cancelReason: 'اختبار الإلغاء من لوحة التحكم' });
  } finally {
    await call(admin, 'PATCH', '/v1/admin/settings/features', { cancellation: flags.cancellation });
  }
});
