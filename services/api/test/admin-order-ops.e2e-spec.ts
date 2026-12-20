import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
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

type Board = {
  date: string;
  columns: { status: string; orders: { number: string }[] }[];
};

/**
 * The admin's orders board, CSV export (ADM-DSH-2, issue #114) and the courier on an
 * order's detail, on the real database. Every request names this suite's store, so
 * other suites' orders never show.
 */
describe('Admin order operations (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let owner: TestUser;
  let customer: TestUser;
  let vendorId: string;
  const ids: Record<string, string> = {};
  const tag = Date.now().toString(36).toUpperCase();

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
    journey = new VendorJourney(app, sms, storage);
    const vendor = await journey.approvedVendor('order-ops');
    admin = vendor.admin;
    owner = vendor.owner;
    vendorId = vendor.vendorId;
    customer = await journey.customer('order-ops-customer');

    // Due on the 20th: two new orders (placed out of order) and a confirmed one.
    ids.second = await save('2', 'new', '2025-05-19T09:00', '2025-05-20');
    ids.first = await save('1', 'new', '2025-05-19T08:00', '2025-05-20', {
      customerName: '=HYPERLINK("x")',
    });
    ids.third = await save('3', 'confirmed', '2025-05-19T10:00', '2025-05-20');
    // Due another day, placed on the 25th.
    ids.later = await save('4', 'new', '2025-05-25T10:00', '2025-05-26');

    // A courier recorded on the first order's shipment (as AssignShipmentUseCase does).
    await prisma.shipment.create({
      data: {
        orderId: ids.first,
        vendorId,
        provider: 'manual',
        status: 'assigned',
        courierName: 'أبو فهد',
        courierPhone: '+966500000009',
        codAmountHalalas: 25_000n,
        pickupPoint: {
          kind: 'vendor',
          id: vendorId,
          name: 'Store',
          phone: null,
          latitude: null,
          longitude: null,
          address: null,
        },
        deliveryAddress: {
          name: 'Customer',
          phone: customer.phone,
          latitude: 21.6,
          longitude: 39.9,
          city: null,
          district: null,
          street: null,
          building: null,
          instructions: null,
        },
      },
    });
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await prisma.shipment.deleteMany({ where: { vendorId } });
    await prisma.order.deleteMany({ where: { vendorId } });
    await journey.cleanUp();
    await app.close();
  });

  /** Saves an order of 250.00, cash on delivery, placed at `placed` (Riyadh). */
  async function save(
    suffix: string,
    status: OrderStatus,
    placed: string,
    fulfilmentDate: string,
    overrides: { customerName?: string } = {},
  ): Promise<string> {
    const order = await prisma.order.create({
      data: {
        number: `JZ-E2E-${tag}-O${suffix}`,
        userId: customer.userId,
        vendorId,
        status,
        orderType: 'ready_meat',
        fulfilmentMethod: 'pickup',
        fulfilmentDate: new Date(`${fulfilmentDate}T00:00:00Z`),
        paymentMethod: 'cod',
        subtotalHalalas: 25_000n,
        vatHalalas: 0n,
        totalHalalas: 25_000n,
        deliveryFeeHalalas: 0,
        commissionBasisPoints: 1250,
        customerName: overrides.customerName ?? 'عبدالله, الحربي',
        customerPhone: customer.phone,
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
        createdAt: riyadh(placed),
      },
    });
    return order.id;
  }

  const get = (path: string, user: TestUser | null, query = {}) => {
    const req = journey.http.get(path).query(query);
    return user === null
      ? req
      : req.set('Authorization', `Bearer ${user.accessToken}`);
  };
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;
  const number = (suffix: string) => `JZ-E2E-${tag}-O${suffix}`;

  describe('board', () => {
    it('puts a day’s orders in a column per status, oldest first', async () => {
      const res = await get('/v1/admin/orders/board', admin, {
        date: '2025-05-20',
        vendorId,
      }).expect(200);
      const board = res.body as Board;

      expect(board.date).toBe('2025-05-20');
      expect(board.columns).toHaveLength(12);
      const column = (status: string) =>
        board.columns
          .find((one) => one.status === status)
          ?.orders.map((order) => order.number);
      expect(column('new')).toEqual([number('1'), number('2')]);
      expect(column('confirmed')).toEqual([number('3')]);
      expect(column('preparing')).toEqual([]);
    });

    it('refuses a malformed store and is the admin’s only', async () => {
      await get('/v1/admin/orders/board', admin, {
        date: '2025-05-20',
        vendorId: 'x',
      }).expect(400);
      await get('/v1/admin/orders/board', owner, { date: '2025-05-20' }).expect(
        403,
      );
    });
  });

  describe('export', () => {
    it('exports the orders placed in the days as CSV, oldest first, Excel-safe', async () => {
      const res = await get('/v1/admin/orders/export', admin, {
        from: '2025-05-19',
        to: '2025-05-19',
        vendorId,
      }).expect(200);
      const body = res.body as { fileName: string; content: string };

      expect(body.fileName).toBe('jazlah-orders-2025-05-19-2025-05-19.csv');
      const lines = body.content.split('\r\n');
      expect(lines[0]).toBe(
        '\uFEFFnumber,placedAt,status,vendor,customerName,customerPhone,orderType,fulfilment,fulfilmentDate,paymentMethod,items,totalHalalas',
      );
      expect(lines.slice(1)).toEqual([
        `${number('1')},2025-05-19 08:00,new,متجر,"'=HYPERLINK(""x"")",'${customer.phone},ready_meat,pickup,2025-05-20,cod,0,25000`,
        `${number('2')},2025-05-19 09:00,new,متجر,"عبدالله, الحربي",'${customer.phone},ready_meat,pickup,2025-05-20,cod,0,25000`,
        `${number('3')},2025-05-19 10:00,confirmed,متجر,"عبدالله, الحربي",'${customer.phone},ready_meat,pickup,2025-05-20,cod,0,25000`,
        '',
      ]);
    });

    it('narrows by status', async () => {
      const res = await get('/v1/admin/orders/export', admin, {
        from: '2025-05-01',
        to: '2025-05-31',
        vendorId,
        status: 'confirmed',
      }).expect(200);
      const rows = (res.body as { content: string }).content
        .split('\r\n')
        .slice(1, -1);
      expect(rows.map((row) => row.split(',')[0])).toEqual([number('3')]);
    });

    it('refuses more than 31 days or a backwards range', async () => {
      const long = await get('/v1/admin/orders/export', admin, {
        from: '2025-05-01',
        to: '2025-06-01', // 32 days with both included; 2025-05-31 (31 days) is allowed
      }).expect(400);
      expect(long.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'to', constraints: ['maxRange'] }],
      });
      const backwards = await get('/v1/admin/orders/export', admin, {
        from: '2025-05-02',
        to: '2025-05-01',
      }).expect(400);
      expect(backwards.body).toMatchObject({
        details: [{ field: 'to', constraints: ['minRange'] }],
      });
    });

    it('is the admin’s only', async () => {
      const query = { from: '2025-05-19', to: '2025-05-19' };
      await get('/v1/admin/orders/export', null, query).expect(401);
      const res = await get('/v1/admin/orders/export', customer, query).expect(
        403,
      );
      expect(codeOf(res.body)).toBe('FORBIDDEN');
    });
  });

  describe('courier', () => {
    const courier = { name: 'أبو فهد', phone: '+966500000009' };

    it('shows the recorded courier on the order to the customer, the store and the admin', async () => {
      const mine = await get(
        `/v1/customer/orders/${ids.first}`,
        customer,
      ).expect(200);
      expect(mine.body).toMatchObject({ courier });
      const store = await get(`/v1/vendor/orders/${ids.first}`, owner).expect(
        200,
      );
      expect(store.body).toMatchObject({ courier });
      const admins = await get(`/v1/admin/orders/${ids.first}`, admin).expect(
        200,
      );
      expect(admins.body).toMatchObject({ courier });
    });

    it('is null before a courier is recorded', async () => {
      const res = await get(
        `/v1/customer/orders/${ids.second}`,
        customer,
      ).expect(200);
      expect(res.body).toMatchObject({ courier: null });
    });
  });
});
