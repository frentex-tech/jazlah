import test from 'node:test';
import assert from 'node:assert/strict';
import {
  breadcrumbJsonLd,
  extractFaqItemsFromMarkdown,
  faqJsonLd,
  formatTitle,
  jsonLd,
  pageMetadata,
  productJsonLd,
  productMetadata,
  storeJsonLd,
  storeMetadata,
  truncateDescription,
} from '../src/seo';
import { buildRobots, buildSitemapEntries, isIndexingEnabled } from '../src/seo-builders';
import { canBeSlug, categoryPath, findBySlug, findCategory, productPath, slugOf, storePath } from '../src/links';
import { fetchAllPublicProducts, fetchAllPublicVendors } from '../src/catalog-server';
import { DEFAULT_CITIES, withCities } from '../src/cities';
import { jsonLdText } from '../src/components/JsonLd';
import type { Card, Product, Vendor } from '../src/catalog';

const SAMPLE_PRODUCT: Product = {
  id: '11111111-1111-4111-8111-111111111111',
  name: { ar: 'حري بلدي كامل', en: 'Whole Harri Lamb' },
  description: {
    ar: 'ذبيحة حري بلدي طازجة يومياً من مزارع مكة والطائف، مقطعة ومغلفة حسب طلبك بأعلى معايير النظافة والجودة والتبريد.',
    en: 'Fresh local Harri lamb sourced daily from Makkah and Taif farms, custom-cut and hygienically packed to order with refrigerated delivery across the city.',
  },
  isAvailable: true,
  fulfilment: 'DELIVERY_AND_PICKUP',
  minPriceHalalas: 125000,
  category: { id: 'cat-1', name: { ar: 'ذبايح حري', en: 'Harri Lambs' } },
  vendor: { id: 'ven-1', name: { ar: 'ملحمة الأصالة', en: 'Al-Asalah Butchery' } },
  images: [{ url: 'https://media.jazla-sa.com/harri.jpg', sortOrder: 0 }],
  sizes: [],
  cuttings: [],
  packagings: [],
  exclusions: [],
  incompatiblePairs: [],
} as unknown as Product;

test('formatTitle appends brand once and truncateDescription enforces <=160 chars', () => {
  assert.equal(formatTitle('ar', 'المنتجات'), 'المنتجات | جزلة');
  assert.equal(formatTitle('ar', 'جزلة — لحوم طازجة'), 'جزلة — لحوم طازجة');
  assert.equal(formatTitle('en', 'Products'), 'Products | Jazla');

  const long = 'a '.repeat(120);
  const cut = truncateDescription(long, 160);
  assert.ok(cut.length <= 160);
  assert.ok(cut.endsWith('…'));
});

test('pageMetadata and productMetadata produce canonical, hreflang, OG and Twitter', () => {
  const arMeta = pageMetadata('ar', 'products/', 'المنتجات', 'تصفح المنتجات');
  assert.equal(arMeta.title, 'المنتجات | جزلة');
  assert.equal(arMeta.alternates?.canonical, '/ar/products/');
  assert.equal(arMeta.alternates?.languages?.['x-default'], '/ar/products/');
  assert.equal(arMeta.openGraph?.locale, 'ar_SA');

  const prodMeta = productMetadata('en', SAMPLE_PRODUCT, 'Fallback');
  assert.equal(prodMeta.title, 'Whole Harri Lamb | Jazla');
  assert.ok((prodMeta.description ?? '').length <= 160);
  assert.equal(prodMeta.alternates?.canonical, `/en/products/whole-harri-lamb-111111/`);
  assert.equal(prodMeta.alternates?.languages?.ar, `/ar/products/whole-harri-lamb-111111/`);
  assert.equal(prodMeta.alternates?.languages?.['x-default'], `/ar/products/whole-harri-lamb-111111/`);
  assert.equal(prodMeta.openGraph?.locale, 'en_US');
  const ogImages = Array.isArray(prodMeta.openGraph?.images) ? prodMeta.openGraph.images : [];
  assert.equal((ogImages[0] as { url: string }).url, 'https://media.jazla-sa.com/harri.jpg');
});

