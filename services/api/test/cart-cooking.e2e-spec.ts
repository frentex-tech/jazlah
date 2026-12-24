import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Option = { id: string; name: { ar: string; en: string } };
type CartBody = {
  orderType: string | null;
  lines: {
    id: string;
    unitPriceHalalas: number;
    totalHalalas: number;
    isAvailable: boolean;
    orderType: string;
    cook: Option | null;
  }[];
  issues: { code: string; lineId: string }[];
  fulfilment?: { date: string } | null;
};
type OrderBody = {
  id: string;
  number: string;
  orderType: string;
  items: { cook: Option | null }[];
};

/** A square no other suite draws a zone at. */
const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [57.4, 21.5],
      [57.6, 21.5],
      [57.6, 21.7],
      [57.4, 21.7],
      [57.4, 21.5],
    ],
  ],
};
const INSIDE = { latitude: 21.6, longitude: 57.5 };

/**
 * «اطبخها لي» in the cart and on the order (KIT-API-1, kitchens contract §4, §5.5): a
 * product with a cook option of a dish an active kitchen cooks, priced (size + options
 * + cook extra) × quantity; cooking isolation and `replaceCart`; the `kitchens` flag;
 * the cooked cut-off; the order item's `cook`. Writes the `kitchens` flag, the cut-offs
 * and the cash-on-delivery rules on the shared settings row (restored after), so the
 * suite runs in the serial phase. Dishes, kitchens and cook options are written straight
 * to their tables (their admin routes have their own suites).
 */
