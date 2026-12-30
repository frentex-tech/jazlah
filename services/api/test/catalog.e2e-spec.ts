import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { Response, Test } from 'supertest';
import type { App } from 'supertest/types';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CreatePlatformVendorUseCase } from '@modules/vendors';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { createHttpApp } from './support/create-http-app';
import { holdRowLock } from './support/row-lock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type ProductBody = {
  id: string;
  vendorId: string;
  status: string;
  isAvailable: boolean;
  fulfilment: string;
  name: { ar: string; en: string };
  minPriceHalalas: number | null;
  submittedAt: string | null;
  sizes: { id: string; approxWeightGrams: number; priceHalalas: number }[];
  images: { mediaId: string; url: string | null }[];
  rejectionReason: string | null;
  changeRequest: {
    id: string;
    status: string;
    rejectionReason: string | null;
    content: { name: { en: string } };
  } | null;
};
type Page<T> = { items: T[]; nextCursor: string | null };
type QueuedRequest = {
  id: string;
  productId: string;
  content: { images: { mediaId: string; url: string | null }[] };
};
type CategoryList = {
  items: { id: string; sortOrder: number | null; imageUrl: string | null }[];
};
type Card = { id: string; vendor: { id: string; name: { en: string } | null } };

const errorCode = (body: unknown): string => (body as ErrorResponseBody).code;

/** Starts the request now (supertest sends on `then`). */
const start = (test: Test): Promise<Response> => test.then((res) => res);

/**
 * The catalog end to end: the admin lists and rules, vendors' products and their
 * review, change requests, JAZLA's own products and public browsing, against the real
 * application and database with the fake sms and storage providers. Each test makes its
 * own vendors, lists and products, and filters public lists by its own vendor or
 * category, so suites running beside it do not interfere.
 */