test('JSON-LD builders emit valid Organization+WebSite, Product+Offer, and BreadcrumbList', () => {
  const homeLd = jsonLd('ar', 'وصف');
  assert.equal(homeLd['@context'], 'https://schema.org');
  const types = homeLd['@graph'].map((n) => n['@type']);
  assert.ok(types.includes('Organization'));
  assert.ok(types.includes('WebSite'));
  const website = homeLd['@graph'].find((n) => n['@type'] === 'WebSite') as {
    potentialAction: { '@type': string; target: { urlTemplate: string } };
  };
  assert.equal(website.potentialAction['@type'], 'SearchAction');
  assert.ok(website.potentialAction.target.urlTemplate.includes('/ar/products/?q='));

  const prodLd = productJsonLd('en', SAMPLE_PRODUCT, 'Home', 'Products');
  const prodNode = prodLd['@graph'].find((n) => n['@type'] === 'Product') as {
    name: string;
    offers: { priceCurrency: string; price: string; availability: string; seller: { name: string } };
  };
  assert.equal(prodNode.name, 'Whole Harri Lamb');
  assert.equal(prodNode.offers.priceCurrency, 'SAR');
  assert.equal(prodNode.offers.price, '1250.00');
  assert.equal(prodNode.offers.availability, 'https://schema.org/InStock');
  assert.equal(prodNode.offers.seller.name, 'Al-Asalah Butchery');

  const crumbLd = breadcrumbJsonLd('ar', [
    { name: 'الرئيسية', path: '' },
    { name: 'المنتجات', path: 'products/' },
  ]);
  assert.equal(crumbLd['@type'], 'BreadcrumbList');
  assert.equal(crumbLd.itemListElement.length, 2);
});

test('buildSitemapEntries includes AR+EN static and available products, excludes private & unavailable', () => {
  const cards = [
    { id: 'p-1', isAvailable: true },
    { id: 'p-2', isAvailable: false },
  ] as unknown as Card[];

  const entries = buildSitemapEntries(cards);
  const urls = entries.map((e) => e.url);

  assert.ok(urls.includes('https://jazla-sa.com/ar/'));
  assert.ok(urls.includes('https://jazla-sa.com/en/'));
  assert.ok(urls.includes('https://jazla-sa.com/ar/products/p-1/'));
  assert.ok(urls.includes('https://jazla-sa.com/en/products/p-1/'));
  assert.ok(!urls.some((u) => u.includes('p-2')));
  for (const priv of ['/cart/', '/checkout/', '/orders/', '/account/', '/notifications/', '/login/', '/_gallery/']) {
    assert.ok(!urls.some((u) => u.includes(priv)), `sitemap must exclude ${priv}`);
  }
});

test('buildRobots & isIndexingEnabled block non-prod and allow prod public pages', () => {
  assert.equal(isIndexingEnabled({ NODE_ENV: 'production' }), true);
  assert.equal(isIndexingEnabled({ NODE_ENV: 'production', APP_ENV: 'staging' }), false);
  assert.equal(isIndexingEnabled({ NODE_ENV: 'production', ALLOW_INDEXING: 'false' }), false);
  assert.equal(isIndexingEnabled({ NODE_ENV: 'development' }), false);

  const nonProd = buildRobots(false);
  assert.deepEqual(nonProd.rules, { userAgent: '*', disallow: '/' });
  assert.equal(nonProd.sitemap, undefined);

  const prod = buildRobots(true);
  const rules = prod.rules as { allow: string; disallow: string[] };
  assert.equal(rules.allow, '/');
  assert.ok(rules.disallow.includes('/bff/'));
  assert.ok(rules.disallow.includes('/ar/cart/'));
  assert.ok(rules.disallow.includes('/en/orders/'));
  assert.ok(rules.disallow.includes('/ar/notifications/'));
  assert.equal(prod.sitemap, 'https://jazla-sa.com/sitemap.xml');
});

