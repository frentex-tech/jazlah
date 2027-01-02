import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { redisConfig } from '@config/redis.config';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney } from './support/catalog-journey';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Product = {
  id: string;
  name: { en: string };
  isAvailable: boolean;
  minPriceHalalas: number;
  sizes: { id: string; priceHalalas: number; approxWeightGrams: number }[];
  incompatiblePairs: { packaging: string }[];
};
type Cards = { items: { id: string; name: { en: string } }[] };

/**
 * The public catalog cache on the real application and Redis (#436): the product list
 * and a product's page are answered from it, and every catalog change is seen at once,
 * through whichever process of the API the reader asks.
 *
 * How a test knows an answer came from the cache: it renames the product straight in
 * the table, which no invalidation follows, and the old name is still answered. The
 * change made through the API then has to bring the new one.
 */
describe('Public catalog cache (e2e)', () => {
  let app: INestApplication<App>;
  let replica: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  /** The same API as a second process: its own application, the same database and Redis. */
  let elsewhere: ReturnType<typeof request>;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    // A key prefix of this suite's own, still under the run's (scripts/e2e.mjs removes
    // it): another suite's catalog change must not forget the answers this one holds.
    const shared = redisConfig();
    const overrides = [
      { provide: SMS_PORTS, useValue: [sms] },
      { provide: STORAGE_PORT, useValue: storage },
      {
        provide: redisConfig.KEY,
        useValue: { ...shared, keyPrefix: `${shared.keyPrefix}:catalog-cache` },
      },
    ];
    app = await createHttpApp({ overrides });
    replica = await createHttpApp({ overrides });
    prisma = app.get(PrismaService);
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    elsewhere = request(replica.getHttpServer());
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await catalog.cleanUp();
    await vendors.cleanUp();
    await replica?.close();
    await app.close();
  });

  const bearer = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];

  /** A published product, read once through both routes so both answers are cached. */
  async function cachedProduct(label: string) {
    const { vendorId, owner, admin } = await vendors.approvedVendor(label);
    const options = await catalog.options(admin);
    const id = await catalog.published(owner, admin, options);
    const page = (await product(id)).body as Product;
    await list(`vendorId=${vendorId}`);
    // Not through the repository: nothing forgets the cached answers.
    await prisma.product.update({
      where: { id },
      data: { nameEn: 'Renamed behind the cache' },
    });
    return { id, vendorId, owner, admin, options, name: page.name.en, page };
  }

  const product = (id: string, http = catalog.http) =>
    http.get(`/v1/public/products/${id}`);

  const list = async (query: string, http = catalog.http): Promise<Cards> =>
    (await http.get(`/v1/public/products?${query}`).expect(200)).body as Cards;

  it('answers the product page and the list from the cache, in every process', async () => {
    const { id, vendorId, name } = await cachedProduct('cache-hit');

    for (const http of [catalog.http, elsewhere]) {
      expect(
        ((await product(id, http).expect(200)).body as Product).name.en,
      ).toBe(name);
      expect((await list(`vendorId=${vendorId}`, http)).items).toMatchObject([
        { id, name: { en: name } },
      ]);
    }
  });

  it('gives back exactly the answer it was given', async () => {
    const { vendorId, owner, admin } =
      await vendors.approvedVendor('cache-same');
    const id = await catalog.published(
      owner,
      admin,
      await catalog.options(admin),
    );

    const first = await product(id).expect(200);
    const second = await product(id).expect(200);
    expect(second.body).toEqual(first.body);
    const firstList = await list(`vendorId=${vendorId}`);
    expect(await list(`vendorId=${vendorId}`)).toEqual(firstList);
  });

  it('shows an availability change at once, to a reader of another process too', async () => {
    const { id, vendorId, owner } = await cachedProduct('cache-availability');

    await catalog.http
      .patch(`/v1/vendor/products/${id}/availability`)
      .set(...bearer(owner))
      .send({ isAvailable: false })
      .expect(200);

    for (const http of [catalog.http, elsewhere]) {
      expect((await product(id, http).expect(200)).body).toMatchObject({
        isAvailable: false,
        name: { en: 'Renamed behind the cache' },
      });
      expect((await list(`vendorId=${vendorId}`, http)).items).toEqual([]);
    }
  });

  it('shows a price change at once', async () => {
    const { id, vendorId, owner, page } = await cachedProduct('cache-price');
    const price = page.sizes[0].priceHalalas + 1_000;

    await catalog.http
      .patch(`/v1/vendor/products/${id}/prices`)
      .set(...bearer(owner))
      .send({
        sizes: page.sizes.map(({ id: sizeId }) => ({
          sizeId,
          priceHalalas: price,
        })),
      })
      .expect(200);

    const after = (await product(id, elsewhere).expect(200)).body as Product;
    expect(after.sizes.map((size) => size.priceHalalas)).toEqual(
      page.sizes.map(() => price),
    );
    expect(after.minPriceHalalas).toBe(price);
    expect((await list(`vendorId=${vendorId}`)).items).toMatchObject([
      {
        id,
        minPriceHalalas: price,
        minPriceWeightGrams: page.sizes[0].approxWeightGrams,
      },
    ]);
  });

  it('shows a new cutting and packaging rule, and a category switched off, at once', async () => {
    const { id, admin, options, page } = await cachedProduct('cache-lists');
    expect(page.incompatiblePairs).toEqual([]);

    const rule = await catalog.http
      .post('/v1/admin/cutting-packaging-incompatibilities')
      .set(...bearer(admin))
      .send({ cuttingStyleId: options.cuttingStyleId, packaging: 'trays' })
      .expect(201);
    catalog.rememberRule((rule.body as { id: string }).id);
    expect(
      ((await product(id, elsewhere).expect(200)).body as Product)
        .incompatiblePairs,
    ).toMatchObject([{ packaging: 'trays' }]);

    await catalog.http
      .patch(`/v1/admin/lists/categories/${options.categoryId}`)
      .set(...bearer(admin))
      .send({ isActive: false })
      .expect(200);
    await product(id).expect(404);
    await product(id, elsewhere).expect(404);
  });

  it('never caches a text search, nor a product that is not found', async () => {
    const { id, owner, admin, options } = await cachedProduct('cache-search');

    // The search reads the table: it finds the product under the name it has there.
    const found = await list(`q=${encodeURIComponent('Renamed behind')}`);
    expect(found.items.map((card) => card.id)).toContain(id);

    // A draft is NOT_FOUND to the public; published, it is found at once.
    const draft = await catalog.draft(owner, options);
    await product(draft).expect(404);
    await product(draft, elsewhere).expect(404);
    const submitted = await catalog.http
      .post(`/v1/vendor/products/${draft}/submit`)
      .set(...bearer(owner))
      .expect(200);
    await catalog.http
      .post(`/v1/admin/products/${draft}/approve`)
      .set(...bearer(admin))
      .send({
        submittedAt: (submitted.body as { submittedAt: string }).submittedAt,
      })
      .expect(200);
    await product(draft).expect(200);
    await product(draft, elsewhere).expect(200);
  });
});