describe('Cart cooking (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let admin: TestUser;
  let options: CatalogOptions;
  let productId: string;
  let vendorId: string;
  let dishId: string;
  let kitchenId: string;
  let zoneId: string;
  let saved: Prisma.OperationsSettingsUpdateInput;

  const setKitchens = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = jsonb_set("features", ARRAY['kitchens']::text[], ${on ? 'true' : 'false'}::jsonb)
    WHERE "singleton"`;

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
    checkout = new CheckoutSteps(vendors, catalog);
    const vendor = await vendors.approvedVendor('cart-cooking-vendor');
    admin = vendor.admin;
    vendorId = vendor.vendorId;
    options = await catalog.options(admin);
    productId = await catalog.published(vendor.owner, admin, options);
    const suffix = randomUUID().slice(0, 8);
    dishId = (
      await prisma.dish.create({
        data: {
          nameAr: `كبسة ${suffix}`,
          nameEn: `Kabsa ${suffix}`,
          servesPeople: 6,
          costHalalas: 3_000,
        },
      })
    ).id;
    kitchenId = (
      await prisma.kitchen.create({
        data: {
          nameAr: `مطبخ ${suffix}`,
          nameEn: `Kitchen ${suffix}`,
          city: 'الرياض',
          address: 'حي الملقا، الرياض',
          latitude: 24.8,
          longitude: 46.6,
          dailyCapacity: 50,
          dishes: { create: { dishId } },
        },
      })
    ).id;
    await prisma.productCookOption.create({
      data: { productId, dishId, extraPriceHalalas: 6_000 },
    });
    const zone = await catalog.http
      .post('/v1/admin/coverage-zones')
      .set(...bearer(admin))
      .send({
        name: { ar: 'منطقة الطبخ', en: 'Cooking zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneId = (zone.body as { id: string }).id;
    // The kitchen serves the zone, so a cook line's day has a fitting kitchen (§5.5).
    await prisma.kitchenZone.create({ data: { kitchenId, zoneId } });
    const row = await prisma.operationsSettings.findFirstOrThrow({
      where: { singleton: true },
    });
    saved = {
      features: row.features as Prisma.InputJsonValue,
      cutoffs: row.cutoffs as Prisma.InputJsonValue,
      codEnabled: row.codEnabled,
      codMaxOrderHalalas: row.codMaxOrderHalalas,
      codAllowedOrderTypes: row.codAllowedOrderTypes,
      minOrderHalalas: row.minOrderHalalas,
      isPaused: row.isPaused,
    };
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        codEnabled: true,
        codMaxOrderHalalas: null,
        codAllowedOrderTypes: ['ready_meat', 'cooked'],
        minOrderHalalas: 0,
        isPaused: false,
      },
    });
    await setKitchens(true);
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: saved,
    });
    // Orders restrict their customer and vendor; carts go with their users.
    await prisma.order.deleteMany({ where: { vendorId } });
    await prisma.auditLog.deleteMany({ where: { entityId: zoneId } });
    await prisma.kitchenZone.deleteMany({ where: { zoneId } });
    await prisma.coverageZone.deleteMany({ where: { id: zoneId } });
    await catalog.cleanUp();
    await vendors.cleanUp();
    await prisma.kitchen.deleteMany({ where: { id: kitchenId } });
    await prisma.dish.deleteMany({ where: { id: dishId } });
    await app.close();
  });

  function bearer(user: TestUser): [string, string] {
    return ['Authorization', `Bearer ${user.accessToken}`];
  }
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;

  async function item(overrides: Record<string, unknown> = {}) {
    const res = await catalog.http
      .get(`/v1/public/products/${productId}`)
      .expect(200);
    return {
      productId,
      sizeId: (res.body as { sizes: { id: string }[] }).sizes[0]?.id,
      cuttingStyleId: options.cuttingStyleId,
      packaging: 'trays',
      exclusionItemIds: [options.exclusionItemId],
      quantity: 2,
      ...overrides,
    };
  }
  const add = (user: TestUser, body: Record<string, unknown>) =>
    catalog.http
      .post('/v1/customer/cart/items')
      .set(...bearer(user))
      .send(body);
  const patch = (
    user: TestUser,
    lineId: string,
    body: Record<string, unknown>,
  ) =>
    catalog.http
      .patch(`/v1/customer/cart/items/${lineId}`)
      .set(...bearer(user))
      .send(body);
  const cartOf = async (user: TestUser): Promise<CartBody> =>
    (
      await catalog.http
        .get('/v1/customer/cart')
        .set(...bearer(user))
        .expect(200)
    ).body as CartBody;
  const firstDay = async (user: TestUser): Promise<string | undefined> => {
    const res = await catalog.http
      .get('/v1/customer/checkout/days?method=delivery')
      .set(...bearer(user))
      .expect(200);
    return (
      res.body as { items: { date: string; isAvailable: boolean }[] }
    ).items.find((day) => day.isAvailable)?.date;
  };

  it('adds a cook line at (size + options + cook extra) × quantity, a cooked line', async () => {
    const customer = await vendors.customer('cook-add');

    const res = await add(
      customer,
      await item({ cookDishId: dishId, quantity: 2 }),
    ).expect(200);

    const cart = res.body as CartBody;
    // 95000 size + 1500 cutting + 300 trays + 6000 cook = 102800 a unit.
    expect(cart.lines).toEqual([
      expect.objectContaining({
        unitPriceHalalas: 102_800,
        totalHalalas: 205_600,
        isAvailable: true,
        orderType: 'cooked',
        cook: expect.objectContaining({ id: dishId }) as unknown,
      }),
    ]);
    expect(cart.orderType).toBe('cooked');
    const line = await prisma.cartItem.findFirstOrThrow({
      where: { cart: { userId: customer.userId } },
    });
    expect(line.cookDishId).toBe(dishId);
    expect(line.configurationKey).toContain(`"cook:${dishId}"`);
  });

  it('refuses a dish the product is not cooked as with OPTION_NOT_IN_PRODUCT (422)', async () => {
    const customer = await vendors.customer('cook-unknown');

    const res = await add(
      customer,
      await item({ cookDishId: randomUUID() }),
    ).expect(422);

    expect(codeOf(res.body)).toBe('OPTION_NOT_IN_PRODUCT');
  });

  it('refuses a ready-meat and a cook line together (COOKING_CART_ISOLATED), then replaceCart continues, same store', async () => {
    const customer = await vendors.customer('cook-isolated');
    const ready = await add(customer, await item()).expect(200);
    expect((ready.body as CartBody).orderType).toBe('ready_meat');
    expect((ready.body as CartBody).lines[0]?.cook).toBeNull();

    const refused = await add(
      customer,
      await item({ cookDishId: dishId }),
    ).expect(409);
    expect(refused.body).toMatchObject({
      code: 'COOKING_CART_ISOLATED',
      details: { cartOrderType: 'ready_meat', productOrderType: 'cooked' },
    });
    expect((await cartOf(customer)).lines).toHaveLength(1);

    const replaced = await add(
      customer,
      await item({ cookDishId: dishId, replaceCart: true }),
    ).expect(200);
    expect(
      (replaced.body as CartBody).lines.map((line) => line.orderType),
    ).toEqual(['cooked']);
  });

  describe('PATCH /v1/customer/cart/items/:id with cookDishId', () => {
    it('cooks a plain line: the line gets its cook and the cart turns cooked', async () => {
      const customer = await vendors.customer('cook-patch');
      const plain = (await add(customer, await item()).expect(200))
        .body as CartBody;
      const lineId = plain.lines[0]?.id ?? '';
      expect(plain.orderType).toBe('ready_meat');

      const res = await patch(customer, lineId, {
        quantity: 2,
        cookDishId: dishId,
      }).expect(200);

      const cart = res.body as CartBody;
      expect(cart.orderType).toBe('cooked');
      expect(cart.lines).toEqual([
        expect.objectContaining({
          id: lineId,
          unitPriceHalalas: 102_800,
          totalHalalas: 205_600,
          orderType: 'cooked',
          cook: expect.objectContaining({ id: dishId }) as unknown,
        }),
      ]);
      expect(await cartOf(customer)).toMatchObject({ orderType: 'cooked' });
    });

    it('refuses a dish the product is not cooked as with OPTION_NOT_IN_PRODUCT (422), the line unchanged', async () => {
      const customer = await vendors.customer('cook-patch-unknown');
      const plain = (await add(customer, await item()).expect(200))
        .body as CartBody;
      const lineId = plain.lines[0]?.id ?? '';

      const res = await patch(customer, lineId, {
        quantity: 2,
        cookDishId: randomUUID(),
      }).expect(422);

      expect(codeOf(res.body)).toBe('OPTION_NOT_IN_PRODUCT');
      expect((await cartOf(customer)).lines).toEqual([
        expect.objectContaining({ id: lineId, cook: null }),
      ]);
    });

    it('refuses to cook one line beside another plain line with COOKING_CART_ISOLATED (409)', async () => {
      const customer = await vendors.customer('cook-patch-isolated');
      await add(customer, await item()).expect(200);
      const both = (
        await add(customer, await item({ exclusionItemIds: [] })).expect(200)
      ).body as CartBody;
      expect(both.lines).toHaveLength(2);
      const lineId = both.lines[0]?.id ?? '';

      const res = await patch(customer, lineId, {
        quantity: 2,
        cookDishId: dishId,
      }).expect(409);

      expect(res.body).toMatchObject({
        code: 'COOKING_CART_ISOLATED',
        details: { cartOrderType: 'ready_meat', productOrderType: 'cooked' },
      });
      const cart = await cartOf(customer);
      expect(cart.orderType).toBe('ready_meat');
      expect(cart.lines.map((line) => line.cook)).toEqual([null, null]);
    });

    it('folds a line into another when its new cook makes them the same choice', async () => {
      const suffix = randomUUID().slice(0, 8);
      const otherDish = await prisma.dish.create({
        data: {
          nameAr: `مندي ${suffix}`,
          nameEn: `Mandi ${suffix}`,
          servesPeople: 6,
          costHalalas: 3_000,
        },
      });
      const otherKitchen = await prisma.kitchen.create({
        data: {
          nameAr: `مطبخ ${suffix}`,
          nameEn: `Kitchen ${suffix}`,
          city: 'الرياض',
          address: 'حي الملقا، الرياض',
          latitude: 24.8,
          longitude: 46.6,
          dailyCapacity: 50,
          dishes: { create: { dishId: otherDish.id } },
        },
      });
      const customer = await vendors.customer('cook-patch-fold');
      try {
        await prisma.productCookOption.create({
          data: { productId, dishId: otherDish.id, extraPriceHalalas: 4_000 },
        });
        await add(
          customer,
          await item({ cookDishId: dishId, quantity: 2 }),
        ).expect(200);
        const both = (
          await add(
            customer,
            await item({ cookDishId: otherDish.id, quantity: 3 }),
          ).expect(200)
        ).body as CartBody;
        const moved = both.lines.find((line) => line.cook?.id === otherDish.id);
        const kept = both.lines.find((line) => line.cook?.id === dishId);
        expect(moved).toBeDefined();
        expect(kept).toBeDefined();

        const res = await patch(customer, moved?.id ?? '', {
          quantity: 3,
          cookDishId: dishId,
        }).expect(200);

        // 102800 a unit with the first dish, 2 + 3 of it.
        expect((res.body as CartBody).lines).toEqual([
          expect.objectContaining({
            id: kept?.id,
            unitPriceHalalas: 102_800,
            totalHalalas: 514_000,
            cook: expect.objectContaining({ id: dishId }) as unknown,
          }),
        ]);
      } finally {
        await prisma.cartItem.deleteMany({
          where: { cart: { userId: customer.userId } },
        });
        await prisma.productCookOption.deleteMany({
          where: { dishId: otherDish.id },
        });
        await prisma.kitchen.deleteMany({ where: { id: otherKitchen.id } });
        await prisma.dish.deleteMany({ where: { id: otherDish.id } });
      }
    });

    it('refuses a cook dish while kitchens are off with FEATURE_DISABLED (404)', async () => {
      const customer = await vendors.customer('cook-patch-flag-off');
      const plain = (await add(customer, await item()).expect(200))
        .body as CartBody;
      const lineId = plain.lines[0]?.id ?? '';
      await setKitchens(false);
      try {
        const res = await patch(customer, lineId, {
          quantity: 2,
          cookDishId: dishId,
        }).expect(404);

        expect(res.body).toMatchObject({
          code: 'FEATURE_DISABLED',
          details: { feature: 'kitchens' },
        });
      } finally {
        await setKitchens(true);
      }
      expect((await cartOf(customer)).lines).toEqual([
        expect.objectContaining({ id: lineId, cook: null }),
      ]);
    });
  });

  it('delivers a cooking cart only, on the cooked cut-off days', async () => {
    const row = await prisma.operationsSettings.findFirstOrThrow({
      where: { singleton: true },
    });
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        cutoffs: {
          ...(row.cutoffs as Record<string, Prisma.InputJsonValue>),
          readyMeat: { time: null, leadDays: 0 },
          cooked: { time: null, leadDays: 3 },
        },
      },
    });
    const cooking = await vendors.customer('cook-days');
    const plain = await vendors.customer('cook-days-plain');
    await add(cooking, await item({ cookDishId: dishId })).expect(200);
    await add(plain, await item()).expect(200);

    const pickup = await catalog.http
      .get('/v1/customer/checkout/days?method=pickup')
      .set(...bearer(cooking))
      .expect(422);
    const cookedFirst = await firstDay(cooking);
    const plainFirst = await firstDay(plain);

    expect(codeOf(pickup.body)).toBe('FULFILMENT_NOT_SUPPORTED');
    expect(cookedFirst).toBeDefined();
    expect(plainFirst).toBeDefined();
    // Three lead days instead of none: at least three calendar days later.
    const gapDays =
      (Date.parse(cookedFirst ?? '') - Date.parse(plainFirst ?? '')) /
      86_400_000;
    expect(gapDays).toBeGreaterThanOrEqual(3);
  });

  it('refuses a delivery day no kitchen fits for the address with DAY_FULL at once (QA K-3)', async () => {
    // A covered zone no kitchen serves: the store delivers there, no kitchen cooks for it.
    const bare = await catalog.http
      .post('/v1/admin/coverage-zones')
      .set(...bearer(admin))
      .send({
        name: { ar: 'منطقة بلا مطبخ', en: 'No kitchen zone' },
        city: 'الرياض',
        polygon: {
          type: 'Polygon',
          coordinates: [
            [
              [57.8, 21.5],
              [58.0, 21.5],
              [58.0, 21.7],
              [57.8, 21.7],
              [57.8, 21.5],
            ],
          ],
        },
      })
      .expect(201);
    const bareId = (bare.body as { id: string }).id;
    try {
      const user = await vendors.customer('cook-fulfil-k3');
      await add(user, await item({ cookDishId: dishId, quantity: 1 })).expect(
        200,
      );
      const addressAt = async (location: {
        latitude: number;
        longitude: number;
      }) =>
        (
          (
            await catalog.http
              .post('/v1/customer/addresses')
              .set(...bearer(user))
              .send({ label: 'البيت', location, city: 'الرياض' })
              .expect(201)
          ).body as { id: string }
        ).id;
      const far = await addressAt({ latitude: 21.6, longitude: 57.9 });
      const near = await addressAt(INSIDE);
      const date = await firstDay(user);
      expect(date).toBeDefined();

      const refused = await catalog.http
        .patch('/v1/customer/cart/fulfilment')
        .set(...bearer(user))
        .send({ method: 'delivery', addressId: far, date })
        .expect(409);
      expect(codeOf(refused.body)).toBe('DAY_FULL');
      expect((await cartOf(user)).fulfilment ?? null).toBeNull();

      await catalog.http
        .patch('/v1/customer/cart/fulfilment')
        .set(...bearer(user))
        .send({ method: 'delivery', addressId: near, date })
        .expect(200);
    } finally {
      await prisma.auditLog.deleteMany({ where: { entityId: bareId } });
      await prisma.coverageZone.deleteMany({ where: { id: bareId } });
    }
  });

  it('weighs a sent deliveryAddressId before any day is saved: own address only (#866)', async () => {
    const customer = await vendors.customer('cook-days-address');
    const other = await vendors.customer('cook-days-other');
    await add(customer, await item({ cookDishId: dishId })).expect(200);
    const addressAt = async (
      user: TestUser,
      location: { latitude: number; longitude: number },
    ) =>
      (
        (
          await catalog.http
            .post('/v1/customer/addresses')
            .set(...bearer(user))
            .send({ label: 'البيت', location, city: 'الرياض' })
            .expect(201)
        ).body as { id: string }
      ).id;
    // No kitchen cooking the suite's dish serves this point.
    const outside = { latitude: 21.0, longitude: 57.0 };
    const inside = await addressAt(customer, INSIDE);
    const ownOutside = await addressAt(customer, outside);
    const othersOutside = await addressAt(other, outside);
    const days = async (query = '') =>
      (
        await catalog.http
          .get(`/v1/customer/checkout/days?method=delivery${query}`)
          .set(...bearer(customer))
          .expect(200)
      ).body as {
        items: { date: string; isAvailable: boolean; reason: string | null }[];
      };

    const unsent = await days();
    const open = unsent.items.filter((day) => day.isAvailable);
    const outsideDays = await days(`&deliveryAddressId=${ownOutside}`);

    expect(open.length).toBeGreaterThan(0);
    expect(await days(`&deliveryAddressId=${inside}`)).toEqual(unsent);
    for (const day of open) {
      expect(outsideDays.items.find((d) => d.date === day.date)).toMatchObject({
        isAvailable: false,
        reason: 'FULL',
      });
    }
    // Another customer's address answers exactly like an unknown id: not weighed.
    expect(await days(`&deliveryAddressId=${othersOutside}`)).toEqual(unsent);
    expect(await days(`&deliveryAddressId=${randomUUID()}`)).toEqual(unsent);
    const invalid = await catalog.http
      .get('/v1/customer/checkout/days?method=delivery&deliveryAddressId=nope')
      .set(...bearer(customer))
      .expect(400);
    expect(codeOf(invalid.body)).toBe('VALIDATION_FAILED');
  });

  it('places an order with a cook line: cooked, and cook on the customer and admin items', async () => {
    const user = await checkout.namedCustomer('cook-order');
    await add(user, await item({ cookDishId: dishId, quantity: 1 })).expect(
      200,
    );
    await checkout.chooseFulfilment(
      user,
      'delivery',
      'first',
      undefined,
      INSIDE,
    );

    const placed = await checkout.place(user).expect(201);
    const order = (placed.body as { order: OrderBody }).order;
    const customerView = await catalog.http
      .get(`/v1/customer/orders/${order.id}`)
      .set(...bearer(user))
      .expect(200);
    const adminView = await catalog.http
      .get(`/v1/admin/orders/${order.id}`)
      .set(...bearer(admin))
      .expect(200);

    for (const body of [order, customerView.body, adminView.body]) {
      expect(body).toMatchObject({
        orderType: 'cooked',
        items: [{ cook: { id: dishId } }],
      });
    }
    expect(order.items[0]?.cook?.name.en).toMatch(/^Kabsa /);
    const savedItem = await prisma.orderItem.findFirstOrThrow({
      where: { orderId: order.id },
    });
    expect(savedItem.cookDishId).toBe(dishId);
    const adminList = await catalog.http
      .get(`/v1/admin/orders?q=${order.number}`)
      .set(...bearer(admin))
      .expect(200);
    expect(adminList.body).toMatchObject({
      items: [{ id: order.id, hasCookingJob: true }],
    });
  });

  it('refuses a cook dish while kitchens are off (FEATURE_DISABLED), and a cook line turns unavailable', async () => {
    const customer = await vendors.customer('cook-flag-off');
    await add(customer, await item({ cookDishId: dishId })).expect(200);
    await setKitchens(false);
    try {
      const refused = await add(
        customer,
        await item({ cookDishId: dishId }),
      ).expect(404);
      const cart = await cartOf(customer);

      expect(refused.body).toMatchObject({
        code: 'FEATURE_DISABLED',
        details: { feature: 'kitchens' },
      });
      expect(cart.lines[0]).toMatchObject({
        isAvailable: false,
        cook: { id: dishId },
      });
      expect(cart.issues).toEqual([
        {
          code: 'ITEM_UNAVAILABLE',
          lineId: cart.lines[0]?.id,
          oldUnitPriceHalalas: null,
          newUnitPriceHalalas: null,
        },
      ]);
    } finally {
      await setKitchens(true);
    }
  });
});
