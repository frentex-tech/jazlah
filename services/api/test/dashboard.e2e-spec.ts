import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { PrismaService } from '@infra/database/prisma.service';
import type { OrderStatus } from '@infra/database/generated/prisma/enums';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

/** A Riyadh wall-clock time (UTC+3) as an instant. */
const riyadh = (at: string) => new Date(`${at}:00.000+03:00`);

type Overview = {
  range: string;
  orders: { today: number; yesterday: number; changePercent: number | null };
  revenue: {
    todayHalalas: number;
    yesterdayHalalas: number;
    changePercent: number | null;
  };
  averageOrderValue: {
    todayHalalas: number | null;
    yesterdayHalalas: number | null;
    changePercent: number | null;
  };
  onTimeDelivery: {
    todayPercent: number | null;
    yesterdayPercent: number | null;
    changePoints: number | null;
  };
  ordersPerDay: { date: string; orders: number }[];
  todayByStatus: Record<string, number>;
  topVendors?: {
    vendorId: string;
    name: { ar: string; en: string };
    salesHalalas: number;
    orders: number;
  }[];
  attention?: Record<string, number | null>;
};

/**
 * The dashboard overview (issue #365) on the real database, with the time frozen on
 * 2025-03-12 12:00 in Riyadh through the shared `CLOCK`. Orders are saved straight into
 * the tables with the times this suite chooses. No other suite has orders placed or due
 * in March 2025, so even the admin's platform-wide figures are this suite's alone.
 */
