import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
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
import { VendorJourney, type TestUser } from './support/vendor-journey';

type DishBody = {
  id: string;
  name: { ar: string; en: string };
  servesPeople: number;
  costHalalas: number;
  isActive: boolean;
  kitchensCount: number;
};
type ProductBody = {
  id: string;
  orderType: string;
  dishId: string | null;
  dish: { id: string; name: { ar: string; en: string } } | null;
  fulfilment: string;
  isAvailable: boolean;
  servesPeople: number | null;
  cookReadyDate: string | null;
  readyInMinutes: number | null;
  cookOptions: { dishId: string; extraPriceHalalas: number }[];
  cookAvailability: { earliestDate: string } | null;
};
type Page<T> = { items: T[]; nextCursor: string | null };

const errorCode = (body: unknown): string => (body as ErrorResponseBody).code;

/**
 * The catalog's kitchens side end to end (KIT-API-1, kitchens contract §5.1, §5.4,
 * §5.5): admin dishes (paging by name, DISH_NAME_TAKEN, the `kitchens` area), a product's
 * order type through admin create and edit, a vendor's `cooked` refused, cook options
 * (the action answers what the next read gives), the public filters and dish chips, and
 * the flag off: cooked products hidden, the routes FEATURE_DISABLED. The `kitchens` flag
 * is on the shared settings row, so the suite runs in the serial phase and puts it back.
 * Public answers are cached for 30 seconds, so each phase asks a query of its own.
 */
