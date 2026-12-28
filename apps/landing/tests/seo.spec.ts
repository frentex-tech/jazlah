import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import http from 'node:http';

const PRODUCT_ID = '11111111-1111-4111-8111-111111111111';
const PRODUCT_SLUG = 'whole-harri-lamb-111111';
const STORE_SLUG = 'valley-script-butchery-222222';
const MISSING_ID = '99999999-9999-4999-8999-999999999999';

const MOCK_PRODUCT = {
  id: PRODUCT_ID,
  name: { ar: 'حري بلدي كامل', en: 'Whole Harri Lamb' },
  description: {
    ar: 'ذبيحة حري بلدي طازجة يومياً من مزارع مكة والطائف.',
    en: 'Fresh local Harri lamb sourced daily from Makkah and Taif farms.',
  },
  isAvailable: true,
  fulfilment: 'DELIVERY_AND_PICKUP',
  minPriceHalalas: 125000,
  category: { id: 'cat-1', name: { ar: 'ذبايح حري', en: 'Harri Lambs' } },
  vendor: { id: 'ven-1', name: { ar: 'ملحمة الأصالة', en: 'Al-Asalah Butchery' } },
  images: [],
  sizes: [
    {
      id: 'size-1',
      tag: { ar: 'كامل', en: 'Whole' },
      approxWeightGrams: 14000,
      priceHalalas: 125000,
      isAvailable: true,
    },
  ],
  cuttings: [
    {
      cuttingStyleId: 'cut-1',
      name: { ar: 'تقطيع ثلاجة', en: 'Fridge Cut' },
      extraPriceHalalas: 0,
    },
  ],
  packagings: [],
  exclusions: [],
  incompatiblePairs: [],
};

const STORE_ID = '22222222-2222-4222-8222-222222222222';
// A store with nothing but its name: the page must still stand.
const MOCK_STORE = {
  id: STORE_ID,
  name: { ar: 'ملحمة </script> الوادي', en: 'Valley </script> Butchery' },
  description: { ar: null, en: null },
  logoUrl: null,
  coverUrl: null,
  city: null,
  ratingAvg: null,
  ratingCount: null,
};

let apiServer: http.Server | null = null;

test.beforeAll(async () => {
  apiServer = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1:3999');
    res.setHeader('content-type', 'application/json');
    if (url.pathname === `/v1/public/products/${PRODUCT_ID}`) {
      res.writeHead(200);
      res.end(JSON.stringify(MOCK_PRODUCT));
      return;
    }
    if (url.pathname === `/v1/public/products/${MISSING_ID}`) {
      res.writeHead(404);
      res.end(JSON.stringify({ statusCode: 404, message: 'Not Found' }));
      return;
    }
    if (url.pathname === '/v1/public/products') {
      res.writeHead(200);
      res.end(
        JSON.stringify({
          items: [
            {
              id: PRODUCT_ID,
              name: MOCK_PRODUCT.name,
              isAvailable: true,
              minPriceHalalas: 125000,
              coverUrl: null,
              vendor: MOCK_PRODUCT.vendor,
              category: MOCK_PRODUCT.category,
            },
          ],
          nextCursor: null,
        }),
      );
      return;
    }
    if (url.pathname === '/v1/public/categories') {
      res.writeHead(200);
      res.end(JSON.stringify({ items: [MOCK_PRODUCT.category] }));
      return;
    }
    if (url.pathname === `/v1/public/vendors/${STORE_ID}`) {
      res.writeHead(200);
      res.end(JSON.stringify(MOCK_STORE));
      return;
    }
    if (url.pathname === '/v1/public/vendors') {
      res.writeHead(200);
      res.end(JSON.stringify({ items: [MOCK_STORE], nextCursor: null }));
      return;
    }
    res.writeHead(404);
    res.end(JSON.stringify({ statusCode: 404 }));
  });

  await new Promise<void>((resolve) => {
    apiServer!.listen(3999, '127.0.0.1', () => resolve());
  });
});

test.afterAll(async () => {
  if (!apiServer) return;
  await new Promise<void>((resolve) => apiServer!.close(() => resolve()));
});