test('productJsonLd includes aggregateRating only when ratingCount > 0 and ratingAvg is set', () => {
  const noRatingLd = productJsonLd('en', SAMPLE_PRODUCT, 'Home', 'Products');
  const noRatingNode = noRatingLd['@graph'].find((n) => n['@type'] === 'Product') as Record<string, unknown>;
  assert.equal(noRatingNode.aggregateRating, undefined);

  const ratedProduct: Product = {
    ...SAMPLE_PRODUCT,
    ratingAvg: 4.7,
    ratingCount: 23,
  } as unknown as Product;
  const ratedLd = productJsonLd('en', ratedProduct, 'Home', 'Products');
  const ratedNode = ratedLd['@graph'].find((n) => n['@type'] === 'Product') as {
    aggregateRating?: { ratingValue: number; reviewCount: number };
  };
  assert.deepEqual(ratedNode.aggregateRating, {
    '@type': 'AggregateRating',
    ratingValue: 4.7,
    reviewCount: 23,
    bestRating: 5,
    worstRating: 1,
  });
});

test('storeMetadata, storeJsonLd, and sitemap include stores without invented fields', () => {
  const vendor: Vendor = {
    id: '22222222-2222-4222-8222-222222222222',
    name: { ar: 'ملحمة النخبة', en: 'Al-Nokhba Butchery' },
    description: { ar: 'لحوم بلدية طازجة', en: null },
    logoUrl: null,
    coverUrl: null,
    city: 'مكة المكرمة',
    ratingAvg: null,
    ratingCount: 0,
  };

  const meta = storeMetadata('en', vendor, 'Fallback store description');
  assert.equal(meta.title, 'Al-Nokhba Butchery | Jazla');
  assert.equal(meta.alternates?.canonical, `/en/stores/al-nokhba-butchery-222222/`);
  assert.equal(meta.alternates?.languages?.ar, `/ar/stores/al-nokhba-butchery-222222/`);
  assert.equal(meta.alternates?.languages?.['x-default'], `/ar/stores/al-nokhba-butchery-222222/`);

  const ld = storeJsonLd('ar', vendor, 'جزلة', 'المتاجر الشريكة');
  const storeNode = ld['@graph'].find((n) => n['@type'] === 'Store') as Record<string, unknown>;
  assert.equal(storeNode.name, 'ملحمة النخبة');
  assert.equal(storeNode.aggregateRating, undefined);
  assert.equal(storeNode.image, undefined);

  const ratedVendor: Vendor = { ...vendor, ratingAvg: 4.5, ratingCount: 12 };
  const ratedLd = storeJsonLd('ar', ratedVendor, 'جزلة', 'المتاجر الشريكة');
  const ratedNode = ratedLd['@graph'].find((n) => n['@type'] === 'Store') as {
    aggregateRating?: { ratingValue: number; reviewCount: number };
  };
  assert.equal(ratedNode.aggregateRating?.ratingValue, 4.5);
  assert.equal(ratedNode.aggregateRating?.reviewCount, 12);

  const sitemapEntries = buildSitemapEntries([], [vendor]);
  const urls = sitemapEntries.map((e) => e.url);
  assert.ok(urls.includes(`https://jazla-sa.com/ar/stores/al-nokhba-butchery-222222/`));
  assert.ok(urls.includes(`https://jazla-sa.com/en/stores/al-nokhba-butchery-222222/`));
});

test('faqJsonLd and extractFaqItemsFromMarkdown match visible Q&A items', () => {
  const md = '## كيف أطلب؟\n\nاختر المنتج وأضفه للسلة.\n\n### هل يوجد توصيل؟\n\nنعم، توصيل مبرّد.';
  const items = extractFaqItemsFromMarkdown(md);
  assert.equal(items.length, 2);
  assert.equal(items[0].q, 'كيف أطلب؟');
  assert.equal(items[0].a, 'اختر المنتج وأضفه للسلة.');

  const ld = faqJsonLd(items);
  assert.equal(ld['@type'], 'FAQPage');
  assert.equal(ld.mainEntity.length, 2);
});

test('faq answers read like the page: no list marks, addresses or emphasis', () => {
  const [item] = extractFaqItemsFromMarkdown('## **كيف أدفع؟**\n\n- مدى أو [المحفظة](/ar/account/wallet/)\n- *نقدًا*');
  assert.deepEqual(item, { q: 'كيف أدفع؟', a: 'مدى أو المحفظة نقدًا' });
});