describe('Catalog kitchens (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let admin: TestUser;
  let owner: TestUser;
  let options: CatalogOptions;
  let image: string;
  let savedFeatures: unknown = {};
  const tag = randomUUID().slice(0, 8);
  const dishIds: string[] = [];
  const kitchenIds: string[] = [];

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
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    await setFlag(true);
    // Saving an Adha product needs the `adha` flag (#131); restored in afterAll.
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = jsonb_set("features", '{adha}', 'true'::jsonb)
      WHERE "singleton"`;
    await app.get(CreatePlatformVendorUseCase, { strict: false }).execute();
    const vendor = await vendors.approvedVendor('catalog-kitchens');
    admin = vendor.admin;
    owner = vendor.owner;
    options = await catalog.options(admin);
    image = await catalog.image(admin, 'admin');
  });

  afterAll(async () => {
    if (app === undefined) return;
    await catalog.cleanUp();
    await prisma.kitchen.deleteMany({ where: { id: { in: kitchenIds } } });
    await prisma.auditLog.deleteMany({ where: { entityId: { in: dishIds } } });
    await prisma.dish.deleteMany({ where: { id: { in: dishIds } } });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await vendors.cleanUp();
    await app.close();
  });

  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = jsonb_set("features", '{kitchens}', ${on ? 'true' : 'false'}::jsonb)
    WHERE "singleton"`;
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const http = () => catalog.http;

  async function dish(name: string, servesPeople = 4): Promise<DishBody> {
    const res = await http()
      .post('/v1/admin/dishes')
      .set('Authorization', as(admin))
      .send({
        name: { ar: `${name} ${tag}`, en: `${name} ${tag}` },
        servesPeople,
        costHalalas: 9000,
      })
      .expect(201);
    const body = res.body as DishBody;
    dishIds.push(body.id);
    return body;
  }

  /** An active kitchen cooking these dishes (straight to the tables: kitchens are another module's). */
  async function kitchenCooking(...dishes: string[]): Promise<void> {
    const kitchen = await prisma.kitchen.create({
      data: {
        nameAr: `مطبخ ${tag} ${kitchenIds.length}`,
        nameEn: `Kitchen ${tag} ${kitchenIds.length}`,
        city: 'الرياض',
        address: 'حي الملقا، الرياض',
        latitude: 24.7136,
        longitude: 46.6753,
        dailyCapacity: 50,
        dishes: { create: dishes.map((dishId) => ({ dishId })) },
      },
    });
    kitchenIds.push(kitchen.id);
  }

  /** A published JAZLA product with `overrides` (delivered only when cooked); returns its answer. */
  async function platformProduct(
    overrides: Record<string, unknown> = {},
  ): Promise<ProductBody> {
    const delivery =
      overrides.orderType === 'cooked' ? { fulfilment: 'delivery' } : {};
    const created = await http()
      .post('/v1/admin/products')
      .set('Authorization', as(admin))
      .send(catalog.body(options, [image], { ...delivery, ...overrides }))
      .expect(201);
    const id = (created.body as ProductBody).id;
    catalog.rememberProduct(id);
    const published = await http()
      .post(`/v1/admin/products/${id}/publish`)
      .set('Authorization', as(admin))
      .expect(200);
    return published.body as ProductBody;
  }

  async function publicCards(
    query: Record<string, string | number>,
  ): Promise<ProductBody[]> {
    const res = await http()
      .get('/v1/public/products')
      .query(query)
      .expect(200);
    return (res.body as Page<ProductBody>).items;
  }

  describe('admin dishes', () => {
    it('adds, reads, edits and lists dishes by name, with kitchen counts', async () => {
      const mandi = await dish('مندي');
      const kabsa = await dish('كبسة', 6);
      expect(mandi).toMatchObject({
        servesPeople: 4,
        costHalalas: 9000,
        isActive: true,
        kitchensCount: 0,
      });
      await kitchenCooking(mandi.id);

      const read = await http()
        .get(`/v1/admin/dishes/${mandi.id}`)
        .set('Authorization', as(admin))
        .expect(200);
      expect((read.body as DishBody).kitchensCount).toBe(1);

      const edited = await http()
        .patch(`/v1/admin/dishes/${kabsa.id}`)
        .set('Authorization', as(admin))
        .send({ isActive: false, costHalalas: 9500 })
        .expect(200);
      expect(edited.body).toMatchObject({
        id: kabsa.id,
        servesPeople: 6,
        costHalalas: 9500,
        isActive: false,
      });
      const again = await http()
        .get(`/v1/admin/dishes/${kabsa.id}`)
        .set('Authorization', as(admin))
        .expect(200);
      expect(again.body).toEqual(edited.body);

      // Page by page, by Arabic name: كبسة before مندي.
      const seen: string[] = [];
      let cursor: string | null = null;
      do {
        const res = await http()
          .get('/v1/admin/dishes')
          .query({ limit: 1, ...(cursor === null ? {} : { cursor }) })
          .set('Authorization', as(admin))
          .expect(200);
        const page = res.body as Page<DishBody>;
        seen.push(...page.items.map((item) => item.id));
        cursor = page.nextCursor;
      } while (cursor !== null && seen.length < 500);
      expect(seen.filter((id) => id === kabsa.id || id === mandi.id)).toEqual([
        kabsa.id,
        mandi.id,
      ]);
      const inactive = await http()
        .get('/v1/admin/dishes')
        .query({ isActive: 'false', limit: 50 })
        .set('Authorization', as(admin))
        .expect(200);
      const inactiveIds = (inactive.body as Page<DishBody>).items.map(
        (item) => item.id,
      );
      expect(inactiveIds).toContain(kabsa.id);
      expect(inactiveIds).not.toContain(mandi.id);

      const audited = await prisma.auditLog.findMany({
        where: { entityId: { in: [mandi.id, kabsa.id] } },
        select: { action: true, entity: true },
      });
      expect(audited).toEqual(
        expect.arrayContaining([
          { action: 'catalog.dish.created', entity: 'dish' },
          { action: 'catalog.dish.updated', entity: 'dish' },
        ]),
      );
    });

    it('refuses a name another dish has (letter case ignored), bad input and an unknown dish', async () => {
      const first = await dish('Madhbi');
      const taken = await http()
        .post('/v1/admin/dishes')
        .set('Authorization', as(admin))
        .send({
          name: { ar: `آخر ${tag}`, en: first.name.en.toUpperCase() },
          servesPeople: 4,
          costHalalas: 0,
        })
        .expect(409);
      expect(taken.body).toMatchObject({
        code: 'DISH_NAME_TAKEN',
        details: { field: 'en' },
      });
      const other = await dish('Mathloutha');
      const renamed = await http()
        .patch(`/v1/admin/dishes/${other.id}`)
        .set('Authorization', as(admin))
        .send({ name: { ar: first.name.ar, en: `New ${tag}` } })
        .expect(409);
      expect(renamed.body).toMatchObject({
        code: 'DISH_NAME_TAKEN',
        details: { field: 'ar' },
      });

      for (const body of [
        { name: { ar: 'م', en: 'Ok name' }, servesPeople: 4, costHalalas: 0 },
        { name: { ar: 'مقبول', en: 'Ok' }, servesPeople: 0, costHalalas: 0 },
        { name: { ar: 'مقبول', en: 'Ok' }, servesPeople: 4, costHalalas: -1 },
        {
          name: { ar: 'مقبول', en: 'Ok' },
          servesPeople: 4,
          costHalalas: 10_000_001,
        },
      ]) {
        const res = await http()
          .post('/v1/admin/dishes')
          .set('Authorization', as(admin))
          .send(body)
          .expect(400);
        expect(errorCode(res.body)).toBe('VALIDATION_FAILED');
      }
      const missing = await http()
        .patch(`/v1/admin/dishes/${randomUUID()}`)
        .set('Authorization', as(admin))
        .send({ isActive: false })
        .expect(404);
      expect(errorCode(missing.body)).toBe('NOT_FOUND');
    });

    it('reads with the catalog or kitchens area, writes with kitchens only: PERMISSION_DENIED otherwise, UNAUTHORIZED without a token', async () => {
      const seen = await dish('Kabsa read');
      const role = await prisma.staffRole.create({
        data: {
          nameAr: `دور ${tag}`,
          nameEn: `Role ${tag}`,
          permissions: ['catalog'],
        },
      });
      try {
        const phone = vendors.phone('catalog-kitchens-staff');
        const user = await vendors.signIn(phone, 'customer');
        await prisma.userAccess.create({
          data: { userId: user.userId, audience: 'admin' },
        });
        await prisma.staffMember.create({
          data: { userId: user.userId, name: `Staff ${tag}`, roleId: role.id },
        });
        const staff = await vendors.signIn(phone, 'admin');

        // The product form picks a cooked product's dish with only `catalog`.
        await http()
          .get('/v1/admin/dishes')
          .set('Authorization', as(staff))
          .expect(200);
        const read = await http()
          .get(`/v1/admin/dishes/${seen.id}`)
          .set('Authorization', as(staff))
          .expect(200);
        expect(read.body).toMatchObject({ id: seen.id });
        const refused = await http()
          .post('/v1/admin/dishes')
          .set('Authorization', as(staff))
          .send({
            name: { ar: `ممنوع ${tag}`, en: `Refused ${tag}` },
            servesPeople: 4,
            costHalalas: 0,
          })
          .expect(403);
        expect(refused.body).toMatchObject({
          code: 'PERMISSION_DENIED',
          details: { permission: 'kitchens' },
        });
        const refusedEdit = await http()
          .patch(`/v1/admin/dishes/${seen.id}`)
          .set('Authorization', as(staff))
          .send({ isActive: false })
          .expect(403);
        expect(errorCode(refusedEdit.body)).toBe('PERMISSION_DENIED');
        await prisma.staffRole.update({
          where: { id: role.id },
          data: { permissions: ['orders'] },
        });
        const neither = await http()
          .get('/v1/admin/dishes')
          .set('Authorization', as(staff))
          .expect(403);
        expect(neither.body).toMatchObject({
          code: 'PERMISSION_DENIED',
          details: { permission: 'catalog' },
        });
        await prisma.staffMember.deleteMany({ where: { userId: user.userId } });
      } finally {
        await prisma.staffRole.delete({ where: { id: role.id } });
      }
      await http().get('/v1/admin/dishes').expect(401);
    });
  });

  describe('product order type and cook options', () => {
    it('round-trips a cooked JAZLA product through admin create and edit', async () => {
      const mandi = await dish('مندي مطبوخ');
      for (const fulfilment of ['pickup', 'both']) {
        const refused = await http()
          .post('/v1/admin/products')
          .set('Authorization', as(admin))
          .send(
            catalog.body(options, [image], {
              orderType: 'cooked',
              dishId: mandi.id,
              fulfilment,
            }),
          )
          .expect(400);
        expect(refused.body).toMatchObject({
          code: 'VALIDATION_FAILED',
          details: [
            { field: 'fulfilment', constraints: ['isDeliveryForCooked'] },
          ],
        });
      }
      const created = await http()
        .post('/v1/admin/products')
        .set('Authorization', as(admin))
        .send(
          catalog.body(options, [image], {
            orderType: 'cooked',
            dishId: mandi.id,
            fulfilment: 'delivery',
          }),
        )
        .expect(201);
      const product = created.body as ProductBody;
      catalog.rememberProduct(product.id);
      expect(product).toMatchObject({
        orderType: 'cooked',
        dishId: mandi.id,
        dish: { id: mandi.id, name: mandi.name },
        fulfilment: 'delivery',
      });
      const read = await http()
        .get(`/v1/admin/products/${product.id}`)
        .set('Authorization', as(admin))
        .expect(200);
      expect(read.body).toEqual(created.body);

      // An older dashboard sends neither field: the product stays cooked, with its dish.
      const kept = await http()
        .put(`/v1/admin/products/${product.id}`)
        .set('Authorization', as(admin))
        .send(
          catalog.body(options, [image], {
            fulfilment: undefined,
            name: { ar: 'مندي جديد', en: 'New mandi' },
          }),
        )
        .expect(200);
      expect(kept.body).toMatchObject({
        orderType: 'cooked',
        dishId: mandi.id,
        name: { en: 'New mandi' },
      });
      for (const fulfilment of ['pickup', 'both']) {
        const res = await http()
          .patch(`/v1/admin/products/${product.id}/fulfilment`)
          .set('Authorization', as(admin))
          .send({ fulfilment })
          .expect(400);
        expect(res.body).toMatchObject({
          code: 'VALIDATION_FAILED',
          details: [
            { field: 'fulfilment', constraints: ['isDeliveryForCooked'] },
          ],
        });
      }

      const edited = await http()
        .put(`/v1/admin/products/${product.id}`)
        .set('Authorization', as(admin))
        .send(
          catalog.body(options, [image], {
            fulfilment: undefined,
            orderType: 'adha',
          }),
        )
        .expect(200);
      expect(edited.body).toMatchObject({
        orderType: 'adha',
        dishId: null,
        dish: null,
      });

      for (const [body, constraint] of [
        [{ orderType: 'cooked' }, 'isRequiredForCooked'],
        [{ dishId: mandi.id }, 'isOnlyForCooked'],
      ] as const) {
        const res = await http()
          .put(`/v1/admin/products/${product.id}`)
          .set('Authorization', as(admin))
          .send(
            catalog.body(options, [image], { fulfilment: undefined, ...body }),
          )
          .expect(400);
        expect(res.body).toMatchObject({
          code: 'VALIDATION_FAILED',
          details: [{ field: 'dishId', constraints: [constraint] }],
        });
      }
      const unknown = await http()
        .put(`/v1/admin/products/${product.id}`)
        .set('Authorization', as(admin))
        .send(
          catalog.body(options, [image], {
            fulfilment: undefined,
            orderType: 'cooked',
            dishId: randomUUID(),
          }),
        )
        .expect(404);
      expect(unknown.body).toMatchObject({
        code: 'NOT_FOUND',
        details: { field: 'dishId' },
      });
      const unknownOnCreate = await http()
        .post('/v1/admin/products')
        .set('Authorization', as(admin))
        .send(
          catalog.body(options, [image], {
            orderType: 'cooked',
            dishId: randomUUID(),
            fulfilment: 'delivery',
          }),
        )
        .expect(404);
      expect(unknownOnCreate.body).toMatchObject({
        code: 'NOT_FOUND',
        details: { field: 'dishId' },
      });

      // Becoming cooked needs delivery only first: refused, not forced.
      const both = await platformProduct();
      const toCooked = await http()
        .put(`/v1/admin/products/${both.id}`)
        .set('Authorization', as(admin))
        .send(
          catalog.body(options, [image], {
            fulfilment: undefined,
            orderType: 'cooked',
            dishId: mandi.id,
          }),
        )
        .expect(400);
      expect(toCooked.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [
          { field: 'fulfilment', constraints: ['isDeliveryForCooked'] },
        ],
      });
      const unchanged = await http()
        .get(`/v1/admin/products/${both.id}`)
        .set('Authorization', as(admin))
        .expect(200);
      expect(unchanged.body).toMatchObject({
        orderType: 'ready_meat',
        fulfilment: 'both',
      });
      const badType = await http()
        .post('/v1/admin/products')
        .set('Authorization', as(admin))
        .send(catalog.body(options, [image], { orderType: 'mixed' }))
        .expect(400);
      expect(errorCode(badType.body)).toBe('VALIDATION_FAILED');
    });

    it("refuses a vendor's cooked product: COOKING_PLATFORM_ONLY; ready meat stays the default", async () => {
      const mandi = await dish('مندي بائع');
      const vendorImage = await catalog.image(owner, 'vendor');
      const refused = await http()
        .post('/v1/vendor/products')
        .set('Authorization', as(owner))
        .send(
          catalog.body(options, [vendorImage], {
            orderType: 'cooked',
            dishId: mandi.id,
          }),
        )
        .expect(422);
      expect(errorCode(refused.body)).toBe('COOKING_PLATFORM_ONLY');

      const id = await catalog.draft(owner, options);
      const read = await http()
        .get(`/v1/vendor/products/${id}`)
        .set('Authorization', as(owner))
        .expect(200);
      expect(read.body).toMatchObject({
        orderType: 'ready_meat',
        dishId: null,
        dish: null,
      });
      // An older vendor app's edit (no orderType) keeps an Adha product Adha.
      const adha = await http()
        .post('/v1/vendor/products')
        .set('Authorization', as(owner))
        .send(catalog.body(options, [vendorImage], { orderType: 'adha' }))
        .expect(201);
      const adhaId = (adha.body as ProductBody).id;
      catalog.rememberProduct(adhaId);
      const keptAdha = await http()
        .put(`/v1/vendor/products/${adhaId}`)
        .set('Authorization', as(owner))
        .send(catalog.body(options, [vendorImage], { fulfilment: undefined }))
        .expect(200);
      expect(keptAdha.body).toMatchObject({ orderType: 'adha', dishId: null });
      // Cook options are JAZLA's only too.
      const options422 = await http()
        .put(`/v1/admin/products/${id}/cooking`)
        .set('Authorization', as(admin))
        .send({ cookOptions: [] })
        .expect(422);
      expect(errorCode(options422.body)).toBe('COOKING_PLATFORM_ONLY');
    });

    it('replaces cook options; the answer is what the next read gives', async () => {
      const kabsa = await dish('كبسة خيار');
      const mandi = await dish('مندي خيار');
      const carcass = await platformProduct();

      const put = await http()
        .put(`/v1/admin/products/${carcass.id}/cooking`)
        .set('Authorization', as(admin))
        .send({
          cookOptions: [
            { dishId: mandi.id, extraPriceHalalas: 6000 },
            { dishId: kabsa.id, extraPriceHalalas: 5000 },
          ],
        })
        .expect(200);
      expect(put.body).toEqual({
        productId: carcass.id,
        cookOptions: [
          {
            dishId: kabsa.id,
            name: kabsa.name,
            servesPeople: 4,
            extraPriceHalalas: 5000,
            isActive: true,
          },
          {
            dishId: mandi.id,
            name: mandi.name,
            servesPeople: 4,
            extraPriceHalalas: 6000,
            isActive: true,
          },
        ],
      });
      const get = await http()
        .get(`/v1/admin/products/${carcass.id}/cooking`)
        .set('Authorization', as(admin))
        .expect(200);
      expect(get.body).toEqual(put.body);
      const audit = await prisma.auditLog.findFirst({
        where: {
          entityId: carcass.id,
          action: 'catalog.product.cooking_updated',
        },
      });
      expect(audit).not.toBeNull();

      const repeated = await http()
        .put(`/v1/admin/products/${carcass.id}/cooking`)
        .set('Authorization', as(admin))
        .send({
          cookOptions: [
            { dishId: kabsa.id, extraPriceHalalas: 1 },
            { dishId: kabsa.id, extraPriceHalalas: 2 },
          ],
        })
        .expect(400);
      expect(errorCode(repeated.body)).toBe('VALIDATION_FAILED');
      const unknown = await http()
        .put(`/v1/admin/products/${carcass.id}/cooking`)
        .set('Authorization', as(admin))
        .send({
          cookOptions: [
            { dishId: kabsa.id, extraPriceHalalas: 1 },
            { dishId: randomUUID(), extraPriceHalalas: 1 },
          ],
        })
        .expect(404);
      expect(unknown.body).toMatchObject({
        code: 'NOT_FOUND',
        details: { field: 'cookOptions.1.dishId' },
      });
      const cooked = await platformProduct({
        orderType: 'cooked',
        dishId: kabsa.id,
      });
      const onCooked = await http()
        .put(`/v1/admin/products/${cooked.id}/cooking`)
        .set('Authorization', as(admin))
        .send({ cookOptions: [] })
        .expect(422);
      expect(errorCode(onCooked.body)).toBe('COOKING_PLATFORM_ONLY');
      // Unchanged by the refusals.
      const after = await http()
        .get(`/v1/admin/products/${carcass.id}/cooking`)
        .set('Authorization', as(admin))
        .expect(200);
      expect(after.body).toEqual(put.body);
    });
    it('reads and replaces cook options with the kitchens area only: PERMISSION_DENIED otherwise, UNAUTHORIZED without a token', async () => {
      const carcass = await platformProduct();
      const role = await prisma.staffRole.create({
        data: {
          nameAr: `دور الطبخ ${tag}`,
          nameEn: `Cooking role ${tag}`,
          permissions: ['catalog'],
        },
      });
      try {
        const phone = vendors.phone('catalog-kitchens-cooking-staff');
        const user = await vendors.signIn(phone, 'customer');
        await prisma.userAccess.create({
          data: { userId: user.userId, audience: 'admin' },
        });
        await prisma.staffMember.create({
          data: {
            userId: user.userId,
            name: `Cooking staff ${tag}`,
            roleId: role.id,
          },
        });
        const staff = await vendors.signIn(phone, 'admin');

        const read = await http()
          .get(`/v1/admin/products/${carcass.id}/cooking`)
          .set('Authorization', as(staff))
          .expect(403);
        const write = await http()
          .put(`/v1/admin/products/${carcass.id}/cooking`)
          .set('Authorization', as(staff))
          .send({ cookOptions: [] })
          .expect(403);

        for (const body of [read.body, write.body]) {
          expect(body).toMatchObject({
            code: 'PERMISSION_DENIED',
            details: { permission: 'kitchens' },
          });
        }
        await prisma.staffMember.deleteMany({ where: { userId: user.userId } });
      } finally {
        await prisma.staffRole.delete({ where: { id: role.id } });
      }
      const anonymousRead = await http()
        .get(`/v1/admin/products/${carcass.id}/cooking`)
        .expect(401);
      const anonymousWrite = await http()
        .put(`/v1/admin/products/${carcass.id}/cooking`)
        .send({ cookOptions: [] })
        .expect(401);
      expect(errorCode(anonymousRead.body)).toBe('UNAUTHORIZED');
      expect(errorCode(anonymousWrite.body)).toBe('UNAUTHORIZED');
    });
  });

  describe('public catalog', () => {
    it('filters by order type and dish, offers cookable cook options, and lists the dish chips', async () => {
      const mandi = await dish('مندي عام', 5);
      const uncooked = await dish('مظبي عام');
      await kitchenCooking(mandi.id);
      const cooked = await platformProduct({
        orderType: 'cooked',
        dishId: mandi.id,
      });
      const orphan = await platformProduct({
        orderType: 'cooked',
        dishId: uncooked.id,
      });
      const carcass = await platformProduct();
      await http()
        .put(`/v1/admin/products/${carcass.id}/cooking`)
        .set('Authorization', as(admin))
        .send({
          cookOptions: [
            { dishId: mandi.id, extraPriceHalalas: 6000 },
            { dishId: uncooked.id, extraPriceHalalas: 1000 },
          ],
        })
        .expect(200);

      const byDish = await publicCards({ dishId: mandi.id, limit: 50 });
      expect(byDish.map((card) => card.id)).toEqual([cooked.id]);
      expect(byDish[0]).toMatchObject({
        orderType: 'cooked',
        dishId: mandi.id,
        dish: { id: mandi.id, name: mandi.name },
        servesPeople: 5,
        isAvailable: true,
      });
      expect(byDish[0].readyInMinutes === null).toBe(
        byDish[0].cookReadyDate === null,
      );
      const cookedIds = (
        await publicCards({
          orderType: 'cooked',
          categoryId: options.categoryId,
        })
      ).map((card) => card.id);
      expect(cookedIds).toEqual(expect.arrayContaining([cooked.id, orphan.id]));
      expect(cookedIds).not.toContain(carcass.id);
      const meat = await publicCards({
        orderType: 'ready_meat',
        categoryId: options.categoryId,
      });
      expect(meat.map((card) => card.id)).toContain(carcass.id);
      expect(meat.find((card) => card.id === carcass.id)).toMatchObject({
        orderType: 'ready_meat',
        dish: null,
        servesPeople: null,
      });
      const bad = await http()
        .get('/v1/public/products')
        .query({ orderType: 'mixed' })
        .expect(400);
      expect(errorCode(bad.body)).toBe('VALIDATION_FAILED');

      // A dish no active kitchen cooks is not offered: its cooked product is unavailable.
      const orphanPage = await http()
        .get(`/v1/public/products/${orphan.id}`)
        .expect(200);
      expect(orphanPage.body).toMatchObject({ isAvailable: false });
      const carcassPage = await http()
        .get(`/v1/public/products/${carcass.id}`)
        .expect(200);
      const page = carcassPage.body as ProductBody;
      expect(page.cookOptions).toEqual([
        {
          dishId: mandi.id,
          name: mandi.name,
          servesPeople: 5,
          extraPriceHalalas: 6000,
        },
      ]);
      expect(page.cookAvailability === null).toBe(page.cookReadyDate === null);

      const chips = await http().get('/v1/public/dishes').expect(200);
      const chipIds = (chips.body as { items: { id: string }[] }).items.map(
        (item) => item.id,
      );
      expect(chipIds).toContain(mandi.id);
      expect(chipIds).not.toContain(uncooked.id);
      expect(
        (chips.body as { items: unknown[] }).items.find(
          (item) => (item as { id: string }).id === mandi.id,
        ),
      ).toEqual({ id: mandi.id, name: mandi.name, servesPeople: 5 });
    });

    it('shows a dish or kitchen change on the product page at once, not after the cache (QA KIT-1)', async () => {
      const kebab = await dish('كباب الكاش', 4);
      await kitchenCooking(kebab.id);
      const kitchenId = kitchenIds[kitchenIds.length - 1];
      const product = await platformProduct({
        orderType: 'cooked',
        dishId: kebab.id,
      });
      const available = async () =>
        (
          (await http().get(`/v1/public/products/${product.id}`).expect(200))
            .body as ProductBody
        ).isAvailable;
      // Read first, so the answer is cached before each write.
      expect(await available()).toBe(true);

      await http()
        .patch(`/v1/admin/dishes/${kebab.id}`)
        .set('Authorization', as(admin))
        .send({ isActive: false })
        .expect(200);
      expect(await available()).toBe(false);
      await http()
        .patch(`/v1/admin/dishes/${kebab.id}`)
        .set('Authorization', as(admin))
        .send({ isActive: true })
        .expect(200);
      expect(await available()).toBe(true);

      await http()
        .patch(`/v1/admin/kitchens/${kitchenId}`)
        .set('Authorization', as(admin))
        .send({ status: 'paused' })
        .expect(200);
      expect(await available()).toBe(false);
      await http()
        .patch(`/v1/admin/kitchens/${kitchenId}`)
        .set('Authorization', as(admin))
        .send({ status: 'active' })
        .expect(200);
      expect(await available()).toBe(true);
    });

    it('hides cooked products and answers FEATURE_DISABLED while kitchens are off', async () => {
      const mandi = await dish('مندي مغلق');
      await kitchenCooking(mandi.id);
      const cooked = await platformProduct({
        orderType: 'cooked',
        dishId: mandi.id,
      });
      const carcass = await platformProduct();
      await http()
        .put(`/v1/admin/products/${carcass.id}/cooking`)
        .set('Authorization', as(admin))
        .send({ cookOptions: [{ dishId: mandi.id, extraPriceHalalas: 6000 }] })
        .expect(200);
      await setFlag(false);
      try {
        // Queries no earlier phase asked: the public cache cannot answer them.
        const listed = await publicCards({
          categoryId: options.categoryId,
          limit: 49,
        });
        expect(listed.map((card) => card.id)).not.toContain(cooked.id);
        expect(listed.find((card) => card.id === carcass.id)).toMatchObject({
          cookReadyDate: null,
          readyInMinutes: null,
        });
        expect(await publicCards({ orderType: 'cooked', limit: 48 })).toEqual(
          [],
        );
        expect(await publicCards({ dishId: mandi.id, limit: 48 })).toEqual([]);
        const hidden = await http()
          .get(`/v1/public/products/${cooked.id}`)
          .expect(404);
        expect(errorCode(hidden.body)).toBe('NOT_FOUND');
        const carcassPage = await http()
          .get(`/v1/public/products/${carcass.id}`)
          .expect(200);
        expect(carcassPage.body).toMatchObject({
          cookOptions: [],
          cookAvailability: null,
          cookReadyDate: null,
          servesPeople: null,
        });

        for (const [method, path] of [
          ['get', '/v1/public/dishes'],
          ['get', '/v1/admin/dishes'],
          ['get', `/v1/admin/dishes/${mandi.id}`],
          ['get', `/v1/admin/products/${carcass.id}/cooking`],
        ] as const) {
          const res = await http()
            [method](path)
            .set('Authorization', as(admin))
            .expect(404);
          expect(res.body).toMatchObject({
            code: 'FEATURE_DISABLED',
            details: { feature: 'kitchens' },
          });
        }
        const put = await http()
          .put(`/v1/admin/products/${carcass.id}/cooking`)
          .set('Authorization', as(admin))
          .send({ cookOptions: [] })
          .expect(404);
        expect(errorCode(put.body)).toBe('FEATURE_DISABLED');
        const created = await http()
          .post('/v1/admin/dishes')
          .set('Authorization', as(admin))
          .send({
            name: { ar: `مغلق ${tag}`, en: `Off ${tag}` },
            servesPeople: 4,
            costHalalas: 0,
          })
          .expect(404);
        expect(errorCode(created.body)).toBe('FEATURE_DISABLED');
        // The flag is checked before the body and the id (QA F-1): an empty or wrong
        // body, or a malformed id, is FEATURE_DISABLED too, never VALIDATION_FAILED.
        for (const [method, path] of [
          ['post', '/v1/admin/dishes'],
          ['patch', `/v1/admin/dishes/${mandi.id}`],
          ['put', `/v1/admin/products/${carcass.id}/cooking`],
          ['get', '/v1/admin/dishes/not-a-uuid'],
          ['put', '/v1/admin/products/not-a-uuid/cooking'],
        ] as const) {
          const res = await http()
            [method](path)
            .set('Authorization', as(admin))
            .send({})
            .expect(404);
          expect(errorCode(res.body)).toBe('FEATURE_DISABLED');
        }
      } finally {
        await setFlag(true);
      }
    });
  });
});