test.describe('Phase 8 SEO', () => {
  test('product page SSR HTML contains name, price, canonical, hreflang, and JSON-LD without JS', async ({
    request,
  }) => {
    for (const lang of ['ar', 'en'] as const) {
      const old = await request.get(`/${lang}/products/${PRODUCT_ID}/`, { maxRedirects: 0 });
      expect(old.status()).toBe(308);
      expect(old.headers()['location']).toBe(`/${lang}/products/${PRODUCT_SLUG}/`);
      const res = await request.get(`/${lang}/products/${PRODUCT_SLUG}/`);
      expect(res.status()).toBe(200);
      const html = await res.text();
      expect(html).toContain(MOCK_PRODUCT.name[lang]);
      expect(html).toContain('1250.00');
      expect(html).toContain('"@type":"Product"');
      expect(html).toContain('"priceCurrency":"SAR"');
      expect(html).toContain(`https://jazla-sa.com/${lang}/products/${PRODUCT_SLUG}/`);
      expect(html).toContain('hrefLang="ar"');
      expect(html).toContain('hrefLang="en"');
      expect(html).toContain('hrefLang="x-default"');
    }
  });

  // A reference here instead of the text makes React lose its place in <head> now and then (error #418).
  test('the head script reaches the browser as plain text', async ({ request }) => {
    const html = await (await request.get('/ar/')).text();
    expect(html).toContain('\\"__html\\":\\"document.documentElement.classList');
  });

  test('unknown product returns HTTP 404', async ({ request }) => {
    const res = await request.get(`/ar/products/${MISSING_ID}/`);
    expect(res.status()).toBe(404);
  });

  test('store page holds its content in the server HTML, and an unknown store is a 404', async ({ request }) => {
    for (const lang of ['ar', 'en'] as const) {
      const res = await request.get(`/${lang}/stores/${STORE_SLUG}/`);
      expect(res.status()).toBe(200);
      const html = await res.text();
      expect(html).toContain(MOCK_PRODUCT.name[lang]);
      expect(html).toContain(`https://jazla-sa.com/${lang}/stores/${STORE_SLUG}/`);
      const ld = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1] ?? '';
      const store = JSON.parse(ld)['@graph'][0];
      expect(store.name).toBe(MOCK_STORE.name[lang]);
      expect(store.aggregateRating).toBeUndefined();
    }
    expect((await request.get(`/ar/stores/${MISSING_ID}/`)).status()).toBe(404);
    expect((await request.get('/ar/stores/nobody-here-999999/')).status()).toBe(404);
  });

  test('private pages emit noindex,nofollow', async ({ request }) => {
    for (const path of [
      '/ar/cart/',
      '/ar/checkout/',
      '/ar/orders/',
      '/ar/notifications/',
      '/ar/account/',
      '/ar/login/',
    ]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const html = await res.text();
      expect(html, path).toMatch(/<meta name="robots" content="noindex,\s*nofollow"/);
    }
  });

  test('the Apple Pay domain file is served byte for byte, without a redirect', async ({ request }) => {
    const res = await request.get('/.well-known/apple-developer-merchantid-domain-association', { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    expect(createHash('sha256').update(await res.body()).digest('hex')).toBe(
      '576b62156cdb73e789ec0a2cba1c9b03aae0623ab39d3c0d505b193848f15f21',
    );
  });

  test('redirects return 301/308 for root and legacy product query URLs', async ({ request }) => {
    const root = await request.get('/', { maxRedirects: 0 });
    expect([301, 308]).toContain(root.status());
    expect(root.headers()['location']).toMatch(/\/ar\/$/);

    const legacyItem = await request.get(`/ar/products/item/?id=${PRODUCT_ID}`, {
      maxRedirects: 0,
    });
    expect([301, 308]).toContain(legacyItem.status());
    expect(legacyItem.headers()['location']).toContain(`/ar/products/${PRODUCT_ID}/`);

    const legacyEmpty = await request.get('/en/products/item/', { maxRedirects: 0 });
    expect([301, 308]).toContain(legacyEmpty.status());
    expect(legacyEmpty.headers()['location']).toContain('/en/products/');
  });

  test('sitemap.xml lists products in AR+EN and excludes private routes; robots.txt disallows private routes', async ({
    request,
  }) => {
    const sm = await request.get('/sitemap.xml');
    expect(sm.status()).toBe(200);
    const xml = await sm.text();
    expect(xml).toContain(`https://jazla-sa.com/ar/products/${PRODUCT_SLUG}/`);
    expect(xml).toContain(`https://jazla-sa.com/en/products/${PRODUCT_SLUG}/`);
    expect(xml).toContain(`https://jazla-sa.com/ar/stores/${STORE_SLUG}/`);
    expect(xml).toContain('https://jazla-sa.com/ar/stores/<');
    expect(xml).not.toContain('/cart/');
    expect(xml).not.toContain('/orders/');

    const rb = await request.get('/robots.txt');
    expect(rb.status()).toBe(200);
    const txt = await rb.text();
    expect(txt).toContain('Disallow: /bff/');
    expect(txt).toContain('Disallow: /ar/cart/');
    expect(txt).toContain('Sitemap: https://jazla-sa.com/sitemap.xml');
  });

  test('SSR product page passes axe with zero violations', async ({ page }) => {
    for (const lang of ['ar', 'en'] as const) {
      await page.goto(`/${lang}/products/${PRODUCT_ID}/`);
      await expect(page.locator('h1')).toContainText(MOCK_PRODUCT.name[lang]);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations, `${lang} axe violations`).toEqual([]);
    }
  });
});