test('structured data cannot close its script tag', () => {
  const data = { name: '</script><script>alert(1)</script>' };
  const out = jsonLdText(data);
  assert.ok(!out.includes('<'));
  assert.deepEqual(JSON.parse(out), data);
});

test('the sitemap reads every page of a list, 50 at a time', async () => {
  const asked: string[] = [];
  const realFetch = globalThis.fetch;
  const realOrigin = process.env.API_ORIGIN;
  process.env.API_ORIGIN = 'https://api.example.com';
  globalThis.fetch = async (input) => {
    const address = new URL(input instanceof Request ? input.url : String(input));
    asked.push(address.search);
    const last = address.searchParams.has('cursor');
    return Response.json({ items: [{ id: last ? 'b' : 'a' }], nextCursor: last ? null : 'next' });
  };
  try {
    assert.deepEqual((await fetchAllPublicVendors()).map((v) => v.id), ['a', 'b']);
    assert.deepEqual((await fetchAllPublicProducts()).map((p) => p.id), ['a', 'b']);
  } finally {
    globalThis.fetch = realFetch;
    if (realOrigin === undefined) delete process.env.API_ORIGIN;
    else process.env.API_ORIGIN = realOrigin;
  }
  assert.deepEqual(asked, ['?limit=50', '?limit=50&cursor=next', '?limit=50', '?limit=50&cursor=next']);
});

test('a category address is readable, and always leads back to its category', () => {
  const lamb = { id: 'c-1', name: { ar: 'الأغنام', en: 'Lamb & Goat' } };
  const twin = { id: 'c-2', name: { ar: 'أغنام', en: 'lamb goat' } };
  const arabicOnly = { id: 'c-3', name: { ar: 'الإبل', en: '' } };
  const all = [lamb, twin, arabicOnly];
  assert.deepEqual(all.map((c) => categoryPath(c, all)), ['categories/lamb-goat/', 'categories/c-2/', 'categories/c-3/']);
  for (const c of all) assert.equal(findCategory(all, categoryPath(c, all).split('/')[1]), c);
  assert.equal(findCategory(all, 'missing'), undefined);
});

test('products and stores have readable addresses that survive a new name and a shared one', () => {
  const lamb = { id: '80116ed2-934e-4e77-a727-04230643a1e0', name: { ar: 'نص نجدي', en: 'Half Najdi (large)' } };
  const twin = { id: '4b7776ea-a459-4bb2-92df-ce531d7ecec1', name: lamb.name };
  assert.equal(productPath(lamb), 'products/half-najdi-large-80116e/');
  assert.equal(storePath({ id: lamb.id, name: { ar: 'ملحمة', en: '' } }), 'stores/80116e/');
  assert.equal(findBySlug([twin, lamb], slugOf(lamb)), lamb);
  assert.equal(findBySlug([twin, lamb], 'the-old-name-4b7776'), twin);
  assert.equal(findBySlug([twin, lamb], 'half-najdi-large-999999'), undefined);
  assert.equal(findBySlug([lamb, { ...lamb, id: '80116eaa-0000-4000-8000-000000000000', name: null }], 'renamed-80116e'), undefined);
  assert.equal(canBeSlug('half-najdi'), false);
});

test('sentences name the cities the server serves today', () => {
  const three = [...DEFAULT_CITIES, 'جدة'];
  assert.equal(withCities('نخدم {cities}.', DEFAULT_CITIES, 'ar'), 'نخدم مكة المكرمة والطائف.');
  assert.equal(withCities('في {citiesShort}', three, 'ar'), 'في مكة والطائف وجدة');
  assert.equal(withCities('We serve {cities}.', three, 'en'), 'We serve Makkah, Taif and Jeddah.');
  assert.equal(withCities('{cities}', ['جدة'], 'en'), 'Jeddah');
  assert.equal(withCities('{cities}', ['الليث'], 'en'), 'الليث');
  assert.deepEqual(jsonLd('en', 'x', three)['@graph'][0].areaServed?.map((c) => c.name), ['Makkah', 'Taif', 'Jeddah']);
});
