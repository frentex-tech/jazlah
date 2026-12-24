import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { PrismaService } from '@infra/database/prisma.service';
import type { OrderStatus } from '@infra/database/generated/prisma/enums';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { SyncRefundPendingUseCase } from '@modules/orders';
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
        deliveryDate: new Date('2025-05-20T00:00:00Z'),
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
    await prisma.complaint.deleteMany({ where: { vendorId } });
    await prisma.shipment.deleteMany({ where: { vendorId } });
    const payment = { order: { vendorId } };
    await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
    await prisma.orderRefund.deleteMany({ where: { order: { vendorId } } });
    await prisma.payment.deleteMany({ where: payment });
    await prisma.auditLog.deleteMany({
      where: {
        action: {
          in: [
            'orders.order.internal_note_changed',
            'delivery.order.rescheduled',
          ],
        },
        actorId: admin.userId,
      },
    });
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
    overrides: {
      customerName?: string;
      data?: Partial<Prisma.OrderUncheckedCreateInput>;
    } = {},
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
        ...overrides.data,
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
        '\uFEFFرقم الطلب,وقت الطلب,الحالة,المتجر,العميل,جوال العميل,نوع الطلب,طريقة الاستلام,تاريخ الاستلام,طريقة الدفع,عدد المنتجات,' +
          'المجموع الفرعي (ر.س),رسوم التوصيل (ر.س),خصم الكوبون (ر.س),خصم النقاط (ر.س),الإجمالي (ر.س),ضريبة القيمة المضافة (ر.س),المدفوع من المحفظة (ر.س),المدفوع بالبطاقة أو نقدًا (ر.س),المسترد (ر.س)',
      );
      // COD orders awaiting confirmation: no cash collected yet (QA R-M-1).
      const money = '250.00,0.00,0.00,0.00,250.00,0.00,0.00,0.00,0.00';
      // The phone is local, with no formula escape (QA P-9).
      const rest = `0${customer.phone.slice('+966'.length)},لحوم جاهزة,استلام من المتجر,2025-05-20,عند الاستلام,0,${money}`;
      expect(lines.slice(1)).toEqual([
        `${number('1')},2025-05-19 08:00,بانتظار التأكيد,متجر,"'=HYPERLINK(""x"")",${rest}`,
        `${number('2')},2025-05-19 09:00,بانتظار التأكيد,متجر,"عبدالله, الحربي",${rest}`,
        `${number('3')},2025-05-19 10:00,جديد,متجر,"عبدالله, الحربي",${rest}`,
        '',
      ]);
    });

    it('reconciles an order’s money to the halala, in English with lang=en (QA M-13, U-16)', async () => {
      // 970.00 + 25.00 delivery − 50.00 coupon − 15.00 points = 930.00; 300.00 taken from
      // the wallet, 50.00 given back: 250.00 kept, 680.00 by card.
      const id = await save(
        '5',
        'delivered',
        '2025-05-21T10:00',
        '2025-05-22',
        {
          data: {
            paymentMethod: 'mada',
            subtotalHalalas: 97_000n,
            deliveryFeeHalalas: 2_500,
            discountHalalas: 5_000n,
            pointsDiscountHalalas: 1_500n,
            totalHalalas: 93_000n,
            vatHalalas: 12_130n,
            walletHalalas: 30_000,
            walletRestoredHalalas: 5_000,
          },
        },
      );
      const refund = (amountHalalas: bigint, status: 'succeeded' | 'failed') =>
        prisma.orderRefund.create({
          data: {
            orderId: id,
            userId: customer.userId,
            amountHalalas,
            destination: 'wallet',
            status,
            reason: 'e2e',
          },
        });
      await refund(12_000n, 'succeeded');
      await refund(5_000n, 'failed');

      const res = await get('/v1/admin/orders/export', admin, {
        from: '2025-05-21',
        to: '2025-05-21',
        vendorId,
        lang: 'en',
      }).expect(200);
      const [header, row] = (res.body as { content: string }).content.split(
        '\r\n',
      );

      expect(header).toBe(
        '\uFEFFOrder number,Placed at,Status,Store,Customer,Customer phone,Order type,Fulfilment,Fulfilment date,Payment method,Items,' +
          'Subtotal (SAR),Delivery fee (SAR),Coupon discount (SAR),Points discount (SAR),Total (SAR),VAT (SAR),Paid from wallet (SAR),Paid by card or cash (SAR),Refunded (SAR)',
      );
      expect(row).toBe(
        `${number('5')},2025-05-21 10:00,Delivered,Store,"عبدالله, الحربي",0${customer.phone.slice('+966'.length)},Ready meat,Store pickup,2025-05-22,mada card,0,` +
          '970.00,25.00,50.00,15.00,930.00,121.30,250.00,680.00,120.00',
      );
    });

    it('refuses an unknown lang', async () => {
      const res = await get('/v1/admin/orders/export', admin, {
        from: '2025-05-21',
        to: '2025-05-21',
        lang: 'fr',
      }).expect(400);
      expect(res.body).toMatchObject({
        details: [{ field: 'lang', constraints: ['isIn'] }],
      });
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

    it('takes 31 days with both included and refuses 32 or a backwards range (QA M-14)', async () => {
      await get('/v1/admin/orders/export', admin, {
        from: '2025-05-01',
        to: '2025-05-31',
        vendorId,
      }).expect(200);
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

  describe('internal note, refund-pending view and timeline (ADM-DSH-2 gap)', () => {
    const patchNote = (
      orderId: string,
      user: TestUser | null,
      body: object,
    ) => {
      const req = journey.http
        .patch(`/v1/admin/orders/${orderId}/internal-note`)
        .send(body);
      return user === null
        ? req
        : req.set('Authorization', `Bearer ${user.accessToken}`);
    };

    it('sets, shows to admins only, audits and clears the internal note', async () => {
      const res = await patchNote(ids.third, admin, {
        note: '  العميل طلب الاتصال قبل التجهيز  ',
      }).expect(200);
      expect(res.body).toMatchObject({
        internalNote: 'العميل طلب الاتصال قبل التجهيز',
      });
      const detail = await get(`/v1/admin/orders/${ids.third}`, admin).expect(
        200,
      );
      expect(detail.body).toMatchObject({
        internalNote: 'العميل طلب الاتصال قبل التجهيز',
      });
      // The PATCH answers the full admin detail, as GET does (QA H-4).
      expect(res.body).toEqual(detail.body);
      // The same note again: no audit entry (QA H-5).
      await patchNote(ids.third, admin, {
        note: ' العميل طلب الاتصال قبل التجهيز ',
      }).expect(200);
      const mine = await get(
        `/v1/customer/orders/${ids.third}`,
        customer,
      ).expect(200);
      expect(mine.body).toMatchObject({ internalNote: null });
      const store = await get(`/v1/vendor/orders/${ids.third}`, owner).expect(
        200,
      );
      expect(store.body).toMatchObject({ internalNote: null });

      const long = await patchNote(ids.third, admin, {
        note: 'x'.repeat(1001),
      }).expect(400);
      expect(long.body).toMatchObject({ details: [{ field: 'note' }] });
      await patchNote(ids.third, admin, {}).expect(400);
      await patchNote(ids.third, customer, { note: 'x' }).expect(403);
      await patchNote(ids.third, null, { note: 'x' }).expect(401);
      await patchNote('00000000-0000-4000-8000-000000000000', admin, {
        note: 'x',
      }).expect(404);

      await patchNote(ids.third, admin, { note: '' }).expect(200);
      const cleared = await get(`/v1/admin/orders/${ids.third}`, admin).expect(
        200,
      );
      expect(cleared.body).toMatchObject({ internalNote: null });
      const audit = await prisma.auditLog.findMany({
        where: {
          action: 'orders.order.internal_note_changed',
          entityId: ids.third,
        },
        select: { actorId: true, before: true, after: true },
      });
      expect(audit).toHaveLength(2);
      expect(audit).toEqual(
        expect.arrayContaining([
          {
            actorId: admin.userId,
            before: { internalNote: null },
            after: { internalNote: 'العميل طلب الاتصال قبل التجهيز' },
          },
          {
            actorId: admin.userId,
            before: { internalNote: 'العميل طلب الاتصال قبل التجهيز' },
            after: { internalNote: null },
          },
        ]),
      );
    });

    it('lists only returned or cancelled orders with something left to refund', async () => {
      // A wallet part still held: refundable. Placed in June, away from the board and export days.
      const heldCancelled = await save(
        'R1',
        'cancelled',
        '2025-06-10T10:00',
        '2025-06-11',
        {
          data: { walletHalalas: 5_000 },
        },
      );
      const heldReturned = await save(
        'R2',
        'returned',
        '2025-06-10T11:00',
        '2025-06-11',
        {
          data: { walletHalalas: 3_000 },
        },
      );
      // Its wallet part came back: nothing left.
      await save('R3', 'cancelled', '2025-06-10T12:00', '2025-06-11', {
        data: { walletHalalas: 5_000, walletRestoredHalalas: 5_000 },
      });
      // Holds money but is not finished.
      await save('R4', 'delivered', '2025-06-10T13:00', '2025-06-11', {
        data: { walletHalalas: 5_000 },
      });
      // All of its wallet part was refunded.
      const refunded = await save(
        'R5',
        'cancelled',
        '2025-06-10T14:00',
        '2025-06-11',
        {
          data: { walletHalalas: 2_000 },
        },
      );
      await prisma.orderRefund.create({
        data: {
          orderId: refunded,
          userId: customer.userId,
          amountHalalas: 2_000n,
          destination: 'wallet',
          status: 'succeeded',
          reason: 'e2e',
        },
      });

      // Rows written directly: synced as every money move does (QA H-8).
      const rows = await prisma.order.findMany({
        where: { vendorId },
        select: { id: true },
      });
      for (const { id } of rows) {
        await app.get(SyncRefundPendingUseCase).execute(id);
      }

      const res = await get('/v1/admin/orders', admin, {
        vendorId,
        refundPending: 'true',
      }).expect(200);
      expect(
        (
          res.body as { items: { id: string; refundPendingHalalas: number }[] }
        ).items.map((item) => [item.id, item.refundPendingHalalas]),
      ).toEqual([
        [heldReturned, 3_000],
        [heldCancelled, 5_000],
      ]);
      const returned = await get('/v1/admin/orders', admin, {
        vendorId,
        refundPending: 'true',
        status: 'returned',
      }).expect(200);
      expect(
        (returned.body as { items: { id: string }[] }).items.map(
          (item) => item.id,
        ),
      ).toEqual([heldReturned]);
      const detail = await get(
        `/v1/admin/orders/${heldCancelled}`,
        admin,
      ).expect(200);
      expect(detail.body).toMatchObject({ refundableHalalas: 5_000 });

      const all = await get('/v1/admin/orders', admin, {
        vendorId,
        refundPending: 'false',
      }).expect(200);
      expect((all.body as { items: unknown[] }).items.length).toBeGreaterThan(
        2,
      );
      const bad = await get('/v1/admin/orders', admin, {
        refundPending: 'yes',
      }).expect(400);
      expect(bad.body).toMatchObject({ details: [{ field: 'refundPending' }] });
    });

    it('merges the order’s history into one timeline, oldest first', async () => {
      const at = (minute: number) => new Date(Date.UTC(2025, 6, 1, 9, minute));
      const orderId = await save(
        'T1',
        'delivered',
        '2025-07-01T12:00',
        '2025-07-02',
        {
          data: { paymentMethod: 'mada', createdAt: at(0) },
        },
      );
      const moves: [
        OrderStatus | null,
        OrderStatus,
        'customer' | 'system' | 'admin',
        number,
      ][] = [
        [null, 'pending_payment', 'customer', 0],
        ['pending_payment', 'confirmed', 'system', 3],
        ['confirmed', 'delivered', 'admin', 8],
      ];
      for (const [fromStatus, toStatus, actorType, minute] of moves) {
        await prisma.orderStatusHistory.create({
          data: {
            orderId,
            fromStatus,
            toStatus,
            actorType,
            actorId:
              actorType === 'customer'
                ? customer.userId
                : actorType === 'admin'
                  ? admin.userId
                  : null,
            createdAt: at(minute),
          },
        });
      }
      await prisma.payment.create({
        data: {
          orderId,
          provider: 'fake',
          method: 'card',
          amountHalalas: 25_000n,
          status: 'failed',
          providerRef: `ops-${tag}-failed`,
          idempotencyKey: `ops-${tag}-failed`,
          createdAt: at(1),
          updatedAt: at(2),
        },
      });
      await prisma.payment.create({
        data: {
          orderId,
          provider: 'fake',
          method: 'mada',
          amountHalalas: 25_000n,
          status: 'captured',
          providerRef: `ops-${tag}-captured`,
          idempotencyKey: `ops-${tag}-captured`,
          createdAt: at(2),
          ledgerEntries: {
            create: {
              kind: 'capture',
              amountHalalas: 25_000n,
              createdAt: at(3),
            },
          },
        },
      });
      const place = {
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
      };
      await prisma.shipment.create({
        data: {
          orderId,
          vendorId,
          deliveryDate: new Date('2025-07-02T00:00:00Z'),
          provider: 'manual',
          status: 'cancelled',
          active: false,
          courierName: 'أبو فهد',
          courierPhone: '+966500000009',
          codAmountHalalas: 0n,
          createdAt: at(4),
          ...place,
          history: {
            create: [
              { fromStatus: null, toStatus: 'created', createdAt: at(4) },
              {
                fromStatus: 'created',
                toStatus: 'assigned',
                actorId: admin.userId,
                createdAt: at(5),
              },
              {
                fromStatus: 'assigned',
                toStatus: 'cancelled',
                actorId: admin.userId,
                createdAt: at(6),
              },
            ],
          },
        },
      });
      await prisma.shipment.create({
        data: {
          orderId,
          vendorId,
          deliveryDate: new Date('2025-07-02T00:00:00Z'),
          provider: 'manual',
          status: 'delivered',
          active: false,
          codAmountHalalas: 0n,
          createdAt: at(7),
          ...place,
          history: {
            create: [
              { fromStatus: null, toStatus: 'created', createdAt: at(7) },
            ],
          },
        },
      });
      // The reschedule as RescheduleDeliveryUseCase audits it: the new date (QA H-6).
      await prisma.auditLog.create({
        data: {
          actorId: admin.userId,
          action: 'delivery.order.rescheduled',
          entity: 'order',
          entityId: orderId,
          metadata: { fromDate: '2025-06-11', toDate: '2025-06-12' },
          createdAt: at(7),
        },
      });
      const complaint = await prisma.complaint.create({
        data: {
          userId: customer.userId,
          orderId,
          orderNumber: number('T1'),
          vendorId,
          reason: 'product_quality',
          text: 'اللحم ما كان طازج',
          mediaIds: [],
          status: 'resolved',
          resolvedById: admin.userId,
          resolvedAt: at(11),
          createdAt: at(9),
        },
      });
      await prisma.orderRefund.create({
        data: {
          orderId,
          userId: customer.userId,
          amountHalalas: 3_400n,
          destination: 'wallet',
          status: 'succeeded',
          reason: 'e2e',
          createdAt: at(10),
        },
      });

      const res = await get(`/v1/admin/orders/${orderId}`, admin).expect(200);
      const timeline = (
        res.body as {
          timeline: {
            at: string;
            kind: string;
            labelAr: string;
            labelEn: string;
            amountHalalas: number | null;
            actorName: string | null;
          }[];
        }
      ).timeline;
      const C = `C-${complaint.number}`;
      expect(
        timeline.map(({ kind, labelAr, amountHalalas, actorName }) => [
          kind,
          labelAr,
          amountHalalas,
          actorName,
        ]),
      ).toEqual([
        ['status_changed', 'الحالة: بانتظار الدفع', null, 'عبدالله, الحربي'],
        ['payment_failed', 'فشل الدفع (بطاقة ائتمان)', 25_000, null],
        ['status_changed', 'الحالة: جديد', null, null],
        ['payment_captured', 'تم الدفع (بطاقة مدى)', 25_000, null],
        ['courier_assigned', 'تعيين مندوب: أبو فهد', null, admin.phone],
        [
          'delivery_rescheduled',
          'إعادة جدولة التوصيل إلى الخميس 12 يونيو 2025',
          null,
          admin.phone,
        ],
        ['status_changed', 'الحالة: تم التسليم', null, admin.phone],
        ['complaint_opened', `شكوى جديدة ${C}`, null, 'عبدالله, الحربي'],
        ['refund_created', 'استرداد إلى المحفظة (تم)', 3_400, null],
        ['complaint_resolved', `حُلّت الشكوى ${C}`, null, admin.phone],
      ]);
      expect(timeline[0]).toMatchObject({
        at: at(0).toISOString(),
        labelEn: 'Status: Awaiting payment',
      });
      const mine = await get(`/v1/customer/orders/${orderId}`, customer).expect(
        200,
      );
      expect(mine.body).toMatchObject({ timeline: [] });
    });
  });
});
