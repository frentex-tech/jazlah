import type { Schemas } from '../src/api/client';
import { clientSettings, vendorProfile } from './fixtures';
import { error, expect, signInAs, test } from './stub';

// adha §4.1 (QA F-2) on the real build: the vendor's product routes pass `orderType` (`ready_meat` or `adha`) to
// POST /v1/vendor/products and PUT …/{id} as ProductContentDto, pass `cooked` on for the API's
// COOKING_PLATFORM_ONLY, and the API's FEATURE_DISABLED `adha` reaches the page with its details.

const ID = 'b1000000-0000-4000-8000-0000000000aa';
const content = {
  name: { ar: 'أضحية نعيمي', en: 'Naemi sacrifice' },
  categoryId: 'c1000000-0000-4000-8000-000000000001',
  imageMediaIds: [],
  sizes: [{ approxWeightGrams: 20000, priceHalalas: 150000 }],
  cuttings: [{ cuttingStyleId: 'c2000000-0000-4000-8000-000000000001', extraPriceHalalas: 0 }],
  packagings: [],
  exclusionItemIds: [],
  orderType: 'adha',
} satisfies Schemas['ProductContentDto'];

test.beforeEach(async ({ context, api }) => {
  await signInAs(context, ['vendor']);
  api.on('get', '/v1/public/settings/client', 200, clientSettings(undefined, { adha: true }));
  api.on('get', '/v1/vendor/profile', 200, vendorProfile());
});

const send = (page: import('@playwright/test').Page, method: string, url: string, body: unknown) =>
  page.evaluate(async ([m, u, b]) => {
    const r = await fetch(u as string, { method: m as string, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    return { status: r.status, json: await r.json() };
  }, [method, url, body] as const);

test('orderType adha goes to the API on create and edit; FEATURE_DISABLED comes back with its feature', async ({ page, api }) => {
  api.on('post', '/v1/vendor/products', 404, error('FEATURE_DISABLED', { feature: 'adha' }));
  api.on('put', '/v1/vendor/products/{id}', 404, error('FEATURE_DISABLED', { feature: 'adha' }));
  await page.goto('/logo-jazla.svg'); // the origin only: no page calls

  const created = await send(page, 'POST', '/api/vendor/products', { ...content, fulfilment: 'delivery' });
  expect(created).toMatchObject({ status: 404, json: { code: 'FEATURE_DISABLED', details: { feature: 'adha' } } });
  expect(api.callsTo('post', '/v1/vendor/products').map((c) => (c.body as { orderType?: string }).orderType)).toEqual(['adha']);

  const edited = await send(page, 'PUT', `/api/vendor/products/${ID}`, content);
  expect(edited).toMatchObject({ status: 404, json: { code: 'FEATURE_DISABLED' } });
  expect(api.callsTo('put', `/v1/vendor/products/${ID}`).map((c) => (c.body as { orderType?: string }).orderType)).toEqual(['adha']);
});

test('cooked goes on to the API, and its COOKING_PLATFORM_ONLY comes back (JAZLA’s only)', async ({ page, api }) => {
  api.on('put', '/v1/vendor/products/{id}', 422, error('COOKING_PLATFORM_ONLY'));
  await page.goto('/logo-jazla.svg'); // the origin only: no page calls
  const r = await send(page, 'PUT', `/api/vendor/products/${ID}`, { ...content, orderType: 'cooked' });
  expect(r).toMatchObject({ status: 422, json: { code: 'COOKING_PLATFORM_ONLY' } });
  expect(api.callsTo('put', `/v1/vendor/products/${ID}`).map((c) => (c.body as { orderType?: string }).orderType)).toEqual(['cooked']);
});