describe('Catalog (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    prisma = app.get(PrismaService);
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
  });

  const bearer = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];

  /** A vendor, its owner signed in, an admin and a fresh set of list entries. */
  async function setUp(label = 'vendor') {
    const { vendorId, owner, admin } = await vendors.approvedVendor(label);
    const options = await catalog.options(admin);
    return { vendorId, owner, admin, options };
  }

  const publicIds = async (query: string): Promise<string[]> => {
    const res = await catalog.http
      .get(`/v1/public/products?${query}`)
      .expect(200);
    return (res.body as Page<Card>).items.map((card) => card.id);
  };

  describe('admin lists and rules', () => {
    it('creates, lists, renames and switches off list entries', async () => {
      const admin = await vendors.admin();
      const id = await catalog.listItem(admin, 'meat-types');

      const renamed = await catalog.http
        .patch(`/v1/admin/lists/meat-types/${id}`)
        .set(...bearer(admin))
        .send({ name: { ar: 'حاشي', en: 'Camel' }, isActive: false })
        .expect(200);
      const inactive = await catalog.http
        .get('/v1/admin/lists/meat-types?isActive=false&limit=50')
        .set(...bearer(admin))
        .expect(200);

      expect(renamed.body).toMatchObject({
        id,
        name: { ar: 'حاشي', en: 'Camel' },
        isActive: false,
      });
      expect(
        (inactive.body as Page<{ id: string }>).items.map((item) => item.id),
      ).toContain(id);
    });

    it('refuses an unknown list, an invalid or missing name, an unknown entry and a bad filter', async () => {
      const admin = await vendors.admin();

      const unknownList = await catalog.http
        .post('/v1/admin/lists/colours')
        .set(...bearer(admin))
        .send({ name: { ar: 'أحمر', en: 'Red' } })
        .expect(400);
      const badName = await catalog.http
        .post('/v1/admin/lists/categories')
        .set(...bearer(admin))
        .send({ name: { ar: 'أ', en: '' } })
        .expect(400);
      const noName = await catalog.http
        .post('/v1/admin/lists/categories')
        .set(...bearer(admin))
        .send({})
        .expect(400);
      const unknownEntry = await catalog.http
        .patch(`/v1/admin/lists/categories/${randomUUID()}`)
        .set(...bearer(admin))
        .send({ isActive: false })
        .expect(404);
      const badFilter = await catalog.http
        .get('/v1/admin/lists/categories?isActive=maybe')
        .set(...bearer(admin))
        .expect(400);

      expect(unknownList.body).toMatchObject({ details: [{ field: 'list' }] });
      expect(errorCode(badName.body)).toBe('VALIDATION_FAILED');
      expect(noName.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'name', constraints: ['isDefined'] }],
      });
      expect(errorCode(unknownEntry.body)).toBe('NOT_FOUND');
      expect(badFilter.body).toMatchObject({
        details: [{ field: 'isActive' }],
      });
    });

    it("sets, shows and clears a category's image; refuses it on another list and for a wrong file", async () => {
      const { owner, admin, options } = await setUp();
      const upload = (user: TestUser, audience: 'vendor' | 'admin') =>
        catalog.vendors.uploadedFile(
          user,
          audience,
          'catalog.category-image',
          'png',
        );
      const image = await upload(admin, 'admin');
      const patch = (path: string, id: string, imageMediaId: string | null) =>
        catalog.http
          .patch(`/v1/admin/lists/${path}/${id}`)
          .set(...bearer(admin))
          .send({ imageMediaId });

      const set = await patch('categories', options.categoryId, image).expect(
        200,
      );
      const listed = (
        (await catalog.http.get('/v1/public/categories').expect(200))
          .body as CategoryList
      ).items.find((item) => item.id === options.categoryId);
      const created = await catalog.http
        .post('/v1/admin/lists/categories')
        .set(...bearer(admin))
        .send({ name: { ar: 'مشاوي', en: 'Grills' }, imageMediaId: image })
        .expect(201);
      catalog.rememberListItem(
        'categories',
        (created.body as { id: string }).id,
      );
      const cleared = await patch(
        'categories',
        options.categoryId,
        null,
      ).expect(200);
      const otherList = await patch(
        'meat-types',
        options.meatTypeId,
        image,
      ).expect(400);
      const productImage = await patch(
        'categories',
        options.categoryId,
        await catalog.image(admin, 'admin'),
      ).expect(404);
      const unknown = await patch(
        'categories',
        options.categoryId,
        randomUUID(),
      ).expect(404);
      const vendorUpload = await catalog.http
        .post('/v1/vendor/media/uploads')
        .set(...bearer(owner))
        .send({ purpose: 'catalog.category-image', contentType: 'image/png' })
        .expect(400);

      expect((set.body as { imageUrl: string | null }).imageUrl).toEqual(
        expect.any(String),
      );
      expect(listed?.imageUrl).toEqual(expect.any(String));
      expect((created.body as { imageUrl: string | null }).imageUrl).toEqual(
        expect.any(String),
      );
      expect((cleared.body as { imageUrl: string | null }).imageUrl).toBeNull();
      expect(otherList.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'imageMediaId', constraints: ['isCategoryList'] }],
      });
      expect(errorCode(productImage.body)).toBe('MEDIA_NOT_FOUND');
      expect(errorCode(unknown.body)).toBe('MEDIA_NOT_FOUND');
      expect(errorCode(vendorUpload.body)).toBe('VALIDATION_FAILED');
    });

    it('refuses null for a category name, isActive, sortOrder or isWholeAnimal with VALIDATION_FAILED, never 500 (P5A2-4)', async () => {
      const admin = await vendors.admin();
      const options = await catalog.options(admin);
      for (const field of ['name', 'isActive', 'sortOrder', 'isWholeAnimal']) {
        const refused = await catalog.http
          .patch(`/v1/admin/lists/categories/${options.categoryId}`)
          .set(...bearer(admin))
          .send({ [field]: null })
          .expect(400);
        expect(refused.body).toMatchObject({
          code: 'VALIDATION_FAILED',
          details: [expect.objectContaining({ field })],
        });
      }
    });

    it('adds, lists and removes a cutting and packaging rule; the same pair twice is CONFLICT', async () => {
      const admin = await vendors.admin();
      const cut = await catalog.listItem(admin, 'cutting-styles');
      const add = () =>
        catalog.http
          .post('/v1/admin/cutting-packaging-incompatibilities')
          .set(...bearer(admin))
          .send({ cuttingStyleId: cut, packaging: 'vacuum' });

      const created = await add().expect(201);
      const ruleId = (created.body as { id: string }).id;
      catalog.rememberRule(ruleId);
      const twice = await add().expect(409);
      const listed = await catalog.http
        .get('/v1/admin/cutting-packaging-incompatibilities?limit=50')
        .set(...bearer(admin))
        .expect(200);
      await catalog.http
        .delete(`/v1/admin/cutting-packaging-incompatibilities/${ruleId}`)
        .set(...bearer(admin))
        .expect(204);
      const gone = await catalog.http
        .delete(`/v1/admin/cutting-packaging-incompatibilities/${ruleId}`)
        .set(...bearer(admin))
        .expect(404);
      const badPackaging = await catalog.http
        .post('/v1/admin/cutting-packaging-incompatibilities')
        .set(...bearer(admin))
        .send({ cuttingStyleId: cut, packaging: 'box' })
        .expect(400);

      expect(errorCode(twice.body)).toBe('CONFLICT');
      expect(
        (listed.body as Page<{ id: string }>).items.map((rule) => rule.id),
      ).toContain(ruleId);
      expect(errorCode(gone.body)).toBe('NOT_FOUND');
      expect(badPackaging.body).toMatchObject({
        details: [{ field: 'packaging' }],
      });
    });
  });

  describe('a vendor and its products', () => {
    it('creates a draft, reads it, lists it, edits it and submits it to review', async () => {
      const { owner, options } = await setUp();
      const id = await catalog.draft(owner, options);

      const read = await catalog.http
        .get(`/v1/vendor/products/${id}`)
        .set(...bearer(owner))
        .expect(200);
      const listed = await catalog.http
        .get('/v1/vendor/products?status=draft')
        .set(...bearer(owner))
        .expect(200);
      const image = (read.body as ProductBody).images[0].mediaId;
      const edited = await catalog.http
        .put(`/v1/vendor/products/${id}`)
        .set(...bearer(owner))
        .send(
          catalog.body(options, [image], {
            fulfilment: undefined,
            sizes: [
              { approxWeightGrams: 4000, priceHalalas: 50000 },
              { approxWeightGrams: 8000, priceHalalas: 95000 },
            ],
          }),
        )
        .expect(200);
      const submitted = await catalog.http
        .post(`/v1/vendor/products/${id}/submit`)
        .set(...bearer(owner))
        .expect(200);
      const underReview = await catalog.http
        .put(`/v1/vendor/products/${id}`)
        .set(...bearer(owner))
        .send(catalog.body(options, [image], { fulfilment: undefined }))
        .expect(409);

      expect(read.body).toMatchObject({
        status: 'draft',
        name: { ar: 'نعيمي', en: 'Naimi lamb' },
        minPriceHalalas: 95000,
        fulfilment: 'both',
        packagings: [{ packaging: 'trays', extraPriceHalalas: 300 }],
        changeRequest: null,
      });
      expect((read.body as ProductBody).images[0]?.url).toEqual(
        expect.any(String),
      );
      expect(
        (listed.body as Page<{ id: string }>).items.map((card) => card.id),
      ).toEqual([id]);
      expect((edited.body as ProductBody).minPriceHalalas).toBe(50000);
      expect((submitted.body as ProductBody).status).toBe('pending_review');
      expect(errorCode(underReview.body)).toBe('PRODUCT_NOT_EDITABLE');
    });

    it('refuses invalid product bodies', async () => {
      const { owner, options } = await setUp();
      const image = await catalog.image(owner, 'vendor');
      const send = (overrides: Record<string, unknown>) =>
        catalog.http
          .post('/v1/vendor/products')
          .set(...bearer(owner))
          .send(catalog.body(options, [image], overrides))
          .expect(400);

      const badPrice = await send({
        sizes: [{ approxWeightGrams: 1000, priceHalalas: 12.5 }],
      });
      const badPackaging = await send({
        packagings: [{ packaging: 'box', extraPriceHalalas: 0 }],
      });
      const duplicatePackaging = await send({
        packagings: [
          { packaging: 'trays', extraPriceHalalas: 0 },
          { packaging: 'trays', extraPriceHalalas: 100 },
        ],
      });
      const duplicateCut = await send({
        cuttings: [
          { cuttingStyleId: options.cuttingStyleId, extraPriceHalalas: 0 },
          { cuttingStyleId: options.cuttingStyleId, extraPriceHalalas: 1 },
        ],
      });
      const unknownCategory = await send({ categoryId: randomUUID() });
      const badFulfilment = await send({ fulfilment: 'drone' });

      expect(badPrice.body).toMatchObject({
        details: [{ field: 'sizes.0.priceHalalas' }],
      });
      expect(badPackaging.body).toMatchObject({
        details: [{ field: 'packagings.0.packaging' }],
      });
      expect(duplicatePackaging.body).toMatchObject({
        details: [
          { field: 'packagings.1.packaging', constraints: ['isNotRepeated'] },
        ],
      });
      expect(duplicateCut.body).toMatchObject({
        details: [
          {
            field: 'cuttings.1.cuttingStyleId',
            constraints: ['isNotRepeated'],
          },
        ],
      });
      expect(unknownCategory.body).toMatchObject({
        details: [{ field: 'categoryId', constraints: ['isActiveCategory'] }],
      });
      expect(badFulfilment.body).toMatchObject({
        details: [{ field: 'fulfilment' }],
      });
    });

    it('refuses a size id named twice in an edit, leaving the product as it was (review finding)', async () => {
      const { owner, options } = await setUp();
      const id = await catalog.draft(owner, options);
      const live = (
        await catalog.http
          .get(`/v1/vendor/products/${id}`)
          .set(...bearer(owner))
          .expect(200)
      ).body as ProductBody;
      const size = {
        id: live.sizes[0].id,
        approxWeightGrams: 8000,
        priceHalalas: 95000,
      };

      const repeated = await catalog.http
        .put(`/v1/vendor/products/${id}`)
        .set(...bearer(owner))
        .send(
          catalog.body(options, [live.images[0].mediaId], {
            fulfilment: undefined,
            sizes: [size, { ...size, priceHalalas: 100 }],
          }),
        )
        .expect(400);
      const after = (
        await catalog.http
          .get(`/v1/vendor/products/${id}`)
          .set(...bearer(owner))
          .expect(200)
      ).body as ProductBody;

      expect(repeated.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'sizes.1.id', constraints: ['isNotRepeated'] }],
      });
      expect(after.minPriceHalalas).toBe(95000);
      expect(after.sizes.map((s) => s.priceHalalas)).toEqual([95000]);
    });

    it('refuses to submit without a size and an image (422); a forbidden pair does not block it', async () => {
      const { owner, admin, options } = await setUp();
      const empty = await catalog.http
        .post('/v1/vendor/products')
        .set(...bearer(owner))
        .send(catalog.body(options, [], { sizes: [], cuttings: [] }))
        .expect(201);
      const emptyId = (empty.body as { id: string }).id;
      catalog.rememberProduct(emptyId);
      const rule = await catalog.http
        .post('/v1/admin/cutting-packaging-incompatibilities')
        .set(...bearer(admin))
        .send({ cuttingStyleId: options.cuttingStyleId, packaging: 'trays' })
        .expect(201);
      catalog.rememberRule((rule.body as { id: string }).id);
      const paired = await catalog.draft(owner, options);

      const missing = await catalog.http
        .post(`/v1/vendor/products/${emptyId}/submit`)
        .set(...bearer(owner))
        .expect(422);
      const submitted = await catalog.http
        .post(`/v1/vendor/products/${paired}/submit`)
        .set(...bearer(owner))
        .expect(200);

      expect(missing.body).toMatchObject({
        code: 'PRODUCT_NOT_SUBMITTABLE',
        details: { reasons: ['NO_SIZE', 'NO_IMAGE'] },
      });
      expect(submitted.body).toMatchObject({ status: 'pending_review' });
    });

    it("gets the same 404 for vendor A's product as for a random id, on every vendor endpoint", async () => {
      const a = await setUp('vendor-a');
      const b = await vendors.approvedVendor('vendor-b');
      const productId = await catalog.draft(a.owner, a.options);
      const image = await catalog.image(b.owner, 'vendor');
      const calls = (id: string) => [
        catalog.http.get(`/v1/vendor/products/${id}`),
        catalog.http
          .put(`/v1/vendor/products/${id}`)
          .send(catalog.body(a.options, [image], { fulfilment: undefined })),
        catalog.http.post(`/v1/vendor/products/${id}/submit`),
        catalog.http
          .patch(`/v1/vendor/products/${id}/availability`)
          .send({ isAvailable: false }),
        catalog.http
          .patch(`/v1/vendor/products/${id}/fulfilment`)
          .send({ fulfilment: 'pickup' }),
        catalog.http.patch(`/v1/vendor/products/${id}/prices`).send({}),
      ];
      const answer = async (id: string) =>
        Promise.all(
          calls(id).map(async (call) => {
            const res = await call.set(...bearer(b.owner));
            const { code, message } = res.body as ErrorResponseBody;
            return { status: res.status, code, message };
          }),
        );

      const theirs = await answer(productId);
      const random = await answer(randomUUID());

      expect(theirs).toEqual(random);
      expect(theirs.every((res) => res.status === 404)).toBe(true);
      expect(
        (
          await catalog.http
            .get('/v1/vendor/products')
            .set(...bearer(b.owner))
            .expect(200)
        ).body,
      ).toMatchObject({ items: [] });
    });

    it('changes availability, fulfilment and prices of a published product at once, prices audited', async () => {
      const { owner, admin, options, vendorId } = await setUp();
      const id = await catalog.published(owner, admin, options);
      const live = (
        await catalog.http
          .get(`/v1/vendor/products/${id}`)
          .set(...bearer(owner))
          .expect(200)
      ).body as ProductBody;
      const sizeId = live.sizes[0].id;

      const priced = await catalog.http
        .patch(`/v1/vendor/products/${id}/prices`)
        .set(...bearer(owner))
        .send({
          sizes: [{ sizeId, priceHalalas: 89000 }],
          cuttings: [
            { cuttingStyleId: options.cuttingStyleId, extraPriceHalalas: 0 },
          ],
          packagings: [{ packaging: 'trays', extraPriceHalalas: 450 }],
        })
        .expect(200);
      const notOffered = await catalog.http
        .patch(`/v1/vendor/products/${id}/prices`)
        .set(...bearer(owner))
        .send({ packagings: [{ packaging: 'vacuum', extraPriceHalalas: 1 }] })
        .expect(400);
      const repeatedPackaging = await catalog.http
        .patch(`/v1/vendor/products/${id}/prices`)
        .set(...bearer(owner))
        .send({
          packagings: [
            { packaging: 'trays', extraPriceHalalas: 1 },
            { packaging: 'trays', extraPriceHalalas: 2 },
          ],
        })
        .expect(400);
      // A content edit cannot change a kept packaging's price; a new one takes any price.
      const keptPrice = await catalog.http
        .put(`/v1/vendor/products/${id}`)
        .set(...bearer(owner))
        .send(
          catalog.body(options, [live.images[0].mediaId], {
            fulfilment: undefined,
            sizes: [
              { id: sizeId, approxWeightGrams: 8000, priceHalalas: 89000 },
            ],
            cuttings: [
              { cuttingStyleId: options.cuttingStyleId, extraPriceHalalas: 0 },
            ],
            packagings: [{ packaging: 'trays', extraPriceHalalas: 999 }],
          }),
        )
        .expect(400);
      const pickup = await catalog.http
        .patch(`/v1/vendor/products/${id}/fulfilment`)
        .set(...bearer(owner))
        .send({ fulfilment: 'pickup' })
        .expect(200);
      const hidden = await catalog.http
        .patch(`/v1/vendor/products/${id}/availability`)
        .set(...bearer(owner))
        .send({ isAvailable: false })
        .expect(200);
      const badPrices = await catalog.http
        .patch(`/v1/vendor/products/${id}/prices`)
        .set(...bearer(owner))
        .send({ sizes: [{ sizeId: randomUUID(), priceHalalas: 1 }] })
        .expect(400);
      const badFulfilment = await catalog.http
        .patch(`/v1/vendor/products/${id}/fulfilment`)
        .set(...bearer(owner))
        .send({ fulfilment: 'drone' })
        .expect(400);
      const badAvailability = await catalog.http
        .patch(`/v1/vendor/products/${id}/availability`)
        .set(...bearer(owner))
        .send({ isAvailable: 'no' })
        .expect(400);

      expect(priced.body).toMatchObject({
        status: 'published',
        minPriceHalalas: 89000,
        packagings: [{ packaging: 'trays', extraPriceHalalas: 450 }],
        changeRequest: null,
      });
      expect(notOffered.body).toMatchObject({
        details: [
          {
            field: 'packagings.0.packaging',
            constraints: ['isPackagingOfProduct'],
          },
        ],
      });
      expect(repeatedPackaging.body).toMatchObject({
        details: [
          { field: 'packagings.1.packaging', constraints: ['isNotRepeated'] },
        ],
      });
      expect(keptPrice.body).toMatchObject({
        details: [
          {
            field: 'packagings.0.extraPriceHalalas',
            constraints: ['isLivePrice'],
          },
        ],
      });
      expect((pickup.body as ProductBody).fulfilment).toBe('pickup');
      expect((hidden.body as ProductBody).isAvailable).toBe(false);
      expect(badPrices.body).toMatchObject({
        details: [
          { field: 'sizes.0.sizeId', constraints: ['isSizeOfProduct'] },
        ],
      });
      expect(badFulfilment.body).toMatchObject({
        details: [{ field: 'fulfilment' }],
      });
      expect(badAvailability.body).toMatchObject({
        details: [{ field: 'isAvailable' }],
      });
      expect(
        (
          await prisma.auditLog.findMany({
            where: { entityId: id, action: 'catalog.product.price_changed' },
            orderBy: { createdAt: 'asc' },
          })
        ).map((entry) => entry.metadata),
      ).toEqual(
        expect.arrayContaining([
          { sizeId, previousHalalas: 95000, newHalalas: 89000 },
          {
            cuttingStyleId: options.cuttingStyleId,
            previousHalalas: 1500,
            newHalalas: 0,
          },
          { packaging: 'trays', previousHalalas: 300, newHalalas: 450 },
        ]),
      );
      expect(await publicIds(`vendorId=${vendorId}`)).toEqual([]);
    });
  });

  describe('admin review', () => {
    it('lists new products and edits in one queue with a count, filtered and paged', async () => {
      const { owner, admin, options, vendorId } = await setUp();
      const live = await catalog.published(owner, admin, options);
      const product = (
        await catalog.http
          .get(`/v1/vendor/products/${live}`)
          .set(...bearer(owner))
          .expect(200)
      ).body as ProductBody;
      const edited = await catalog.http
        .put(`/v1/vendor/products/${live}`)
        .set(...bearer(owner))
        .send(
          catalog.body(options, [product.images[0].mediaId], {
            fulfilment: undefined,
            name: { ar: 'تعديل', en: 'Edited' },
            sizes: [
              {
                id: product.sizes[0].id,
                approxWeightGrams: 8000,
                priceHalalas: 95000,
              },
            ],
          }),
        )
        .expect(200);
      const draft = await catalog.draft(owner, options);
      await catalog.http
        .post(`/v1/vendor/products/${draft}/submit`)
        .set(...bearer(owner))
        .expect(200);
      const queue = (query: string) =>
        catalog.http
          .get(`/v1/admin/review-queue?vendorId=${vendorId}${query}`)
          .set(...bearer(admin));
      type QueuePage = {
        items: {
          kind: string;
          productId: string;
          changeRequestId: string | null;
          vendor: { id: string; name: { en: string } | null };
          submittedAt: string;
        }[];
        nextCursor: string | null;
        count: number;
      };

      const all = (await queue('').expect(200)).body as QueuePage;
      const edits = (await queue('&kind=change_request').expect(200))
        .body as QueuePage;
      const first = (await queue('&limit=1').expect(200)).body as QueuePage;
      const second = (
        await queue(`&limit=1&cursor=${first.nextCursor ?? ''}`).expect(200)
      ).body as QueuePage;
      const invalid = await queue('&kind=draft').expect(400);
      const asVendor = await catalog.http
        .get('/v1/admin/review-queue')
        .set(...bearer(owner))
        .expect(403);

      expect(all.count).toBe(2);
      expect(all.items).toHaveLength(2);
      expect(all.items.map((item) => item.submittedAt)).toEqual(
        [...all.items.map((item) => item.submittedAt)].sort().reverse(),
      );
      expect(all.items.find((item) => item.kind === 'product')).toMatchObject({
        productId: draft,
        changeRequestId: null,
        vendor: { id: vendorId },
      });
      expect(
        all.items.find((item) => item.kind === 'change_request'),
      ).toMatchObject({
        productId: live,
        changeRequestId: (edited.body as ProductBody).changeRequest!.id,
      });
      expect(edits).toMatchObject({
        count: 1,
        items: [{ kind: 'change_request' }],
      });
      expect([...first.items, ...second.items]).toEqual(all.items);
      expect([first.count, second.nextCursor]).toEqual([2, null]);
      expect(invalid.body).toMatchObject({ code: 'VALIDATION_FAILED' });
      expect(asVendor.body).toMatchObject({ code: 'FORBIDDEN' });

      const upper = (await queue('').expect(200)).body as QueuePage;
      const upperCase = (
        await catalog.http
          .get(`/v1/admin/review-queue?vendorId=${vendorId.toUpperCase()}`)
          .set(...bearer(admin))
          .expect(200)
      ).body as QueuePage;
      const products = (await queue('&kind=product').expect(200))
        .body as QueuePage;
      expect(upperCase).toEqual(upper);
      expect(products).toMatchObject({
        count: 1,
        items: [{ kind: 'product', productId: draft }],
      });

      // Same submission time: the id breaks the tie, and paging loses neither item.
      const at = new Date('2026-11-01T09:00:00.000Z');
      await prisma.product.update({
        where: { id: draft },
        data: { submittedAt: at },
      });
      await prisma.productChangeRequest.update({
        where: { id: (edited.body as ProductBody).changeRequest!.id },
        data: { createdAt: at },
      });
      const tiedFirst = (await queue('&limit=1').expect(200)).body as QueuePage;
      const tiedSecond = (
        await queue(`&limit=1&cursor=${tiedFirst.nextCursor ?? ''}`).expect(200)
      ).body as QueuePage;
      expect(
        [...tiedFirst.items, ...tiedSecond.items]
          .map((item) => item.kind)
          .sort(),
      ).toEqual(['change_request', 'product']);
      expect(tiedSecond.nextCursor).toBeNull();
    });

    it('lists decided items by status, newest decision first', async () => {
      const { owner, admin, options, vendorId } = await setUp();
      const approved = await catalog.published(owner, admin, options);
      const toReject = await catalog.draft(owner, options);
      const submitted = await catalog.http
        .post(`/v1/vendor/products/${toReject}/submit`)
        .set(...bearer(owner))
        .expect(200);
      await catalog.http
        .post(`/v1/admin/products/${toReject}/reject`)
        .set(...bearer(admin))
        .send({
          submittedAt: (submitted.body as ProductBody).submittedAt,
          reason: 'الصورة غير واضحة',
        })
        .expect(200);
      const tab = async (status: string) =>
        (
          await catalog.http
            .get(`/v1/admin/review-queue?vendorId=${vendorId}&status=${status}`)
            .set(...bearer(admin))
            .expect(200)
        ).body as {
          items: {
            productId: string;
            status: string;
            reviewedAt: string | null;
          }[];
          count: number;
        };

      const yes = await tab('approved');
      const no = await tab('rejected');
      const waiting = await tab('pending');
      expect(yes).toMatchObject({
        count: 1,
        items: [{ productId: approved, status: 'approved' }],
      });
      expect(yes.items[0]?.reviewedAt).not.toBeNull();
      expect(no).toMatchObject({
        count: 1,
        items: [
          { productId: toReject, status: 'rejected', vendor: { id: vendorId } },
        ],
      });
      expect(waiting).toMatchObject({ count: 0, items: [] });
      await catalog.http
        .get('/v1/admin/review-queue?status=draft')
        .set(...bearer(admin))
        .expect(400);
    });

    it('queues a submitted product, then approves it (public) or rejects it with a reason', async () => {
      const { owner, admin, options, vendorId } = await setUp();
      const toApprove = await catalog.draft(owner, options);
      const toReject = await catalog.draft(owner, options);
      const submittedAt = new Map<string, string>();
      for (const id of [toApprove, toReject]) {
        const submitted = await catalog.http
          .post(`/v1/vendor/products/${id}/submit`)
          .set(...bearer(owner))
          .expect(200);
        submittedAt.set(id, (submitted.body as ProductBody).submittedAt!);
      }

      const queue = await catalog.http
        .get(`/v1/admin/products?status=pending_review&vendorId=${vendorId}`)
        .set(...bearer(admin))
        .expect(200);
      const detail = await catalog.http
        .get(`/v1/admin/products/${toApprove}`)
        .set(...bearer(admin))
        .expect(200);
      const approved = await catalog.http
        .post(`/v1/admin/products/${toApprove}/approve`)
        .set(...bearer(admin))
        .send({ submittedAt: submittedAt.get(toApprove) })
        .expect(200);
      const rejected = await catalog.http
        .post(`/v1/admin/products/${toReject}/reject`)
        .set(...bearer(admin))
        .send({
          submittedAt: submittedAt.get(toReject),
          reason: 'الصورة غير واضحة',
        })
        .expect(200);
      const twice = await catalog.http
        .post(`/v1/admin/products/${toApprove}/approve`)
        .set(...bearer(admin))
        .send({ submittedAt: submittedAt.get(toApprove) })
        .expect(409);
      const noReason = await catalog.http
        .post(`/v1/admin/products/${toReject}/reject`)
        .set(...bearer(admin))
        .send({ submittedAt: submittedAt.get(toReject) })
        .expect(400);
      const noSubmission = await catalog.http
        .post(`/v1/admin/products/${toApprove}/approve`)
        .set(...bearer(admin))
        .send({})
        .expect(400);
      const unknown = await catalog.http
        .post(`/v1/admin/products/${randomUUID()}/approve`)
        .set(...bearer(admin))
        .send({ submittedAt: new Date().toISOString() })
        .expect(404);
      const vendorView = await catalog.http
        .get(`/v1/vendor/products/${toReject}`)
        .set(...bearer(owner))
        .expect(200);

      expect(
        (queue.body as Page<{ id: string }>).items
          .map((card) => card.id)
          .sort(),
      ).toEqual([toApprove, toReject].sort());
      expect((detail.body as ProductBody).status).toBe('pending_review');
      expect((approved.body as ProductBody).status).toBe('published');
      expect((rejected.body as ProductBody).status).toBe('rejected');
      expect(errorCode(twice.body)).toBe('PRODUCT_NOT_EDITABLE');
      expect(noReason.body).toMatchObject({ details: [{ field: 'reason' }] });
      expect(noSubmission.body).toMatchObject({
        details: [{ field: 'submittedAt' }],
      });
      expect(errorCode(unknown.body)).toBe('NOT_FOUND');
      expect((vendorView.body as ProductBody).rejectionReason).toBe(
        'الصورة غير واضحة',
      );
      expect(await publicIds(`vendorId=${vendorId}`)).toEqual([toApprove]);
      expect(
        (
          await prisma.auditLog.findMany({
            where: { entityId: { in: [toApprove, toReject] } },
          })
        )
          .map((entry) => entry.action)
          .sort(),
      ).toEqual(['catalog.product.approved', 'catalog.product.rejected']);
    });

    describe('a decision applies to the submission the admin reviewed', () => {
      /** A product submitted, rejected, edited and submitted again: two submissions. */
      async function resubmitted() {
        const { owner, admin, options } = await setUp();
        const id = await catalog.draft(owner, options);
        const submit = async () =>
          (
            (
              await catalog.http
                .post(`/v1/vendor/products/${id}/submit`)
                .set(...bearer(owner))
                .expect(200)
            ).body as ProductBody
          ).submittedAt!;
        const first = await submit();
        await catalog.http
          .post(`/v1/admin/products/${id}/reject`)
          .set(...bearer(admin))
          .send({ submittedAt: first, reason: 'Rename it' })
          .expect(200);
        const live = (
          await catalog.http
            .get(`/v1/vendor/products/${id}`)
            .set(...bearer(owner))
            .expect(200)
        ).body as ProductBody;
        await catalog.http
          .put(`/v1/vendor/products/${id}`)
          .set(...bearer(owner))
          .send(
            catalog.body(options, [live.images[0].mediaId], {
              fulfilment: undefined,
              name: { ar: 'جديد', en: 'Unreviewed name' },
              sizes: live.sizes.map((size) => ({
                id: size.id,
                approxWeightGrams: size.approxWeightGrams,
                priceHalalas: size.priceHalalas,
              })),
            }),
          )
          .expect(200);
        const second = await submit();
        const decide = (verb: 'approve' | 'reject', submittedAt: string) =>
          catalog.http
            .post(`/v1/admin/products/${id}/${verb}`)
            .set(...bearer(admin))
            .send(
              verb === 'reject'
                ? { submittedAt, reason: 'Not this one' }
                : { submittedAt },
            );
        const read = async () =>
          (
            await catalog.http
              .get(`/v1/admin/products/${id}`)
              .set(...bearer(admin))
              .expect(200)
          ).body as ProductBody;
        return { id, first, second, decide, read };
      }

      it('refuses an approval or a rejection naming the earlier submission: 409, the product stays under review, unpublished', async () => {
        const { id, first, second, decide, read } = await resubmitted();
        expect(second).not.toBe(first);

        const approved = await decide('approve', first).expect(409);
        const rejected = await decide('reject', first).expect(409);
        const after = await read();

        expect(errorCode(approved.body)).toBe(
          'PRODUCT_CHANGE_REQUEST_SUPERSEDED',
        );
        expect(errorCode(rejected.body)).toBe(
          'PRODUCT_CHANGE_REQUEST_SUPERSEDED',
        );
        expect(after).toMatchObject({
          status: 'pending_review',
          submittedAt: second,
          name: { en: 'Unreviewed name' },
        });
        expect(
          await prisma.auditLog.count({
            where: {
              entityId: id,
              action: {
                in: ['catalog.product.approved', 'catalog.product.rejected'],
              },
            },
          }),
        ).toBe(1); // the first submission's rejection only
      });

      it('publishes the resubmitted content when the decision names the new submission', async () => {
        const { second, decide, read } = await resubmitted();

        await decide('approve', second).expect(200);

        expect(await read()).toMatchObject({
          status: 'published',
          name: { en: 'Unreviewed name' },
        });
      });
    });

    it('keeps the live product while a change request waits; a second edit supersedes it; approval applies the newer one', async () => {
      const { owner, admin, options, vendorId } = await setUp();
      const id = await catalog.published(owner, admin, options);
      const live = (
        await catalog.http
          .get(`/v1/vendor/products/${id}`)
          .set(...bearer(owner))
          .expect(200)
      ).body as ProductBody;
      const image = live.images[0].mediaId;
      const edit = (en: string, overrides: Record<string, unknown> = {}) =>
        catalog.http
          .put(`/v1/vendor/products/${id}`)
          .set(...bearer(owner))
          .send(
            catalog.body(options, [image], {
              fulfilment: undefined,
              name: { ar: en, en },
              sizes: [
                {
                  id: live.sizes[0].id,
                  approxWeightGrams: 8000,
                  priceHalalas: 95000,
                },
              ],
              ...overrides,
            }),
          );

      const first = await edit('First').expect(200);
      const second = await edit('Second').expect(200);
      const changedPrice = await edit('Third', {
        sizes: [
          { id: live.sizes[0].id, approxWeightGrams: 8000, priceHalalas: 1 },
        ],
      }).expect(400);
      const publicPage = await catalog.http
        .get(`/v1/public/products/${id}`)
        .expect(200);
      const queue = await catalog.http
        .get('/v1/admin/product-change-requests?limit=50')
        .set(...bearer(admin))
        .expect(200);
      const detail = await catalog.http
        .get(`/v1/admin/products/${id}`)
        .set(...bearer(admin))
        .expect(200);
      const requestId = (second.body as ProductBody).changeRequest!.id;
      const approved = await catalog.http
        .post(`/v1/admin/product-change-requests/${requestId}/approve`)
        .set(...bearer(admin))
        .expect(200);
      const again = await catalog.http
        .post(`/v1/admin/product-change-requests/${requestId}/approve`)
        .set(...bearer(admin))
        .expect(404);

      expect((first.body as ProductBody).name.en).toBe('Naimi lamb');
      expect((first.body as ProductBody).changeRequest?.id).not.toBe(requestId);
      expect((second.body as ProductBody).changeRequest?.content.name.en).toBe(
        'Second',
      );
      expect(changedPrice.body).toMatchObject({
        details: [
          { field: 'sizes.0.priceHalalas', constraints: ['isLivePrice'] },
        ],
      });
      expect((publicPage.body as { name: { en: string } }).name.en).toBe(
        'Naimi lamb',
      );
      const queued = (queue.body as Page<QueuedRequest>).items.filter(
        (request) => request.productId === id,
      );
      expect(queued.map((request) => request.id)).toEqual([requestId]);
      // The reviewer sees the proposed images, in the queue and on the product.
      const proposed = [{ mediaId: image, url: expect.any(String) as string }];
      expect(queued[0]?.content.images).toEqual(proposed);
      expect(
        (detail.body as { changeRequest: QueuedRequest }).changeRequest.content
          .images,
      ).toEqual(proposed);
      expect(approved.body).toMatchObject({
        status: 'published',
        name: { en: 'Second' },
      });
      expect(errorCode(again.body)).toBe('NOT_FOUND');
      expect(await publicIds(`vendorId=${vendorId}`)).toEqual([id]);
    });

    describe('a change request never changes after it is created', () => {
      /** A published product of a fresh vendor, and an edit sending `en` as its name. */
      async function publishedWithEdit() {
        const { owner, admin, options } = await setUp();
        const id = await catalog.published(owner, admin, options);
        const live = (
          await catalog.http
            .get(`/v1/vendor/products/${id}`)
            .set(...bearer(owner))
            .expect(200)
        ).body as ProductBody;
        const body = (en: string) =>
          catalog.body(options, [live.images[0].mediaId], {
            fulfilment: undefined,
            name: { ar: en, en },
            sizes: [
              {
                id: live.sizes[0].id,
                approxWeightGrams: 8000,
                priceHalalas: 95000,
              },
            ],
          });
        const edit = (en: string) =>
          catalog.http
            .put(`/v1/vendor/products/${id}`)
            .set(...bearer(owner))
            .send(body(en));
        const requestOf = (res: { body: unknown }) =>
          (res.body as ProductBody).changeRequest!.id;
        return { id, owner, admin, options, live, body, edit, requestOf };
      }

      const decide = (
        admin: TestUser,
        requestId: string,
        verb: 'approve' | 'reject',
      ) =>
        catalog.http
          .post(`/v1/admin/product-change-requests/${requestId}/${verb}`)
          .set(...bearer(admin))
          .send(verb === 'reject' ? { reason: 'Not this one' } : {});

      it('refuses to approve or reject a request the vendor edited after the admin listed it; the live product is unchanged', async () => {
        const { id, admin, edit, requestOf } = await publishedWithEdit();
        const listedId = requestOf(await edit('Seen').expect(200));
        const queue = await catalog.http
          .get('/v1/admin/product-change-requests?limit=50')
          .set(...bearer(admin))
          .expect(200);
        const newerId = requestOf(await edit('Unseen').expect(200));

        const approved = await decide(admin, listedId, 'approve').expect(409);
        const rejected = await decide(admin, listedId, 'reject').expect(409);
        const product = (
          await catalog.http
            .get(`/v1/admin/products/${id}`)
            .set(...bearer(admin))
            .expect(200)
        ).body as ProductBody;
        const requeued = await catalog.http
          .get('/v1/admin/product-change-requests?limit=50')
          .set(...bearer(admin))
          .expect(200);

        expect(
          (queue.body as Page<QueuedRequest>).items
            .filter((request) => request.productId === id)
            .map((request) => request.id),
        ).toEqual([listedId]);
        expect(approved.body).toMatchObject({
          code: 'PRODUCT_CHANGE_REQUEST_SUPERSEDED',
        });
        expect(errorCode(rejected.body)).toBe(
          'PRODUCT_CHANGE_REQUEST_SUPERSEDED',
        );
        expect(product.name.en).toBe('Naimi lamb');
        expect(product.changeRequest).toMatchObject({
          id: newerId,
          status: 'pending',
          content: { name: { en: 'Unseen' } },
        });
        // The queue lists pending requests only; the superseded one stays, for history.
        expect(
          (requeued.body as Page<QueuedRequest>).items
            .filter((request) => request.productId === id)
            .map((request) => request.id),
        ).toEqual([newerId]);
        expect(
          (
            await prisma.productChangeRequest.findMany({
              where: { productId: id },
              orderBy: { createdAt: 'asc' },
            })
          ).map((row) => [row.id, row.status]),
        ).toEqual([
          [listedId, 'superseded'],
          [newerId, 'pending'],
        ]);
      });

      it('applies exactly the content the approved request holds', async () => {
        const { id, admin, owner, options, live, requestOf } =
          await publishedWithEdit();
        const newImage = await catalog.image(owner, 'vendor');
        const exclusion = await catalog.listItem(admin, 'exclusion-items');
        const sent = catalog.body(options, [newImage, live.images[0].mediaId], {
          fulfilment: undefined,
          name: { ar: 'نعيمي بلدي', en: 'Local Naimi' },
          description: { ar: 'مذبوح اليوم', en: 'Slaughtered today' },
          sizes: [
            { approxWeightGrams: 4000, priceHalalas: 50000 },
            {
              id: live.sizes[0].id,
              approxWeightGrams: 9000,
              priceHalalas: 95000,
            },
          ],
          packagings: [{ packaging: 'bags', extraPriceHalalas: 0 }],
          exclusionItemIds: [exclusion],
        });
        const requestId = requestOf(
          await catalog.http
            .put(`/v1/vendor/products/${id}`)
            .set(...bearer(owner))
            .send(sent)
            .expect(200),
        );
        const request = (
          await catalog.http
            .get(`/v1/admin/products/${id}`)
            .set(...bearer(admin))
            .expect(200)
        ).body as { changeRequest: { content: Record<string, unknown> } };

        const approved = await decide(admin, requestId, 'approve').expect(200);

        expect(request.changeRequest.content).toMatchObject({
          name: { en: 'Local Naimi' },
          images: [{ mediaId: newImage }, { mediaId: live.images[0].mediaId }],
        });
        expect(approved.body).toMatchObject({
          name: { ar: 'نعيمي بلدي', en: 'Local Naimi' },
          description: { ar: 'مذبوح اليوم', en: 'Slaughtered today' },
          images: [{ mediaId: newImage }, { mediaId: live.images[0].mediaId }],
          sizes: [
            { approxWeightGrams: 4000, priceHalalas: 50000 },
            {
              id: live.sizes[0].id,
              approxWeightGrams: 9000,
              priceHalalas: 95000,
            },
          ],
          packagings: [{ packaging: 'bags', extraPriceHalalas: 0 }],
          exclusions: [{ id: exclusion }],
          minPriceHalalas: 50000,
        });
      });

      it('leaves one pending request after two vendor edits at the same moment', async () => {
        const { id, owner, edit } = await publishedWithEdit();

        const responses = await Promise.all([edit('Left'), edit('Right')]);
        const rows = await prisma.productChangeRequest.findMany({
          where: { productId: id },
        });
        const view = (
          await catalog.http
            .get(`/v1/vendor/products/${id}`)
            .set(...bearer(owner))
            .expect(200)
        ).body as ProductBody;

        expect(responses.map((res) => res.status)).toEqual([200, 200]);
        expect(rows.map((row) => row.status).sort()).toEqual([
          'pending',
          'superseded',
        ]);
        // The product view shows the pending request, whatever the creation times.
        expect(view.changeRequest).toMatchObject({
          id: rows.find((row) => row.status === 'pending')?.id,
          status: 'pending',
        });
      });

      it('refuses an approval that waited while a vendor edit superseded its request', async () => {
        const { id, admin, edit, requestOf } = await publishedWithEdit();
        const requestId = requestOf(await edit('First').expect(200));

        // The edit, then the approval, queue behind a lock on the product row; the
        // approval read its request as pending before it waited.
        const lock = await holdRowLock(prisma, 'products', id);
        const second = start(edit('Second'));
        let approval: Promise<Response>;
        try {
          await lock.waitForWaiters(1);
          approval = start(
            catalog.http
              .post(`/v1/admin/product-change-requests/${requestId}/approve`)
              .set(...bearer(admin)),
          );
          await lock.waitForWaiters(2);
        } finally {
          await lock.release();
        }
        const edited = await second;
        const approved = await approval;

        // Read again under the lock, the request is superseded: the dedicated code, not
        // a generic refusal.
        expect(edited.status).toBe(200);
        expect(approved.status).toBe(409);
        expect(errorCode(approved.body)).toBe(
          'PRODUCT_CHANGE_REQUEST_SUPERSEDED',
        );
        expect(
          (await prisma.product.findUnique({ where: { id } }))?.nameEn,
        ).toBe('Naimi lamb');
      });
    });

    it('rejects a change request with a reason; the live product is unchanged', async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.published(owner, admin, options);
      const live = (
        await catalog.http
          .get(`/v1/vendor/products/${id}`)
          .set(...bearer(owner))
          .expect(200)
      ).body as ProductBody;
      const edited = await catalog.http
        .put(`/v1/vendor/products/${id}`)
        .set(...bearer(owner))
        .send(
          catalog.body(options, [live.images[0].mediaId], {
            fulfilment: undefined,
            name: { ar: 'جديد', en: 'New' },
          }),
        )
        .expect(200);
      const requestId = (edited.body as ProductBody).changeRequest!.id;

      await catalog.http
        .post(`/v1/admin/product-change-requests/${requestId}/reject`)
        .set(...bearer(admin))
        .send({ reason: 'Keep the old name' })
        .expect(204);
      const after = await catalog.http
        .get(`/v1/vendor/products/${id}`)
        .set(...bearer(owner))
        .expect(200);
      const unknown = await catalog.http
        .post(`/v1/admin/product-change-requests/${randomUUID()}/reject`)
        .set(...bearer(admin))
        .send({ reason: 'r' })
        .expect(404);

      expect(after.body).toMatchObject({
        name: { en: 'Naimi lamb' },
        changeRequest: {
          status: 'rejected',
          rejectionReason: 'Keep the old name',
        },
      });
      expect(errorCode(unknown.body)).toBe('NOT_FOUND');
    });
  });

  describe("JAZLA's own products", () => {
    it('are created and published directly by an admin, and appear publicly', async () => {
      const admin = await vendors.admin();
      const options = await catalog.options(admin);
      const { vendor } = await app
        .get(CreatePlatformVendorUseCase, { strict: false })
        .execute();
      const image = await catalog.image(admin, 'admin');

      const created = await catalog.http
        .post('/v1/admin/products')
        .set(...bearer(admin))
        .send(catalog.body(options, [image]))
        .expect(201);
      const id = (created.body as ProductBody).id;
      catalog.rememberProduct(id);
      const published = await catalog.http
        .post(`/v1/admin/products/${id}/publish`)
        .set(...bearer(admin))
        .expect(200);
      const edited = await catalog.http
        .put(`/v1/admin/products/${id}`)
        .set(...bearer(admin))
        .send(
          catalog.body(options, [image], {
            fulfilment: undefined,
            name: { ar: 'نعيمي جزلة', en: 'JAZLA Naimi' },
            sizes: [
              {
                id: (published.body as ProductBody).sizes[0].id,
                approxWeightGrams: 8000,
                priceHalalas: 95000,
              },
            ],
          }),
        )
        .expect(200);
      const twice = await catalog.http
        .post(`/v1/admin/products/${id}/publish`)
        .set(...bearer(admin))
        .expect(409);
      const page = await catalog.http
        .get(`/v1/public/products/${id}`)
        .expect(200);

      expect(created.body).toMatchObject({
        vendorId: vendor.id,
        status: 'draft',
      });
      expect((published.body as ProductBody).status).toBe('published');
      expect(edited.body).toMatchObject({
        name: { en: 'JAZLA Naimi' },
        changeRequest: null,
      });
      expect(errorCode(twice.body)).toBe('PRODUCT_NOT_EDITABLE');
      expect(page.body).toMatchObject({
        id,
        vendor: { id: vendor.id, name: { en: 'JAZLA' } },
        name: { en: 'JAZLA Naimi' },
      });
      expect(
        (await prisma.auditLog.findMany({ where: { entityId: id } }))
          .map((entry) => entry.action)
          .sort(),
      ).toEqual(['catalog.product.published', 'catalog.product.updated']);
    });

    it("refuses an admin's write on a vendor's product as NOT_FOUND", async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.draft(owner, options);

      const publish = await catalog.http
        .post(`/v1/admin/products/${id}/publish`)
        .set(...bearer(admin))
        .expect(404);
      const availability = await catalog.http
        .patch(`/v1/admin/products/${id}/availability`)
        .set(...bearer(admin))
        .send({ isAvailable: false })
        .expect(404);

      expect(errorCode(publish.body)).toBe('NOT_FOUND');
      expect(errorCode(availability.body)).toBe('NOT_FOUND');
    });
  });

  describe('public browsing', () => {
    it('shows a published product with its options, and the active categories', async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.published(owner, admin, options);
      const inactive = await catalog.listItem(admin, 'categories');
      await catalog.http
        .patch(`/v1/admin/lists/categories/${inactive}`)
        .set(...bearer(admin))
        .send({ isActive: false })
        .expect(200);

      const page = await catalog.http
        .get(`/v1/public/products/${id}`)
        .expect(200);
      const categories = (
        (await catalog.http.get('/v1/public/categories').expect(200))
          .body as CategoryList
      ).items.map((item) => item.id);

      expect(page.body).toMatchObject({
        id,
        name: { ar: 'نعيمي', en: 'Naimi lamb' },
        category: { id: options.categoryId },
        meatType: { id: options.meatTypeId },
        fulfilment: 'both',
        isAvailable: true,
        minPriceHalalas: 95000,
        sizes: [
          {
            approxWeightGrams: 8000,
            priceHalalas: 95000,
            tag: { ar: 'يجزئ العقيقة', en: 'Enough for an aqiqah' },
            isAvailable: true,
          },
        ],
        cuttings: [
          {
            cuttingStyleId: options.cuttingStyleId,
            extraPriceHalalas: 1500,
          },
        ],
        packagings: [{ packaging: 'trays', extraPriceHalalas: 300 }],
        exclusions: [{ id: options.exclusionItemId }],
        incompatiblePairs: [],
      });
      const body = page.body as {
        sizes: { id: string }[];
        defaultSizeId: string;
        cuttings: { name: { ar: string } | null }[];
      };
      expect(body.cuttings[0]?.name?.ar).toEqual(expect.any(String));
      expect(body.defaultSizeId).toBe(body.sizes[0]?.id);
      expect(categories).toContain(options.categoryId);
      expect(categories).not.toContain(inactive);
    });

    it('returns the public categories in the order admins set; other lists take no order', async () => {
      const admin = await vendors.admin();
      const [first, second, third] = [
        await catalog.listItem(admin, 'categories'),
        await catalog.listItem(admin, 'categories'),
        await catalog.listItem(admin, 'categories'),
      ];
      const order = (id: string, sortOrder: unknown) =>
        catalog.http
          .patch(`/v1/admin/lists/categories/${id}`)
          .set(...bearer(admin))
          .send({ sortOrder });
      // High numbers: the categories of tests running beside this one stay at 0.
      const moved = await order(first, 90003).expect(200);
      await order(second, 90001).expect(200);
      await order(third, 90002).expect(200);
      const created = await catalog.http
        .post('/v1/admin/lists/meat-types')
        .set(...bearer(admin))
        .send({ name: { ar: 'حاشي', en: 'Camel' }, sortOrder: 1 })
        .expect(400);
      const negative = await order(first, -1).expect(400);

      const listed = (
        (await catalog.http.get('/v1/public/categories').expect(200))
          .body as CategoryList
      ).items;
      const mine = listed.filter((item) =>
        [first, second, third].includes(item.id),
      );

      expect(moved.body).toMatchObject({ id: first, sortOrder: 90003 });
      expect(mine.map((item) => item.id)).toEqual([second, third, first]);
      expect(listed.indexOf(mine[0])).toBeGreaterThan(
        listed.findIndex((item) => item.sortOrder === 0),
      );
      expect(created.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'sortOrder', constraints: ['isOrderedList'] }],
      });
      expect(negative.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'sortOrder' }],
      });
    });

    it('hides an unpublished product', async () => {
      const { owner, options, vendorId } = await setUp();
      const draft = await catalog.draft(owner, options);
      const underReview = await catalog.draft(owner, options);
      await catalog.http
        .post(`/v1/vendor/products/${underReview}/submit`)
        .set(...bearer(owner))
        .expect(200);

      expect(await publicIds(`vendorId=${vendorId}`)).toEqual([]);
      for (const id of [draft, underReview]) {
        await catalog.http.get(`/v1/public/products/${id}`).expect(404);
      }
    });

    it('leaves an unavailable product out of the list; its page shows it out of stock', async () => {
      const { owner, admin, options, vendorId } = await setUp();
      const id = await catalog.published(owner, admin, options);
      await catalog.http
        .patch(`/v1/vendor/products/${id}/availability`)
        .set(...bearer(owner))
        .send({ isAvailable: false })
        .expect(200);

      expect(await publicIds(`vendorId=${vendorId}`)).toEqual([]);
      expect(
        (await catalog.http.get(`/v1/public/products/${id}`).expect(200)).body,
      ).toMatchObject({ id, isAvailable: false });
    });

    it('shows a size switched off as unavailable and defaults to the next available one', async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.published(owner, admin, options, {
        sizes: [
          { approxWeightGrams: 8000, priceHalalas: 95000, tag: null },
          { approxWeightGrams: 12000, priceHalalas: 125000, tag: null },
        ],
      });
      const before = (
        await catalog.http.get(`/v1/public/products/${id}`).expect(200)
      ).body as { sizes: { id: string }[] };
      const [small, large] = before.sizes.map((size) => size.id);

      const switched = await catalog.http
        .patch(`/v1/vendor/products/${id}/availability`)
        .set(...bearer(owner))
        .send({
          isAvailable: true,
          sizes: [{ sizeId: small, isAvailable: false }],
        })
        .expect(200);
      const page = await catalog.http
        .get(`/v1/public/products/${id}`)
        .expect(200);
      const foreign = await catalog.http
        .patch(`/v1/vendor/products/${id}/availability`)
        .set(...bearer(owner))
        .send({
          isAvailable: true,
          sizes: [{ sizeId: randomUUID(), isAvailable: false }],
        })
        .expect(400);

      expect(switched.body).toMatchObject({
        sizes: [
          { id: small, isAvailable: false },
          { id: large, isAvailable: true },
        ],
      });
      expect(page.body).toMatchObject({
        isAvailable: true,
        defaultSizeId: large,
        sizes: [
          { id: small, isAvailable: false },
          { id: large, isAvailable: true },
        ],
      });
      expect(foreign.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [
          { field: 'sizes.0.sizeId', constraints: ['isSizeOfProduct'] },
        ],
      });
    });

    it('keeps a switched-off size off through an approved change request; a new size starts available', async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.published(owner, admin, options);
      const live = (
        await catalog.http
          .get(`/v1/vendor/products/${id}`)
          .set(...bearer(owner))
          .expect(200)
      ).body as ProductBody;
      const kept = live.sizes[0].id;
      await catalog.http
        .patch(`/v1/vendor/products/${id}/availability`)
        .set(...bearer(owner))
        .send({
          isAvailable: true,
          sizes: [{ sizeId: kept, isAvailable: false }],
        })
        .expect(200);

      const edited = await catalog.http
        .put(`/v1/vendor/products/${id}`)
        .set(...bearer(owner))
        .send(
          catalog.body(options, [live.images[0].mediaId], {
            fulfilment: undefined,
            sizes: [
              { id: kept, approxWeightGrams: 8000, priceHalalas: 95000 },
              { approxWeightGrams: 12000, priceHalalas: 125000 },
            ],
          }),
        )
        .expect(200);
      await catalog.http
        .post(
          `/v1/admin/product-change-requests/${(edited.body as ProductBody).changeRequest!.id}/approve`,
        )
        .set(...bearer(admin))
        .expect(200);
      const page = await catalog.http
        .get(`/v1/public/products/${id}`)
        .expect(200);

      const sizes = (
        page.body as { sizes: { id: string; isAvailable: boolean }[] }
      ).sizes;
      expect(sizes).toHaveLength(2);
      expect(sizes[0]).toMatchObject({ id: kept, isAvailable: false });
      expect(sizes[1]).toMatchObject({ isAvailable: true });
      expect(page.body).toMatchObject({ defaultSizeId: sizes[1]?.id });
    });

    it('lists the forbidden pairs among its options; publishing is not blocked by them', async () => {
      const { owner, admin, options } = await setUp();
      const rule = await catalog.http
        .post('/v1/admin/cutting-packaging-incompatibilities')
        .set(...bearer(admin))
        .send({ cuttingStyleId: options.cuttingStyleId, packaging: 'trays' })
        .expect(201);
      catalog.rememberRule((rule.body as { id: string }).id);
      const other = await catalog.http
        .post('/v1/admin/cutting-packaging-incompatibilities')
        .set(...bearer(admin))
        .send({ cuttingStyleId: options.cuttingStyleId, packaging: 'vacuum' })
        .expect(201);
      catalog.rememberRule((other.body as { id: string }).id);

      const id = await catalog.published(owner, admin, options);

      expect(
        (await catalog.http.get(`/v1/public/products/${id}`).expect(200)).body,
      ).toMatchObject({
        incompatiblePairs: [
          { cuttingStyleId: options.cuttingStyleId, packaging: 'trays' },
        ],
      });
    });

    it("hides a suspended vendor's products", async () => {
      const { owner, admin, options, vendorId } = await setUp();
      const id = await catalog.published(owner, admin, options);
      await catalog.http
        .post(`/v1/admin/vendors/${vendorId}/suspend`)
        .set(...bearer(admin))
        .send({ reason: 'r' })
        .expect(200);

      expect(await publicIds(`vendorId=${vendorId}`)).toEqual([]);
      await catalog.http.get(`/v1/public/products/${id}`).expect(404);
    });

    it("hides an inactive category's products", async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.published(owner, admin, options);
      await catalog.http
        .patch(`/v1/admin/lists/categories/${options.categoryId}`)
        .set(...bearer(admin))
        .send({ isActive: false })
        .expect(200);

      expect(await publicIds(`categoryId=${options.categoryId}`)).toEqual([]);
      await catalog.http.get(`/v1/public/products/${id}`).expect(404);
    });

    it('returns every item exactly once across pages, even with equal timestamps', async () => {
      const { owner, admin, options, vendorId } = await setUp();
      const ids: string[] = [];
      for (let n = 0; n < 5; n += 1) {
        ids.push(await catalog.published(owner, admin, options));
      }
      await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { createdAt: new Date('2026-11-16T09:00:00.000Z') },
      });

      const seen: string[] = [];
      let cursor: string | null = null;
      let pages = 0;
      do {
        const res = await catalog.http
          .get(
            `/v1/public/products?vendorId=${vendorId}&limit=2${cursor === null ? '' : `&cursor=${cursor}`}`,
          )
          .expect(200);
        const body = res.body as Page<Card>;
        seen.push(...body.items.map((card) => card.id));
        cursor = body.nextCursor;
        pages += 1;
      } while (cursor !== null);

      expect(pages).toBe(3);
      expect(seen).toHaveLength(5);
      expect([...seen].sort()).toEqual([...ids].sort());
      // Same timestamp: newest first falls back to the id, descending.
      expect(seen).toEqual([...ids].sort().reverse());
    });

    it('filters by category, vendor, meat type and price range', async () => {
      const a = await setUp('filter-a');
      const b = await setUp('filter-b');
      const cheap = await catalog.published(a.owner, a.admin, a.options, {
        sizes: [{ approxWeightGrams: 1000, priceHalalas: 10000 }],
      });
      const dear = await catalog.published(a.owner, a.admin, a.options, {
        meatTypeId: null,
        sizes: [{ approxWeightGrams: 1000, priceHalalas: 50000 }],
      });
      const other = await catalog.published(b.owner, b.admin, b.options);

      expect(
        (await publicIds(`categoryId=${a.options.categoryId}`)).sort(),
      ).toEqual([cheap, dear].sort());
      expect(await publicIds(`categoryId=${b.options.categoryId}`)).toEqual([
        other,
      ]);
      expect((await publicIds(`vendorId=${a.vendorId}`)).sort()).toEqual(
        [cheap, dear].sort(),
      );
      expect(await publicIds(`meatTypeId=${a.options.meatTypeId}`)).toEqual([
        cheap,
      ]);
      expect(
        await publicIds(`vendorId=${a.vendorId}&minPriceHalalas=10001`),
      ).toEqual([dear]);
      expect(
        await publicIds(`vendorId=${a.vendorId}&maxPriceHalalas=10000`),
      ).toEqual([cheap]);
      expect(
        await publicIds(
          `vendorId=${a.vendorId}&minPriceHalalas=10000&maxPriceHalalas=50000`,
        ),
      ).toHaveLength(2);
      const card = (
        await catalog.http
          .get(`/v1/public/products?vendorId=${b.vendorId}`)
          .expect(200)
      ).body as Page<Card>;
      expect(card.items[0]?.vendor).toMatchObject({ id: b.vendorId });
      expect(card.items[0]?.vendor.name).not.toBeNull();
    });

    describe('text search (q)', () => {
      /** A published product of the vendor named `ar` / `en`; returns its id. */
      const named = (
        ctx: Awaited<ReturnType<typeof setUp>>,
        ar: string,
        en: string,
      ) =>
        catalog.published(ctx.owner, ctx.admin, ctx.options, {
          name: { ar, en },
        });
      // Suites share one database: every search is limited to the test's own vendor.
      const search = (vendorId: string, q: string, extra = '') =>
        publicIds(`vendorId=${vendorId}&q=${encodeURIComponent(q)}${extra}`);

      it('ignores Arabic diacritics and tatweel, both ways', async () => {
        const ctx = await setUp('search-marks');
        const marked = await named(ctx, 'لَحْمُ نعيمي', 'Naimi meat');
        const plain = await named(ctx, 'كبدة طازجة', 'Fresh liver');
        const stretched = await named(ctx, 'كـبـاب', 'Kebab');

        expect(await search(ctx.vendorId, 'لحم نعيمي')).toEqual([marked]);
        expect(await search(ctx.vendorId, 'كَبِدَة')).toEqual([plain]);
        expect(await search(ctx.vendorId, 'كباب')).toEqual([stretched]);
      });

      it('reads أ إ آ as ا, ى as ي and ة as ه', async () => {
        const ctx = await setUp('search-letters');
        const ribs = await named(ctx, 'أضلاع مشوى', 'Grilled ribs');
        const liver = await named(ctx, 'كبده', 'Liver');
        const lamb = await named(ctx, 'لحم آدم إسلام', 'Lamb');

        expect(await search(ctx.vendorId, 'اضلاع مشوي')).toEqual([ribs]);
        expect(await search(ctx.vendorId, 'كبدة')).toEqual([liver]);
        expect(await search(ctx.vendorId, 'ادم اسلام')).toEqual([lamb]);
      });

      it('finds «نعيمي» spelled «نعيمى», and "naimi" in the English name', async () => {
        const ctx = await setUp('search-naimi');
        const naimi = await named(ctx, 'نعيمي', 'Naimi lamb');
        await named(ctx, 'حري', 'Harri lamb');

        expect(await search(ctx.vendorId, 'نعيمي')).toEqual([naimi]);
        expect(await search(ctx.vendorId, 'نعيمى')).toEqual([naimi]);
        expect(await search(ctx.vendorId, 'naimi')).toEqual([naimi]);
      });

      it('needs every word, in any order', async () => {
        const ctx = await setUp('search-words');
        const local = await named(ctx, 'نعيمي بلدي', 'Local Naimi');
        await named(ctx, 'نعيمي مستورد', 'Imported Naimi');

        expect(await search(ctx.vendorId, 'بلدي نعيمي')).toEqual([local]);
        expect(await search(ctx.vendorId, 'naimi   local')).toEqual([local]);
        expect(await search(ctx.vendorId, 'نعيمي حري')).toEqual([]);
      });

      it('reads ٱ as ا, both ways', async () => {
        const ctx = await setUp('search-wasla');
        const wasla = await named(ctx, 'ٱلنعيمي', 'The Naimi');
        const plain = await named(ctx, 'الحري', 'The Harri');

        expect(await search(ctx.vendorId, 'النعيمي')).toEqual([wasla]);
        expect(await search(ctx.vendorId, 'ٱلحري')).toEqual([plain]);
      });

      it('matches a store word only from its start: «لحم» is not every «ملحمة» product', async () => {
        const ctx = await setUp('search-store-start');
        const liver = await named(ctx, 'كبدة', 'Liver');
        const meat = await named(ctx, 'لحم مفروم', 'Minced meat');

        // The store «ملحمة النخبة» contains «لحم» inside its first word only.
        expect(await search(ctx.vendorId, 'لحم')).toEqual([meat]);
        expect(await search(ctx.vendorId, 'خبه')).toEqual([]);
        // Escaped: `%` cannot reach the middle of a store word.
        expect(await search(ctx.vendorId, '%خبه')).toEqual([]);
        expect((await search(ctx.vendorId, 'ملحمة')).sort()).toEqual(
          [liver, meat].sort(),
        );
        expect(await search(ctx.vendorId, 'butch liver')).toEqual([liver]);
      });

      it('matches the store name, and follows a renamed store', async () => {
        const ctx = await setUp('search-store');
        const id = await named(ctx, 'نعيمي', 'Naimi lamb');

        // The journey's store is «ملحمة النخبة» / "Al Nokhba Butchery".
        expect(await search(ctx.vendorId, 'النخبة')).toEqual([id]);
        expect(await search(ctx.vendorId, 'النخبة نعيمي')).toEqual([id]);
        expect(await search(ctx.vendorId, 'nokhba')).toEqual([id]);

        // No endpoint renames a store yet: the trigger is proved on the row.
        await prisma.vendor.update({
          where: { id: ctx.vendorId },
          data: { nameAr: 'ملحمة الريف', nameEn: 'Al Reef Butchery' },
        });

        expect(await search(ctx.vendorId, 'النخبة')).toEqual([]);
        expect(await search(ctx.vendorId, 'الريف نعيمي')).toEqual([id]);
      });

      it('ignores English case and combines with the category filter', async () => {
        const ctx = await setUp('search-case');
        const id = await named(ctx, 'ريش', 'Lamb RIBS Special');

        expect(await search(ctx.vendorId, 'ribs special')).toEqual([id]);
        expect(
          await search(
            ctx.vendorId,
            'Ribs',
            `&categoryId=${ctx.options.categoryId}`,
          ),
        ).toEqual([id]);
        expect(
          await search(ctx.vendorId, 'ribs', `&categoryId=${randomUUID()}`),
        ).toEqual([]);
        expect(await search(ctx.vendorId, 'goat')).toEqual([]);
      });

      it('pages through the matches', async () => {
        const ctx = await setUp('search-pages');
        const ids: string[] = [];
        for (let n = 0; n < 3; n += 1) {
          ids.push(await named(ctx, `خروف ${n}`, `Sheep ${n}`));
        }
        await named(ctx, 'بقر', 'Beef');

        const seen: string[] = [];
        let cursor: string | null = null;
        let pages = 0;
        do {
          const res = await catalog.http
            .get(
              `/v1/public/products?vendorId=${ctx.vendorId}&q=sheep&limit=2${cursor === null ? '' : `&cursor=${cursor}`}`,
            )
            .expect(200);
          const body = res.body as Page<Card>;
          seen.push(...body.items.map((card) => card.id));
          cursor = body.nextCursor;
          pages += 1;
        } while (cursor !== null);

        expect(pages).toBe(2);
        expect([...seen].sort()).toEqual([...ids].sort());
      });

      it('matches % and _ literally', async () => {
        const ctx = await setUp('search-wildcards');
        const percent = await named(ctx, 'عرض', '50% off');
        await named(ctx, 'عرض اخر', '500 off');
        const underscore = await named(ctx, 'قطع', 'cut_a');
        await named(ctx, 'قطع اخرى', 'cutxa');

        expect(await search(ctx.vendorId, '50%')).toEqual([percent]);
        expect(await search(ctx.vendorId, 'cut_a')).toEqual([underscore]);
        expect(await search(ctx.vendorId, 'off 50%')).toEqual([percent]);
      });

      it('answers an empty page for a q of only diacritics and tatweel', async () => {
        const ctx = await setUp('search-marks-only');
        await named(ctx, 'لَحْمُ غنم', 'Lamb meat');

        // Valid length, but nothing is left once normalised: no product matches it.
        const res = await catalog.http
          .get(`/v1/public/products?q=${encodeURIComponent('ًـٌ')}`)
          .expect(200);

        expect(res.body).toEqual({ items: [], nextCursor: null });
      });

      it('answers an empty page when no word of two letters or more is left', async () => {
        const ctx = await setUp('search-short-words');
        await named(ctx, 'لحم غنم', 'Lamb meat');

        expect(await search(ctx.vendorId, 'a b')).toEqual([]);
        expect(await search(ctx.vendorId, 'ًـ ٌ')).toEqual([]);
        expect(await search(ctx.vendorId, 'غنم ل')).toHaveLength(1);
      });

      it('refuses a q shorter than 2 or longer than 100 characters', async () => {
        const short = await catalog.http
          .get(`/v1/public/products?q=${encodeURIComponent(' a ')}`)
          .expect(400);
        const long = await catalog.http
          .get(`/v1/public/products?q=${'a'.repeat(101)}`)
          .expect(400);

        expect(short.body).toMatchObject({ details: [{ field: 'q' }] });
        expect(long.body).toMatchObject({ details: [{ field: 'q' }] });
      });
    });

    it('refuses invalid filters, a foreign cursor and a malformed id', async () => {
      const badPrice = await catalog.http
        .get('/v1/public/products?minPriceHalalas=cheap')
        .expect(400);
      const badCategory = await catalog.http
        .get('/v1/public/products?categoryId=nope')
        .expect(400);
      const badCursor = await catalog.http
        .get('/v1/public/products?cursor=not-ours')
        .expect(400);
      const badId = await catalog.http
        .get('/v1/public/products/nope')
        .expect(400);
      const random = await catalog.http
        .get(`/v1/public/products/${randomUUID()}`)
        .expect(404);

      expect(badPrice.body).toMatchObject({
        details: [{ field: 'minPriceHalalas' }],
      });
      expect(badCategory.body).toMatchObject({
        details: [{ field: 'categoryId' }],
      });
      expect(badCursor.body).toMatchObject({ details: [{ field: 'cursor' }] });
      expect(badId.body).toMatchObject({ details: [{ field: 'id' }] });
      expect(errorCode(random.body)).toBe('NOT_FOUND');
    });
  });

  describe('writers to one product at the same moment', () => {
    const stored = async (id: string) => ({
      prices: (
        await prisma.productSize.findMany({
          where: { productId: id },
          orderBy: { position: 'asc' },
        })
      ).map((size) => size.priceHalalas),
      minPrice: (await prisma.product.findUnique({ where: { id } }))
        ?.minPriceHalalas,
    });

    const vendorProduct = async (owner: TestUser, id: string) =>
      (
        await catalog.http
          .get(`/v1/vendor/products/${id}`)
          .set(...bearer(owner))
          .expect(200)
      ).body as ProductBody;

    it('keeps the real lowest price after two price edits on different sizes', async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.published(owner, admin, options, {
        sizes: [
          { approxWeightGrams: 4000, priceHalalas: 50000 },
          { approxWeightGrams: 8000, priceHalalas: 60000 },
        ],
      });
      const [small, large] = (await vendorProduct(owner, id)).sizes;
      const price = (sizeId: string, priceHalalas: number) =>
        start(
          catalog.http
            .patch(`/v1/vendor/products/${id}/prices`)
            .set(...bearer(owner))
            .send({ sizes: [{ sizeId, priceHalalas }] }),
        );

      // Both edits queue behind a lock on the product row, then go on together.
      const lock = await holdRowLock(prisma, 'products', id);
      const edits = [price(small.id, 70000), price(large.id, 65000)];
      try {
        await lock.waitForWaiters(2);
      } finally {
        await lock.release();
      }
      const responses = await Promise.all(edits);

      expect(responses.map((res) => res.status)).toEqual([200, 200]);
      // Each edit read the other's size before it committed: without the product lock
      // the stored lowest price is 60000 or 50000, from one edit's stale view.
      expect(await stored(id)).toEqual({
        prices: [70000, 65000],
        minPrice: 65000,
      });
    });

    it('chains the audit entries of two price edits of one packaging sent at once', async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.published(owner, admin, options);
      const price = (extraPriceHalalas: number) =>
        start(
          catalog.http
            .patch(`/v1/vendor/products/${id}/prices`)
            .set(...bearer(owner))
            .send({ packagings: [{ packaging: 'trays', extraPriceHalalas }] }),
        );

      // Both edits queue behind a lock on the product row, then go on together.
      const lock = await holdRowLock(prisma, 'products', id);
      const edits = [price(700), price(800)];
      try {
        await lock.waitForWaiters(2);
      } finally {
        await lock.release();
      }
      const responses = await Promise.all(edits);

      expect(responses.map((res) => res.status)).toEqual([200, 200]);
      const entries = (
        await prisma.auditLog.findMany({
          where: { entityId: id, action: 'catalog.product.price_changed' },
        })
      ).map(
        (entry) =>
          entry.metadata as { previousHalalas: number; newHalalas: number },
      );
      // With the product lock the second edit reads the first one's price, so the previous
      // prices chain: one entry from the original 300, the other from the first edit's new
      // price. Without the lock both edits read 300 and both entries record it.
      expect(entries).toHaveLength(2);
      const first = entries.find((entry) => entry.previousHalalas === 300);
      expect(first).toBeDefined();
      const second = entries.find((entry) => entry !== first);
      expect(second?.previousHalalas).toBe(first?.newHalalas);
    });

    /** A vendor's pending change request on `id`, renaming it; returns its id. */
    const requestChange = async (
      owner: TestUser,
      options: CatalogOptions,
      live: ProductBody,
      sizes: Record<string, unknown>[],
    ): Promise<string> => {
      const requested = await catalog.http
        .put(`/v1/vendor/products/${live.id}`)
        .set(...bearer(owner))
        .send(
          catalog.body(options, [live.images[0].mediaId], {
            fulfilment: undefined,
            name: { ar: 'نعيمي بلدي', en: 'Local Naimi' },
            sizes,
          }),
        )
        .expect(200);
      return (requested.body as ProductBody).changeRequest!.id;
    };

    it('keeps the prices of a price edit made after a change request when it is approved', async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.published(owner, admin, options);
      const live = await vendorProduct(owner, id);
      const sizeId = live.sizes[0].id;
      // The request carries the prices of its time: the size at 95000, the cutting at
      // 1500, the trays packaging at 300.
      const requestId = await requestChange(owner, options, live, [
        { id: sizeId, approxWeightGrams: 8000, priceHalalas: 95000 },
      ]);

      await catalog.http
        .patch(`/v1/vendor/products/${id}/prices`)
        .set(...bearer(owner))
        .send({
          sizes: [{ sizeId, priceHalalas: 90000 }],
          cuttings: [
            { cuttingStyleId: options.cuttingStyleId, extraPriceHalalas: 0 },
          ],
          packagings: [{ packaging: 'trays', extraPriceHalalas: 800 }],
        })
        .expect(200);
      await catalog.http
        .post(`/v1/admin/product-change-requests/${requestId}/approve`)
        .set(...bearer(admin))
        .expect(200);

      // One request after the other, no lock involved: only the repository rule that a
      // kept size, cutting or packaging keeps its stored price protects the new prices
      // here (saveContent never writes a kept option's price).
      expect(await stored(id)).toEqual({ prices: [90000], minPrice: 90000 });
      expect(
        (
          await prisma.productCutting.findMany({ where: { productId: id } })
        ).map((cutting) => cutting.extraPriceHalalas),
      ).toEqual([0]);
      expect(
        (
          await prisma.productPackagingOption.findMany({
            where: { productId: id },
          })
        ).map((option) => [option.packaging, option.extraPriceHalalas]),
      ).toEqual([['trays', 800]]);
      expect((await vendorProduct(owner, id)).name.en).toBe('Local Naimi');
    });

    it('makes a price edit sent while an approval runs wait for it', async () => {
      const { owner, admin, options } = await setUp();
      const id = await catalog.published(owner, admin, options);
      const live = await vendorProduct(owner, id);
      const sizeId = live.sizes[0].id;
      // The approval adds a new, cheaper size: 80000.
      const requestId = await requestChange(owner, options, live, [
        { id: sizeId, approxWeightGrams: 8000, priceHalalas: 95000 },
        { approxWeightGrams: 4000, priceHalalas: 80000 },
      ]);

      // The approval stops at its decision (the request row is locked); the price edit
      // starts while it waits.
      const lock = await holdRowLock(
        prisma,
        'product_change_requests',
        requestId,
      );
      const approval = start(
        catalog.http
          .post(`/v1/admin/product-change-requests/${requestId}/approve`)
          .set(...bearer(admin)),
      );
      let priceEdit: Promise<Response>;
      let priced = false;
      try {
        await lock.waitForWaiters(1);
        priceEdit = start(
          catalog.http
            .patch(`/v1/vendor/products/${id}/prices`)
            .set(...bearer(owner))
            .send({ sizes: [{ sizeId, priceHalalas: 90000 }] }),
        ).then((res) => {
          priced = true;
          return res;
        });
        // With the product lock the price edit waits behind the approval; without it,
        // it commits now, before the approval writes.
        await lock.waitForWaiters(2, () => priced);
      } finally {
        await lock.release();
      }
      const approved = await approval;
      const priceResponse = await priceEdit;

      // What this proves: the product lock makes the price edit run after the approval,
      // on the approved product, so its answer already has the new size and the lowest
      // price 80000. Without the lock the price edit answers first (one size, 90000).
      // The stored result is right either way, thanks to the kept-price rule and the
      // lowest price worked out from stored rows; no order of these two requests that
      // stores a wrong price without the lock alone can be forced from a test, since
      // both write the same size rows and PostgreSQL would end one of them as a
      // deadlock (retried). The stored lowest price under concurrent writers is proven
      // by the two price edits above.
      expect(approved.status).toBe(200);
      expect(priceResponse.status).toBe(200);
      expect(priceResponse.body).toMatchObject({
        minPriceHalalas: 80000,
        sizes: [{ id: sizeId, priceHalalas: 90000 }, { priceHalalas: 80000 }],
      });
      expect(await stored(id)).toEqual({
        prices: [90000, 80000],
        minPrice: 80000,
      });
    });
  });

  describe("a vendor's product form pickers", () => {
    type NamedList = {
      items: { id: string; name: { ar: string; en: string } }[];
    };
    type RuleList = {
      items: {
        cuttingStyle: { id: string; name: { en: string } };
        packaging: string;
      }[];
    };

    it('lists only active entries, in both languages; categories are not a vendor list', async () => {
      const { owner, admin, options } = await setUp();
      const inactive = await catalog.listItem(admin, 'cutting-styles');
      await catalog.http
        .patch(`/v1/admin/lists/cutting-styles/${inactive}`)
        .set(...bearer(admin))
        .send({ isActive: false })
        .expect(200);

      const cuts = (
        await catalog.http
          .get('/v1/vendor/lists/cutting-styles')
          .set(...bearer(owner))
          .expect(200)
      ).body as NamedList;
      const meatTypes = (
        await catalog.http
          .get('/v1/vendor/lists/meat-types')
          .set(...bearer(owner))
          .expect(200)
      ).body as NamedList;
      const exclusions = (
        await catalog.http
          .get('/v1/vendor/lists/exclusion-items')
          .set(...bearer(owner))
          .expect(200)
      ).body as NamedList;
      const categories = await catalog.http
        .get('/v1/vendor/lists/categories')
        .set(...bearer(owner))
        .expect(400);

      const ids = (list: NamedList) => list.items.map((item) => item.id);
      const cut = cuts.items.find((item) => item.id === options.cuttingStyleId);
      expect(cut?.name.ar).toMatch(/^عنصر \d+$/);
      expect(cut?.name.en).toMatch(/^Item \d+$/);
      expect(ids(cuts)).not.toContain(inactive);
      expect(ids(meatTypes)).toContain(options.meatTypeId);
      expect(ids(exclusions)).toContain(options.exclusionItemId);
      expect(errorCode(categories.body)).toBe('VALIDATION_FAILED');
    });

    it('lists the rules of active cutting styles with their names', async () => {
      const { owner, admin, options } = await setUp();
      const inactive = await catalog.listItem(admin, 'cutting-styles');
      for (const [cuttingStyleId, packaging] of [
        [options.cuttingStyleId, 'vacuum'],
        [inactive, 'bags'],
      ]) {
        const rule = await catalog.http
          .post('/v1/admin/cutting-packaging-incompatibilities')
          .set(...bearer(admin))
          .send({ cuttingStyleId, packaging })
          .expect(201);
        catalog.rememberRule((rule.body as { id: string }).id);
      }
      await catalog.http
        .patch(`/v1/admin/lists/cutting-styles/${inactive}`)
        .set(...bearer(admin))
        .send({ isActive: false })
        .expect(200);

      const rules = (
        (
          await catalog.http
            .get('/v1/vendor/cutting-packaging-incompatibilities')
            .set(...bearer(owner))
            .expect(200)
        ).body as RuleList
      ).items;

      const rule = rules.find(
        (item) => item.cuttingStyle.id === options.cuttingStyleId,
      );
      expect(rule?.packaging).toBe('vacuum');
      expect(rule?.cuttingStyle.name.en).toMatch(/^Item \d+$/);
      expect(rules.map((rule) => rule.cuttingStyle.id)).not.toContain(inactive);
    });
  });

  describe('authentication', () => {
    const id = randomUUID();
    it.each([
      ['post', '/v1/vendor/products'],
      ['get', '/v1/vendor/products'],
      ['get', `/v1/vendor/products/${id}`],
      ['put', `/v1/vendor/products/${id}`],
      ['post', `/v1/vendor/products/${id}/submit`],
      ['patch', `/v1/vendor/products/${id}/availability`],
      ['patch', `/v1/vendor/products/${id}/fulfilment`],
      ['patch', `/v1/vendor/products/${id}/prices`],
      ['get', '/v1/vendor/lists/cutting-styles'],
      ['get', '/v1/vendor/cutting-packaging-incompatibilities'],
    ] as const)(
      '%s %s: 401 without a token, 403 with a customer token',
      async (method, path) => {
        const customer = await vendors.customer();

        const none = await catalog.http[method](path).expect(401);
        const wrong = await catalog.http[method](path)
          .set(...bearer(customer))
          .expect(403);

        expect(errorCode(none.body)).toBe('UNAUTHORIZED');
        expect(errorCode(wrong.body)).toBe('FORBIDDEN');
      },
    );

    it.each([
      ['post', '/v1/admin/lists/categories'],
      ['get', '/v1/admin/lists/categories'],
      ['patch', `/v1/admin/lists/categories/${id}`],
      ['post', '/v1/admin/cutting-packaging-incompatibilities'],
      ['get', '/v1/admin/cutting-packaging-incompatibilities'],
      ['delete', `/v1/admin/cutting-packaging-incompatibilities/${id}`],
      ['get', '/v1/admin/products'],
      ['get', `/v1/admin/products/${id}`],
      ['post', `/v1/admin/products/${id}/approve`],
      ['post', `/v1/admin/products/${id}/reject`],
      ['get', '/v1/admin/product-change-requests'],
      ['post', `/v1/admin/product-change-requests/${id}/approve`],
      ['post', `/v1/admin/product-change-requests/${id}/reject`],
      ['post', '/v1/admin/products'],
      ['put', `/v1/admin/products/${id}`],
      ['post', `/v1/admin/products/${id}/publish`],
      ['patch', `/v1/admin/products/${id}/availability`],
      ['patch', `/v1/admin/products/${id}/fulfilment`],
      ['patch', `/v1/admin/products/${id}/prices`],
    ] as const)(
      '%s %s: 401 without a token, 403 with a customer token',
      async (method, path) => {
        const customer = await vendors.customer();

        const none = await catalog.http[method](path).expect(401);
        const wrong = await catalog.http[method](path)
          .set(...bearer(customer))
          .expect(403);

        expect(errorCode(none.body)).toBe('UNAUTHORIZED');
        expect(errorCode(wrong.body)).toBe('FORBIDDEN');
      },
    );

    it('serves the public routes without a token', async () => {
      await catalog.http.get('/v1/public/categories').expect(200);
      await catalog.http.get('/v1/public/products').expect(200);
    });
  });
});