describe('Dashboard overview (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let admin: TestUser;
  let ownerA: TestUser;
  let ownerB: TestUser;
  const categoryId = randomUUID();
  let vendorA: string;
  let vendorB: string;
  let customer: TestUser;
  const tag = Date.now().toString(36).toUpperCase();
  let counter = 0;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        {
          provide: CLOCK,
          useValue: new FixedClock(riyadh('2025-03-12T12:00')),
        },
      ],
    });
    prisma = app.get(PrismaService);
    vendors = new VendorJourney(app, sms, storage);
    const first = await vendors.approvedVendor('dashboard-a');
    const second = await vendors.approvedVendor('dashboard-b');
    admin = first.admin;
    ownerA = first.owner;
    ownerB = second.owner;
    vendorA = first.vendorId;
    vendorB = second.vendorId;
    customer = await vendors.customer('dashboard-customer');
    await prisma.category.create({
      data: { id: categoryId, nameAr: tag, nameEn: tag },
    });
    await prisma.product.createMany({
      data: [
        {
          vendorId: vendorA,
          categoryId,
          nameAr: tag,
          nameEn: tag,
          fulfilment: 'delivery',
          status: 'published',
          publishedAt: new Date(),
          minPriceHalalas: 95_000,
        },
        {
          vendorId: vendorA,
          categoryId,
          nameAr: tag + '2',
          nameEn: tag + '2',
          fulfilment: 'delivery',
          status: 'draft',
        },
      ],
    });

    // Store A, today (the 12th): handed over on time, new, cancelled, unpaid, and one
    // placed at the very first instant of the day.
    await save(vendorA, 'delivered', '2025-03-12T10:00', 10_000, '2025-03-12', [
      '2025-03-12T11:00',
    ]);
    await save(vendorA, 'new', '2025-03-12T10:30', 20_000, '2025-03-14');
    await save(vendorA, 'cancelled', '2025-03-12T10:40', 50_000, '2025-03-14');
    await save(
      vendorA,
      'pending_payment',
      '2025-03-12T10:50',
      70_000,
      '2025-03-14',
    );
    await save(
      vendorA,
      'out_for_delivery',
      '2025-03-12T00:00',
      5_000,
      '2025-03-12',
    );
    // Placed at the last instant of yesterday, handed over today after its day: late.
    await save(
      vendorA,
      'delivered',
      riyadh('2025-03-12T00:00').getTime() - 1,
      10_000,
      '2025-03-11',
      ['2025-03-12T08:00'],
    );
    // Handed over yesterday, on its day; still preparing past its day (late); and one
    // outside the 7-day window.
    await save(vendorA, 'delivered', '2025-03-08T09:00', 30_000, '2025-03-11', [
      '2025-03-11T15:00',
    ]);
    await save(vendorA, 'preparing', '2025-03-07T09:00', 40_000, '2025-03-10');
    await save(vendorA, 'delivered', '2025-03-01T09:00', 99_000, '2025-03-02', [
      '2025-03-02T09:00',
    ]);
    // Store B, today: one order handed over on time.
    await save(
      vendorB,
      'delivered',
      '2025-03-12T08:00',
      100_000,
      '2025-03-12',
      ['2025-03-12T09:00'],
    );
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await prisma.order.deleteMany({
      where: { vendorId: { in: [vendorA, vendorB] } },
    });
    await prisma.product.deleteMany({ where: { categoryId } });
    await prisma.category.deleteMany({ where: { id: categoryId } });
    await vendors.cleanUp();
    await app.close();
  });

  /**
   * Saves an order placed at `placed` (Riyadh `yyyy-MM-ddTHH:mm`, or an instant in ms)
   * with its first history row, then a move to its status at each of `moves`.
   */
  async function save(
    vendorId: string,
    status: OrderStatus,
    placed: string | number,
    totalHalalas: number,
    fulfilmentDate: string,
    moves: string[] = [],
  ): Promise<string> {
    counter += 1;
    const at = typeof placed === 'number' ? new Date(placed) : riyadh(placed);
    const productId = randomUUID();
    const sizeId = randomUUID();
    const order = await prisma.order.create({
      data: {
        number: `JZ-E2E-${tag}-D${counter}`,
        userId: customer.userId,
        vendorId,
        status,
        orderType: 'ready_meat',
        fulfilmentMethod: 'pickup',
        fulfilmentDate: new Date(`${fulfilmentDate}T00:00:00Z`),
        paymentMethod: status === 'pending_payment' ? 'mada' : 'cod',
        subtotalHalalas: BigInt(totalHalalas),
        vatHalalas: 0n,
        totalHalalas: BigInt(totalHalalas),
        deliveryFeeHalalas: 0,
        commissionBasisPoints: 1250,
        customerName: 'Abdullah Alharbi',
        customerPhone: `+96650000${8000 + counter}`,
        vendorSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          phone: null,
          location: null,
          city: null,
        },
        pickupSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          address: null,
          location: null,
          phone: null,
          hours: null,
        },
        createdAt: at,
        items: {
          create: {
            position: 0,
            productId,
            sizeId,
            quantity: 1,
            unitPriceHalalas: totalHalalas,
            totalHalalas: BigInt(totalHalalas),
            snapshot: {
              name: { ar: 'نعيمي', en: 'Naimi' },
              size: { id: sizeId, approxWeightGrams: 8000, tag: null },
              cutting: null,
              exclusions: [],
            },
          },
        },
        history: {
          create: [
            {
              fromStatus: null,
              toStatus: moves.length === 0 ? status : 'new',
              actorType: 'customer',
              actorId: customer.userId,
              createdAt: at,
            },
            ...moves.map((move) => ({
              fromStatus: 'ready' as const,
              toStatus: status,
              actorType: 'vendor' as const,
              createdAt: riyadh(move),
            })),
          ],
        },
      },
    });
    return order.id;
  }

  const get = (path: string, user: TestUser | null, query = {}) => {
    const req = vendors.http.get(path).query(query);
    return user === null
      ? req
      : req.set('Authorization', `Bearer ${user.accessToken}`);
  };
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;

  it('isolates catalog visibility and waiting days even outside the chart', async () => {
    const path = '/v1/vendor/dashboard/overview';
    const empty = await get(path, ownerB).expect(200);
    expect(empty.body).toMatchObject({
      waitingOrders: { count: 0, firstDate: null },
      products: { total: 0, published: 0 },
    });
    const id = await save(
      vendorA,
      'confirmed',
      '2025-01-01T10:00',
      5000,
      '2025-03-13',
    );
    try {
      expect((await get(path, ownerA).expect(200)).body).toMatchObject({
        waitingOrders: { count: 2, firstDate: '2025-03-13' },
        products: { total: 2, published: 1 },
      });
      expect((await get(path, ownerB).expect(200)).body).toMatchObject({
        waitingOrders: { count: 0, firstDate: null },
        products: { total: 0, published: 0 },
      });
      const platform = await get('/v1/admin/dashboard/overview', admin).expect(
        200,
      );
      expect(platform.body).not.toHaveProperty('waitingOrders');
      expect(platform.body).not.toHaveProperty('products');
    } finally {
      await prisma.order.delete({ where: { id } });
    }
  });
  it('gives a store its own figures: today against yesterday, by Riyadh day', async () => {
    const res = await get('/v1/vendor/dashboard/overview', ownerA).expect(200);
    const body = res.body as Overview;
    expect(body.range).toBe('7d');
    // Today: delivered, new and the one placed at 00:00, as the KPIs count sales; the
    // cancelled and the unpaid ones are not counted.
    expect(body.orders).toEqual({ today: 3, yesterday: 1, changePercent: 200 });
    expect(body.revenue).toEqual({
      todayHalalas: 35_000,
      yesterdayHalalas: 10_000,
      changePercent: 250,
    });
    // 35,000 / 3 orders, rounded down as the KPIs.
    expect(body.averageOrderValue).toEqual({
      todayHalalas: 11_666,
      yesterdayHalalas: 10_000,
      changePercent: 16.7,
    });
    expect(body.onTimeDelivery).toEqual({
      todayPercent: 50,
      yesterdayPercent: 100,
      changePoints: -50,
    });
    expect(body.todayByStatus).toEqual({
      delivered: 1,
      preparing: 1,
      onTheWay: 1,
      cancelled: 1,
    });
    expect(body.ordersPerDay).toEqual([
      { date: '2025-03-06', orders: 0 },
      { date: '2025-03-07', orders: 1 },
      { date: '2025-03-08', orders: 1 },
      { date: '2025-03-09', orders: 0 },
      { date: '2025-03-10', orders: 0 },
      { date: '2025-03-11', orders: 1 },
      { date: '2025-03-12', orders: 3 },
    ]);
    expect(body).not.toHaveProperty('topVendors');
  });

  it('widens the window with range=14d', async () => {
    const res = await get('/v1/vendor/dashboard/overview', ownerA, {
      range: '14d',
    }).expect(200);
    const body = res.body as Overview;
    expect(body.ordersPerDay).toHaveLength(14);
    expect(body.ordersPerDay[0]).toEqual({ date: '2025-02-27', orders: 0 });
    expect(body.ordersPerDay[2]).toEqual({ date: '2025-03-01', orders: 1 });
  });

  it('shows another store none of these orders', async () => {
    const res = await get('/v1/vendor/dashboard/overview', ownerB).expect(200);
    const body = res.body as Overview;
    expect(body.orders).toEqual({
      today: 1,
      yesterday: 0,
      changePercent: null,
    });
    expect(body.revenue.todayHalalas).toBe(100_000);
    expect(body.onTimeDelivery.todayPercent).toBe(100);
  });

  it('gives the admin every store, the best sellers and the late orders', async () => {
    const res = await get('/v1/admin/dashboard/overview', admin).expect(200);
    const body = res.body as Overview;
    expect(body.orders).toEqual({ today: 4, yesterday: 1, changePercent: 300 });
    expect(body.revenue.todayHalalas).toBe(135_000);
    expect(body.onTimeDelivery.todayPercent).toBe(66.7);
    // Only this suite's stores: suites running beside it (admin customers) add their own.
    expect(
      body.topVendors
        ?.filter(({ vendorId }) => [vendorA, vendorB].includes(vendorId))
        .map(({ vendorId, salesHalalas, orders }) => ({
          vendorId,
          salesHalalas,
          orders,
        })),
    ).toEqual([
      { vendorId: vendorA, salesHalalas: 115_000, orders: 6 },
      { vendorId: vendorB, salesHalalas: 100_000, orders: 1 },
    ]);
    expect(body.topVendors?.[0]?.name.ar).toEqual(expect.any(String));
    // Counts are every store's: suites running beside it add complaints and payouts.
    expect(body.attention?.lateShipments).toBe(1);
    expect(typeof body.attention?.openComplaints).toBe('number');
    expect(typeof body.attention?.payoutsAwaitingApproval).toBe('number');
  });

  it('refuses an unknown range', async () => {
    const res = await get('/v1/admin/dashboard/overview', admin, {
      range: '1d',
    }).expect(400);
    expect(codeOf(res.body)).toBe('VALIDATION_FAILED');
  });

  it('needs a token of the route’s audience', async () => {
    const anonymous = await get('/v1/admin/dashboard/overview', null).expect(
      401,
    );
    expect(codeOf(anonymous.body)).toBe('UNAUTHORIZED');
    const vendor = await get('/v1/admin/dashboard/overview', ownerA).expect(
      403,
    );
    expect(codeOf(vendor.body)).toBe('FORBIDDEN');
    const shopper = await get('/v1/vendor/dashboard/overview', customer).expect(
      403,
    );
    expect(codeOf(shopper.body)).toBe('FORBIDDEN');
    const staff = await get('/v1/vendor/dashboard/overview', admin).expect(403);
    expect(codeOf(staff.body)).toBe('FORBIDDEN');
    const customerOnAdmin = await get(
      '/v1/admin/dashboard/overview',
      customer,
    ).expect(403);
    expect(codeOf(customerOnAdmin.body)).toBe('FORBIDDEN');
    const anonymousVendor = await get(
      '/v1/vendor/dashboard/overview',
      null,
    ).expect(401);
    expect(codeOf(anonymousVendor.body)).toBe('UNAUTHORIZED');
  });
  describe('KPIs over a range (ADM-API-2)', () => {
    let paidOrderId: string;
    const refund = (
      orderId: string,
      halalas: bigint,
      status: 'succeeded' | 'pending' = 'succeeded',
    ) =>
      prisma.orderRefund.create({
        data: {
          orderId,
          userId: customer.userId,
          amountHalalas: halalas,
          destination: 'wallet',
          status,
          reason: 'e2e',
        },
      });

    beforeAll(async () => {
      // One order paid online on the 5th (before the 7-day overview window), 150.00 of it
      // refunded in two parts; a pending card refund of 40.00 is not counted yet.
      paidOrderId = await save(
        vendorB,
        'delivered',
        '2025-03-05T09:00',
        60_000,
        '2025-03-06',
      );
      await prisma.order.update({
        where: { id: paidOrderId },
        data: { paymentMethod: 'mada' },
      });
      await refund(paidOrderId, 10_000n);
      await refund(paidOrderId, 5_000n);
      await refund(paidOrderId, 4_000n, 'pending');
      // The cancelled order of the 12th was refunded in full: it is not counted, nor is its refund.
      const cancelled = await prisma.order.findFirstOrThrow({
        where: { vendorId: vendorA, status: 'cancelled' },
      });
      await refund(cancelled.id, 50_000n);
      // The customer signed up in March; the store owner too, but staff are not customers.
      await prisma.user.update({
        where: { id: customer.userId },
        data: { createdAt: riyadh('2025-03-03T10:00') },
      });
      await prisma.user.update({
        where: { id: ownerA.userId },
        data: { createdAt: riyadh('2025-03-04T10:00') },
      });
    });

    afterAll(async () => {
      await prisma.orderRefund.deleteMany({
        where: { order: { vendorId: { in: [vendorA, vendorB] } } },
      });
    });

    it('matches the figures worked out by hand for 1 to 12 March', async () => {
      const res = await get('/v1/admin/dashboard/kpis', admin, {
        from: '2025-03-01',
        to: '2025-03-12',
      }).expect(200);
      const body = res.body as {
        topProducts: { netSalesHalalas: number; quantity: number }[];
      } & Record<string, unknown>;
      // Counted: A 10,000 + 20,000 + 5,000 + 10,000 + 30,000 + 40,000 + 99,000 and
      // B 100,000 + 60,000; the cancelled and the unpaid ones are not.
      expect({ ...body, topProducts: undefined }).toEqual({
        from: '2025-03-01',
        to: '2025-03-12',
        ordersCount: 9,
        grossSalesHalalas: 374_000,
        refundsHalalas: 15_000,
        netSalesHalalas: 359_000,
        // 359,000 / 9 = 39,888.9, rounded down.
        averageOrderValueHalalas: 39_888,
        newCustomers: 1,
        codOrdersCount: 8,
        codSalesHalalas: 314_000,
        topProducts: undefined,
      });
      expect(
        body.topProducts.map((product) => product.netSalesHalalas),
      ).toEqual([
        100_000, 99_000, 60_000, 40_000, 30_000, 20_000, 10_000, 10_000, 5_000,
      ]);
      expect(body.topProducts[0]).toMatchObject({
        quantity: 1,
        name: { ar: 'نعيمي', en: 'Naimi' },
      });
    });

    it('counts a one-day range from Riyadh midnight to midnight', async () => {
      const res = await get('/v1/admin/dashboard/kpis', admin, {
        from: '2025-03-11',
        to: '2025-03-11',
      }).expect(200);
      // Only the order placed at the last instant of the 11th.
      expect(res.body).toMatchObject({
        ordersCount: 1,
        grossSalesHalalas: 10_000,
        refundsHalalas: 0,
        averageOrderValueHalalas: 10_000,
        newCustomers: 0,
      });
    });

    it('refuses a range longer than 366 days or ending before it starts', async () => {
      const long = await get('/v1/admin/dashboard/kpis', admin, {
        from: '2025-01-01',
        to: '2026-01-02', // 367 days with both included
      }).expect(400);
      expect(long.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'to', constraints: ['maxRange'] }],
      });
      const backwards = await get('/v1/admin/dashboard/kpis', admin, {
        from: '2025-03-12',
        to: '2025-03-11',
      }).expect(400);
      expect(backwards.body).toMatchObject({
        details: [{ field: 'to', constraints: ['minRange'] }],
      });
    });

    it('agrees with the overview for the same day: net of refunds, cancelled left out', async () => {
      // Today's delivered order of store A gives back 2,500 too.
      const delivered = await prisma.order.findFirstOrThrow({
        where: {
          vendorId: vendorA,
          status: 'delivered',
          createdAt: riyadh('2025-03-12T10:00'),
        },
      });
      const partial = await refund(delivered.id, 2_500n);
      try {
        const kpis = (
          await get('/v1/admin/dashboard/kpis', admin, {
            from: '2025-03-12',
            to: '2025-03-12',
          }).expect(200)
        ).body as {
          ordersCount: number;
          netSalesHalalas: number;
          averageOrderValueHalalas: number;
        };
        // Only this suite's orders are placed on 12 March 2025, so the platform figures are its own.
        const overview = (
          await get('/v1/admin/dashboard/overview', admin).expect(200)
        ).body as Overview;
        expect(kpis.ordersCount).toBe(4);
        expect(kpis.netSalesHalalas).toBe(132_500);
        expect(overview.orders.today).toBe(kpis.ordersCount);
        expect(overview.revenue.todayHalalas).toBe(kpis.netSalesHalalas);
        expect(overview.averageOrderValue.todayHalalas).toBe(
          kpis.averageOrderValueHalalas,
        );
      } finally {
        await prisma.orderRefund.delete({ where: { id: partial.id } });
      }
    });

    it('is the admin’s only', async () => {
      const query = { from: '2025-03-01', to: '2025-03-12' };
      await get('/v1/admin/dashboard/kpis', null, query).expect(401);
      const vendor = await get(
        '/v1/admin/dashboard/kpis',
        ownerA,
        query,
      ).expect(403);
      expect(codeOf(vendor.body)).toBe('FORBIDDEN');
    });
  });
});
