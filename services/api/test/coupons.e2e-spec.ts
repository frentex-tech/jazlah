import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { Money } from '@common/money/money';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { RedeemCouponUseCase } from '@modules/coupons';
import { createHttpApp } from './support/create-http-app';
import { holdRowLock } from './support/row-lock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type CouponBody = {
  id: string;
  code: string;
  status: string;
  usageCount: number;
  isActive: boolean;
  maxDiscountHalalas: number | null;
};
type CartBody = {
  coupon: { code: string; discountHalalas: number } | null;
  subtotalHalalas: number;
  discountHalalas: number;
  deliveryFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
};

/** Codes of this run only, so two runs (or a seeded database) never meet. */
const RUN = `E2E${String(Date.now() % 1e8)}`;
const OTHER_ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';
const DAY_MS = 86_400_000;

/**
 * Coupons end to end (CRT-API-3): the admin routes, applying and removing a coupon on
 * the cart with every refusal, and placing an order with one, including two customers
 * racing for a coupon's last use. Writes no operations settings, so no test depends on
 * their values: totals are compared with the cart's own subtotal and fee.
 */
describe('Coupons (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let admin: TestUser;
  let vendorId: string;
  let options: CatalogOptions;
  let productId: string;
  let serial = 0;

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
    const vendor = await vendors.approvedVendor('coupons-vendor');
    admin = vendor.admin;
    vendorId = vendor.vendorId;
    options = await catalog.options(admin);
    productId = await catalog.published(vendor.owner, admin, options);
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    // Redemptions go with their orders (cascade); orders restrict their customer and vendor.
    await prisma.order.deleteMany({ where: { vendorId } });
    const coupons = await prisma.coupon.findMany({
      where: { code: { startsWith: RUN } },
      select: { id: true },
    });
    const ids = coupons.map((coupon) => coupon.id);
    await prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } });
    await prisma.coupon.deleteMany({ where: { id: { in: ids } } });
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
  });

  const bearer = (user: TestUser): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;
  const iso = (offsetDays: number) =>
    new Date(Date.now() + offsetDays * DAY_MS).toISOString();

  /** A new coupon of this run: 10%, active now for a month, unless overridden. */
  async function coupon(overrides: Record<string, unknown> = {}) {
    serial += 1;
    const res = await catalog.http
      .post('/v1/admin/coupons')
      .set(...bearer(admin))
      .send({
        code: `${RUN}x${serial}`.toLowerCase(),
        type: 'percent',
        value: 10,
        maxDiscountHalalas: null,
        minOrderHalalas: null,
        vendorIds: [],
        categoryIds: [],
        startsAt: iso(-1),
        endsAt: iso(30),
        usageLimit: null,
        perUserLimit: null,
        isActive: true,
        ...overrides,
      })
      .expect(201);
    return res.body as CouponBody;
  }

  /** A named customer with one line of the product and pickup chosen. */
  async function shopper(label: string): Promise<TestUser> {
    const user = await checkout.namedCustomer(label);
    await checkout.addToCart(user, productId, options, 1);
    await checkout.choosePickupDay(user);
    return user;
  }

  const apply = (user: TestUser, code: string) =>
    catalog.http
      .post('/v1/customer/cart/coupon')
      .set(...bearer(user))
      .send({ code });

  const cartOf = async (user: TestUser): Promise<CartBody> =>
    (
      await catalog.http
        .get('/v1/customer/cart')
        .set(...bearer(user))
        .expect(200)
    ).body as CartBody;

  describe('admin', () => {
    it('creates, reads, lists, changes and switches off a coupon, audited', async () => {
      const created = await coupon({ maxDiscountHalalas: 5000 });
      expect(created).toMatchObject({
        code: `${RUN}X${serial}`,
        status: 'active',
        usageCount: 0,
        maxDiscountHalalas: 5000,
      });

      const one = await catalog.http
        .get(`/v1/admin/coupons/${created.id}`)
        .set(...bearer(admin))
        .expect(200);
      expect(one.body).toEqual(created);

      const list = await catalog.http
        .get(`/v1/admin/coupons?q=${RUN.toLowerCase()}x${serial}&status=active`)
        .set(...bearer(admin))
        .expect(200);
      expect(
        (list.body as { items: CouponBody[] }).items.map((item) => item.id),
      ).toEqual([created.id]);

      const off = await catalog.http
        .patch(`/v1/admin/coupons/${created.id}`)
        .set(...bearer(admin))
        .send({ isActive: false, maxDiscountHalalas: null })
        .expect(200);
      expect(off.body).toMatchObject({
        status: 'inactive',
        isActive: false,
        maxDiscountHalalas: null,
        code: created.code,
      });

      const inactive = await catalog.http
        .get(`/v1/admin/coupons?q=${created.code}&status=active`)
        .set(...bearer(admin))
        .expect(200);
      expect((inactive.body as { items: unknown[] }).items).toEqual([]);

      const audit = await prisma.auditLog.findMany({
        where: { entityId: created.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(audit.map((entry) => entry.action)).toEqual([
        'coupons.coupon.created',
        'coupons.coupon.updated',
      ]);
    });

    it('pages newest first with a cursor', async () => {
      const first = await coupon();
      const second = await coupon();
      const page = await catalog.http
        .get(`/v1/admin/coupons?q=${RUN}&limit=1`)
        .set(...bearer(admin))
        .expect(200);
      const body = page.body as { items: CouponBody[]; nextCursor: string };
      expect(body.items.map((item) => item.id)).toEqual([second.id]);

      const next = await catalog.http
        .get(`/v1/admin/coupons?q=${RUN}&limit=1&cursor=${body.nextCursor}`)
        .set(...bearer(admin))
        .expect(200);
      expect((next.body as { items: CouponBody[] }).items[0]?.id).toBe(
        first.id,
      );
    });

    it('shows a coupon not started as scheduled and an ended one as expired', async () => {
      expect((await coupon({ startsAt: iso(1), endsAt: iso(2) })).status).toBe(
        'scheduled',
      );
      expect(
        (await coupon({ startsAt: iso(-2), endsAt: iso(-1) })).status,
      ).toBe('expired');
    });

    it('refuses a code in use in any case: COUPON_CODE_TAKEN on create and change', async () => {
      const taken = await coupon();
      const other = await coupon();
      const again = await catalog.http
        .post('/v1/admin/coupons')
        .set(...bearer(admin))
        .send({
          code: taken.code.toLowerCase(),
          type: 'fixed',
          value: 100,
          maxDiscountHalalas: null,
          minOrderHalalas: null,
          vendorIds: [],
          categoryIds: [],
          startsAt: iso(0),
          endsAt: iso(1),
          usageLimit: null,
          perUserLimit: null,
          isActive: true,
        })
        .expect(409);
      expect(codeOf(again.body)).toBe('COUPON_CODE_TAKEN');

      const rename = await catalog.http
        .patch(`/v1/admin/coupons/${other.id}`)
        .set(...bearer(admin))
        .send({ code: taken.code })
        .expect(409);
      expect(codeOf(rename.body)).toBe('COUPON_CODE_TAKEN');
    });

    it('refuses a percent above 100, an end before the start, null for a key that cannot be null, and an unknown coupon', async () => {
      const percent = await catalog.http
        .post('/v1/admin/coupons')
        .set(...bearer(admin))
        .send({
          code: `${RUN}pct`,
          type: 'percent',
          value: 101,
          maxDiscountHalalas: null,
          minOrderHalalas: null,
          vendorIds: [],
          categoryIds: [],
          startsAt: iso(1),
          endsAt: iso(0),
          usageLimit: null,
          perUserLimit: null,
          isActive: true,
        })
        .expect(400);
      expect(percent.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [
          { field: 'value', constraints: ['percent'] },
          { field: 'endsAt', constraints: ['endBeforeStart'] },
        ],
      });

      const capped = await catalog.http
        .post('/v1/admin/coupons')
        .set(...bearer(admin))
        .send({
          code: `${RUN}cap`,
          type: 'fixed',
          value: 2000,
          maxDiscountHalalas: 1000,
          minOrderHalalas: null,
          vendorIds: [],
          categoryIds: [],
          startsAt: iso(0),
          endsAt: iso(1),
          usageLimit: null,
          perUserLimit: null,
          isActive: true,
        })
        .expect(400);
      expect(capped.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [
          { field: 'maxDiscountHalalas', constraints: ['fixedHasNoCap'] },
        ],
      });

      const nulls = await catalog.http
        .patch(`/v1/admin/coupons/${OTHER_ID}`)
        .set(...bearer(admin))
        .send({ code: null, isActive: null })
        .expect(400);
      expect(codeOf(nulls.body)).toBe('VALIDATION_FAILED');

      for (const path of [
        `/v1/admin/coupons/${OTHER_ID}`,
        `/v1/admin/coupons/${OTHER_ID}/usage`,
      ]) {
        const res = await catalog.http
          .get(path)
          .set(...bearer(admin))
          .expect(404);
        expect(codeOf(res.body)).toBe('NOT_FOUND');
      }
    });

    it('keeps the routes from customers and anonymous callers', async () => {
      const customer = await vendors.customer('coupons-not-admin');
      const forbidden = await catalog.http
        .get('/v1/admin/coupons')
        .set(...bearer(customer))
        .expect(403);
      expect(codeOf(forbidden.body)).toBe('FORBIDDEN');
      const anonymous = await catalog.http
        .post('/v1/admin/coupons')
        .send({})
        .expect(401);
      expect(codeOf(anonymous.body)).toBe('UNAUTHORIZED');
    });
  });

  describe('the cart', () => {
    it('applies a code in any case, takes it off the subtotal only, and removes it', async () => {
      const created = await coupon({ value: 15 });
      const user = await shopper('coupons-apply');
      const before = await cartOf(user);

      const applied = await apply(user, created.code.toLowerCase()).expect(200);
      const cart = applied.body as CartBody;
      const discount = Math.floor((before.subtotalHalalas * 15) / 100);
      expect(cart.coupon).toEqual({
        code: created.code,
        discountHalalas: discount,
      });
      expect(cart.discountHalalas).toBe(discount);
      expect(cart.deliveryFeeHalalas).toBe(before.deliveryFeeHalalas);
      expect(cart.totalHalalas).toBe(
        before.subtotalHalalas - discount + before.deliveryFeeHalalas,
      );
      expect(await cartOf(user)).toEqual(cart);

      const removed = await catalog.http
        .delete('/v1/customer/cart/coupon')
        .set(...bearer(user))
        .expect(200);
      expect(removed.body).toEqual(before);
      await catalog.http
        .delete('/v1/customer/cart/coupon')
        .set(...bearer(user))
        .expect(200);
    });

    it('refuses each code that cannot apply, with its own error', async () => {
      const user = await shopper('coupons-refusals');
      const { subtotalHalalas } = await cartOf(user);
      const cases: [Record<string, unknown> | string, string][] = [
        ['NOSUCHCODE', 'COUPON_NOT_FOUND'],
        [{ isActive: false }, 'COUPON_NOT_FOUND'],
        [{ startsAt: iso(-2), endsAt: iso(-1) }, 'COUPON_EXPIRED'],
        [{ startsAt: iso(1), endsAt: iso(2) }, 'COUPON_NOT_APPLICABLE'],
        [{ vendorIds: [OTHER_ID] }, 'COUPON_NOT_APPLICABLE'],
        [{ categoryIds: [OTHER_ID] }, 'COUPON_NOT_APPLICABLE'],
        [{ minOrderHalalas: subtotalHalalas + 1 }, 'COUPON_MIN_ORDER'],
      ];
      for (const [setup, expected] of cases) {
        const code =
          typeof setup === 'string' ? setup : (await coupon(setup)).code;
        const res = await apply(user, code).expect(422);
        expect([code, codeOf(res.body)]).toEqual([code, expected]);
      }
      const min = await apply(
        user,
        (await coupon({ minOrderHalalas: subtotalHalalas + 1 })).code,
      ).expect(422);
      expect(min.body).toMatchObject({
        details: { minOrderHalalas: subtotalHalalas + 1 },
      });
      expect((await cartOf(user)).coupon).toBeNull();

      // The scope that matches applies.
      const scoped = await coupon({
        vendorIds: [vendorId],
        categoryIds: [options.categoryId],
      });
      await apply(user, scoped.code).expect(200);
    });

    it('refuses an empty cart and a malformed code', async () => {
      const empty = await vendors.customer('coupons-empty');
      const res = await apply(empty, (await coupon()).code).expect(409);
      expect(codeOf(res.body)).toBe('CART_EMPTY');
      const short = await apply(empty, 'ab').expect(400);
      expect(codeOf(short.body)).toBe('VALIDATION_FAILED');
    });

    it('drops a coupon that stopped applying on the next read', async () => {
      const created = await coupon();
      const user = await shopper('coupons-dropped');
      await apply(user, created.code).expect(200);
      await catalog.http
        .patch(`/v1/admin/coupons/${created.id}`)
        .set(...bearer(admin))
        .send({ isActive: false })
        .expect(200);

      const cart = await cartOf(user);
      expect(cart.coupon).toBeNull();
      expect(cart.discountHalalas).toBe(0);
      expect(
        (await prisma.cart.findUnique({ where: { userId: user.userId } }))
          ?.couponCode,
      ).toBeNull();
    });
  });

  describe('placing an order', () => {
    it('carries the discount into the order, counts the use, and refuses the customer’s next use past their limit', async () => {
      const created = await coupon({
        type: 'fixed',
        value: 500,
        perUserLimit: 1,
      });
      const user = await shopper('coupons-order');
      const cart = (await apply(user, created.code).expect(200))
        .body as CartBody;

      const res = await checkout.place(user).expect(201);
      const { order } = res.body as PlacedOrderBody & {
        order: { discountHalalas: number; couponCode: string | null };
      };
      expect(order).toMatchObject({
        discountHalalas: 500,
        couponCode: created.code,
        subtotalHalalas: cart.subtotalHalalas,
        totalHalalas: cart.totalHalalas,
        vatHalalas: cart.vatHalalas,
      });

      const usage = await catalog.http
        .get(`/v1/admin/coupons/${created.id}/usage`)
        .set(...bearer(admin))
        .expect(200);
      expect(usage.body).toEqual({
        uses: 1,
        distinctCustomers: 1,
        totalDiscountHalalas: 500,
      });

      await checkout.addToCart(user, productId, options, 1);
      const again = await apply(user, created.code).expect(422);
      expect(codeOf(again.body)).toBe('COUPON_LIMIT_REACHED');
    });

    it('gives the use back when the order is cancelled', async () => {
      const created = await coupon({ usageLimit: 1 });
      const user = await shopper('coupons-cancelled');
      await apply(user, created.code).expect(200);
      const placed = (await checkout.place(user).expect(201))
        .body as PlacedOrderBody;
      await prisma.order.update({
        where: { id: placed.order.id },
        data: { status: 'cancelled' },
      });

      const read = await catalog.http
        .get(`/v1/admin/coupons/${created.id}`)
        .set(...bearer(admin))
        .expect(200);
      expect((read.body as CouponBody).usageCount).toBe(0);
    });

    it('refuses the order when the coupon stopped applying since it was applied', async () => {
      const created = await coupon();
      const user = await shopper('coupons-stale');
      await apply(user, created.code).expect(200);
      await catalog.http
        .patch(`/v1/admin/coupons/${created.id}`)
        .set(...bearer(admin))
        .send({ isActive: false })
        .expect(200);

      const res = await checkout.place(user).expect(422);
      expect(codeOf(res.body)).toBe('COUPON_NOT_FOUND');
      expect(await prisma.order.count({ where: { userId: user.userId } })).toBe(
        0,
      );
    });

    it('lets exactly one of two parallel orders take a coupon’s last use', async () => {
      const created = await coupon({ usageLimit: 1 });
      const [first, second] = await Promise.all([
        shopper('coupons-race-a'),
        shopper('coupons-race-b'),
      ]);
      await apply(first, created.code).expect(200);
      await apply(second, created.code).expect(200);

      const results = await Promise.all([
        checkout.place(first),
        checkout.place(second),
      ]);

      expect(results.map((res) => res.status).sort()).toEqual([201, 422]);
      const refused = results.find((res) => res.status === 422);
      expect(codeOf(refused?.body)).toBe('COUPON_LIMIT_REACHED');
      const orders = await prisma.order.findMany({
        where: { userId: { in: [first.userId, second.userId] } },
      });
      expect(orders).toHaveLength(1);
      expect(orders[0]?.couponCode).toBe(created.code);
      expect(
        await prisma.couponRedemption.count({
          where: { couponId: created.id },
        }),
      ).toBe(1);
    });

    it('holds the last use with the row lock: two redemptions queued behind it, exactly one recorded', async () => {
      const created = await coupon({ usageLimit: 1 });
      const [first, second] = await Promise.all([
        shopper('coupons-lock-a'),
        shopper('coupons-lock-b'),
      ]);
      const orders = await Promise.all(
        [first, second].map(
          async (user) =>
            ((await checkout.place(user).expect(201)).body as PlacedOrderBody)
              .order.id,
        ),
      );
      const saved = await prisma.coupon.findUnique({
        where: { id: created.id },
      });
      const redeem = app.get(RedeemCouponUseCase);
      const lock = await holdRowLock(prisma, 'coupons', created.id);
      let results: PromiseSettledResult<void>[];
      try {
        const both = Promise.allSettled(
          [first, second].map((user, index) =>
            redeem.execute({
              code: created.code,
              userId: user.userId,
              orderId: orders[index] ?? '',
              discount: Money.of(100),
              termsAt: saved?.updatedAt ?? new Date(0),
            }),
          ),
        );
        // Both are past their pricing and wait on the lock: neither has counted yet.
        await lock.waitForWaiters(2);
        await lock.release();
        results = await both;
      } finally {
        await lock.release();
      }

      expect(results.map((result) => result.status).sort()).toEqual([
        'fulfilled',
        'rejected',
      ]);
      const rejected = results.find((result) => result.status === 'rejected');
      expect(rejected).toMatchObject({
        reason: { code: 'COUPON_LIMIT_REACHED' },
      });
      expect(
        await prisma.couponRedemption.count({
          where: { couponId: created.id },
        }),
      ).toBe(1);
    });
  });
});
