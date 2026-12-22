import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { OrderStatus } from '@infra/database/generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type ComplaintBody = {
  id: string;
  number: string;
  orderNumber: string;
  status: string;
  photoUrls: string[];
  adminReply: string | null;
};
type AdminComplaintBody = {
  id: string;
  status: string;
  assignee: { id: string; name: string } | null;
  resolvedBy: { id: string } | null;
  order: { id: string; vendorId: string; totalHalalas: number };
};

const HOUR_MS = 3_600_000;

/**
 * Complaints end to end (CAN-API-1): the `complaints` flag, a complaint with a private
 * photo inside the window and COMPLAINT_WINDOW_CLOSED outside it, the Idempotency-Key,
 * the customer's own list only, and the admin queue: assigning, resolving with a refund
 * to the card (final, audited, REFUND_EXCEEDS_PAID above what was paid, and the
 * customer's notification in the outbox). The flag is on the shared settings row, so the suite runs in the serial phase
 * and puts it back.
 */
describe('Complaints (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let customer: TestUser;
  let other: TestUser;
  let vendorId: string;
  let savedFeatures: unknown = {};
  let windowHours = 48;
  const tag = randomUUID().slice(0, 8);
  let counter = 0;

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
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true, complaintWindowHours: true },
    });
    savedFeatures = settings?.features ?? {};
    windowHours = settings?.complaintWindowHours ?? windowHours;
    await setFlag(true);
    const vendor = await journey.approvedVendor('complaints');
    admin = vendor.admin;
    vendorId = vendor.vendorId;
    customer = await journey.customer('complaints');
    other = await journey.customer('complaints-other');
  });

  afterAll(async () => {
    if (app === undefined) return;
    await prisma.complaint.deleteMany({ where: { vendorId } });
    await prisma.outboxEvent.deleteMany({
      where: {
        sourceKey: { startsWith: 'complaint:' },
        payload: { path: ['userId'], equals: customer?.userId },
      },
    });
    await prisma.auditLog.deleteMany({
      where: { action: { startsWith: 'complaints.' }, actorId: admin?.userId },
    });
    await prisma.paymentLedgerEntry.deleteMany({
      where: { payment: { order: { vendorId } } },
    });
    await prisma.orderRefund.deleteMany({ where: { order: { vendorId } } });
    await prisma.payment.deleteMany({ where: { order: { vendorId } } });
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: customer?.userId } },
    });
    await prisma.wallet.deleteMany({ where: { userId: customer?.userId } });
    await prisma.auditLog.deleteMany({
      where: { action: { startsWith: 'refunds.' }, actorId: admin?.userId },
    });
    await prisma.order.deleteMany({ where: { vendorId } });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await journey.cleanUp();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = jsonb_set("features", '{complaints}', ${on ? 'true' : 'false'}::jsonb)
    WHERE "singleton"`;
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;

  /** Saves an order of the customer whose last history entry is `status`, `hoursAgo` ago. */
  async function order(status: OrderStatus, hoursAgo: number): Promise<string> {
    counter += 1;
    const at = new Date(Date.now() - hoursAgo * HOUR_MS);
    const saved = await prisma.order.create({
      data: {
        number: `JZ-E2E-${tag}-${counter}`,
        userId: customer.userId,
        vendorId,
        status,
        orderType: 'ready_meat',
        fulfilmentMethod: 'pickup',
        fulfilmentDate: new Date('2026-12-05T00:00:00Z'),
        paymentMethod: 'mada',
        subtotalHalalas: 100_000n,
        vatHalalas: 0n,
        totalHalalas: 100_000n,
        deliveryFeeHalalas: 0,
        commissionBasisPoints: 1250,
        customerName: 'Customer',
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
        history: {
          create: [
            {
              toStatus: 'new',
              actorType: 'customer',
              createdAt: new Date(at.getTime() - HOUR_MS),
            },
            {
              fromStatus: 'new',
              toStatus: status,
              actorType: 'vendor',
              createdAt: at,
            },
          ],
        },
      },
    });
    return saved.id;
  }

  function complain(
    orderId: string,
    mediaIds: string[] = [],
    key: string = randomUUID(),
    user: TestUser = customer,
  ) {
    return http()
      .post(`/v1/customer/orders/${orderId}/complaints`)
      .set('Authorization', as(user))
      .set('Idempotency-Key', key)
      .send({
        type: 'product_quality',
        description: 'اللحم وصل بارد وريحته مو زينة',
        mediaIds,
      });
  }

  const canComplain = async (orderId: string) => {
    const response = await http()
      .get(`/v1/customer/orders/${orderId}`)
      .set('Authorization', as(customer))
      .expect(200);
    return (response.body as { canComplain: boolean }).canComplain;
  };

  // (#789) The order list item (OrderSummaryResponseDto) has no canComplain: only the detail is checked.
  it('answers canComplain for a delivered or collected order inside the window only (#789)', async () => {
    const delivered = await order('delivered', 1);
    const collected = await order('collected', 1);
    const late = await order('delivered', windowHours + 1);
    const confirmed = await order('confirmed', 1);

    expect(await canComplain(delivered)).toBe(true);
    expect(await canComplain(collected)).toBe(true);
    expect(await canComplain(late)).toBe(false);
    expect(await canComplain(confirmed)).toBe(false);
  });

  it('answers canComplain false while the complaints flag is off (#789)', async () => {
    const orderId = await order('delivered', 1);
    await setFlag(false);
    try {
      expect(await canComplain(orderId)).toBe(false);
    } finally {
      await setFlag(true);
    }
    expect(await canComplain(orderId)).toBe(true);
  });

  it('answers canComplain false while a complaint is open, and true once it is answered (#789)', async () => {
    const orderId = await order('delivered', 1);
    const created = (await complain(orderId).expect(201)).body as ComplaintBody;
    expect(await canComplain(orderId)).toBe(false);

    await http()
      .post(`/v1/admin/complaints/${created.id}/reject`)
      .set('Authorization', as(admin))
      .send({ replyToCustomer: 'راجعنا الطلب وما لقينا مشكلة' })
      .expect(200);
    expect(await canComplain(orderId)).toBe(true);
  });

  it('answers FEATURE_DISABLED while the flag is off', async () => {
    await setFlag(false);
    try {
      const response = await http()
        .get('/v1/customer/complaints')
        .set('Authorization', as(customer))
        .expect(404);
      expect(response.body).toMatchObject({ code: 'FEATURE_DISABLED' });
    } finally {
      await setFlag(true);
    }
  });

  it('takes a complaint with a private photo within the window, once per key', async () => {
    const orderId = await order('delivered', 1);
    const photo = await journey.uploadedFile(
      customer,
      'customer',
      'complaint.photo',
      'png',
    );
    const key = randomUUID();

    const first = await complain(orderId, [photo], key).expect(201);
    const body = first.body as ComplaintBody;
    expect(body).toMatchObject({ status: 'open', adminReply: null });
    expect(body.number).toMatch(/^C-\d+$/);
    expect(body.photoUrls).toHaveLength(1);

    const again = await complain(orderId, [photo], key).expect(201);
    expect((again.body as ComplaintBody).id).toBe(body.id);
    const reused = await http()
      .post(`/v1/customer/orders/${orderId}/complaints`)
      .set('Authorization', as(customer))
      .set('Idempotency-Key', key)
      .send({
        type: 'other',
        description: 'شي ثاني تمامًا عن الطلب',
        mediaIds: [],
      })
      .expect(422);
    expect(reused.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
    // One open complaint per order (A-26).
    const second = await complain(orderId).expect(409);
    expect(second.body).toMatchObject({
      code: 'COMPLAINT_ALREADY_OPEN',
      details: { complaintId: body.id },
    });

    await http()
      .get(`/v1/customer/complaints/${body.id}`)
      .set('Authorization', as(other))
      .expect(404);
  });

  it('takes a complaint without photos when mediaIds is left out or null', async () => {
    for (const mediaIds of [undefined, null]) {
      const orderId = await order('delivered', 1);
      const response = await http()
        .post(`/v1/customer/orders/${orderId}/complaints`)
        .set('Authorization', as(customer))
        .set('Idempotency-Key', randomUUID())
        .send({
          type: 'product_quality',
          description: 'اللحم وصل بارد وريحته مو زينة',
          ...(mediaIds === undefined ? {} : { mediaIds }),
        })
        .expect(201);
      expect((response.body as ComplaintBody).photoUrls).toEqual([]);
    }
  });

  it('is COMPLAINT_WINDOW_CLOSED after the window and before delivery', async () => {
    const late = await order('delivered', windowHours + 1);
    const early = await order('preparing', 1);

    for (const orderId of [late, early]) {
      const response = await complain(orderId).expect(409);
      expect(response.body).toMatchObject({ code: 'COMPLAINT_WINDOW_CLOSED' });
    }
  });

  it('refuses another customer’s photo and order', async () => {
    const orderId = await order('collected', 1);
    const foreign = await journey.uploadedFile(
      other,
      'customer',
      'complaint.photo',
      'png',
    );

    const photo = await complain(orderId, [foreign]).expect(400);
    expect(photo.body).toMatchObject({
      details: [{ field: 'mediaIds', constraints: ['isComplaintPhoto'] }],
    });
    await complain(orderId, [], randomUUID(), other).expect(404);
  });

  it('refunds a delivered COD order’s collected cash to the wallet, and says so on the complaint (QA M-12, M-15)', async () => {
    // A COD order of 7,634 of which 1,500 came from the wallet; the courier collected 6,134.
    const orderId = await order('delivered', 2);
    await prisma.order.update({
      where: { id: orderId },
      data: {
        paymentMethod: 'cod',
        subtotalHalalas: 7_634n,
        totalHalalas: 7_634n,
        walletHalalas: 1_500,
      },
    });
    const shipment = await prisma.shipment.create({
      data: {
        orderId,
        vendorId,
        deliveryDate: new Date('2026-12-05T00:00:00Z'),
        provider: 'manual',
        status: 'delivered',
        pickupPoint: {},
        deliveryAddress: {},
        codAmountHalalas: 6_134n,
      },
    });
    await prisma.shipmentCashCollection.create({
      data: { shipmentId: shipment.id, amountHalalas: 6_134n },
    });
    const created = (await complain(orderId).expect(201)).body as ComplaintBody;
    const resolve = (body: object) =>
      http()
        .post(`/v1/admin/complaints/${created.id}/resolve`)
        .set('Authorization', as(admin))
        .send({ replyToCustomer: 'رجعنا لك المبلغ في المحفظة', ...body });

    const tooMuch = await resolve({
      refundHalalas: 7_635,
      destination: 'card',
    }).expect(422);
    expect(tooMuch.body).toMatchObject({
      code: 'REFUND_EXCEEDS_PAID',
      details: { refundableHalalas: 7_634 },
    });
    const resolved = await resolve({
      refundHalalas: 7_634,
      destination: 'card',
    }).expect(200);

    expect(resolved.body).toMatchObject({
      refundHalalas: 7_634,
      refundDestination: 'wallet',
      order: { refundableHalalas: 0 },
    });
    expect(
      await prisma.orderRefund.findMany({
        where: { orderId },
        select: { amountHalalas: true, destination: true, status: true },
      }),
    ).toEqual([
      { amountHalalas: 7_634n, destination: 'wallet', status: 'succeeded' },
    ]);
    // The wallet flag is off in this suite, so the balance is read from its row.
    const wallet = await prisma.wallet.findUnique({
      where: { userId: customer.userId },
    });
    expect(Number(wallet?.balanceHalalas)).toBe(7_634);
    const mine = await http()
      .get(`/v1/customer/complaints/${created.id}`)
      .set('Authorization', as(customer))
      .expect(200);
    expect(mine.body).toMatchObject({ refundDestination: 'wallet' });
  });

  it('refunds a collected pickup COD order’s counter cash to the wallet (QA M-15)', async () => {
    const orderId = await order('collected', 1);
    await prisma.order.update({
      where: { id: orderId },
      data: { paymentMethod: 'cod' },
    });
    const created = (await complain(orderId).expect(201)).body as ComplaintBody;
    const resolved = await http()
      .post(`/v1/admin/complaints/${created.id}/resolve`)
      .set('Authorization', as(admin))
      .send({
        replyToCustomer: 'رجعنا لك المبلغ في المحفظة',
        refundHalalas: 100_000,
        destination: 'card',
      })
      .expect(200);
    expect(resolved.body).toMatchObject({
      refundHalalas: 100_000,
      refundDestination: 'wallet',
      order: { refundableHalalas: 0 },
    });
  });

  it('lists the assignees to anyone with the complaints area: active staff holding it, id and name only (QA U-22)', async () => {
    // The one owner role (a seeded row, not this test's to delete).
    const ownerRole = await prisma.staffRole.findFirstOrThrow({
      where: { isOwner: true },
    });
    const roles = await Promise.all(
      [['complaints'], ['orders']].map((permissions, i) =>
        prisma.staffRole.create({
          data: { nameAr: `دور ${tag} ${i}`, nameEn: `Role ${i}`, permissions },
        }),
      ),
    );
    const member = async (
      label: string,
      roleId: string,
      deactivatedAt: Date | null = null,
    ) => {
      const phone = journey.phone(`assignee-${label}`);
      const user = await journey.signIn(phone, 'customer');
      await prisma.userAccess.create({
        data: { userId: user.userId, audience: 'admin', deactivatedAt },
      });
      await prisma.staffMember.create({
        data: {
          userId: user.userId,
          name: `${label} ${tag}`,
          roleId,
          deactivatedAt,
        },
      });
      return deactivatedAt === null ? journey.signIn(phone, 'admin') : user;
    };
    try {
      const owner = await member('owner', ownerRole.id);
      const handler = await member('handler', roles[0].id);
      const ordersDesk = await member('orders', roles[1].id);
      const gone = await member('gone', roles[0].id, new Date());

      // Without `staff`, the staff list is closed to the handler, the picker is not.
      await http()
        .get('/v1/admin/staff')
        .set('Authorization', as(handler))
        .expect(403);
      const response = await http()
        .get('/v1/admin/complaints/assignees')
        .set('Authorization', as(handler))
        .expect(200);
      const mine = (response.body as { id: string; name: string }[]).filter(
        (item) => item.name.endsWith(tag),
      );
      expect(mine).toEqual([
        { id: handler.userId, name: `handler ${tag}` },
        { id: owner.userId, name: `owner ${tag}` },
      ]);
      for (const item of response.body as object[]) {
        expect(Object.keys(item).sort()).toEqual(['id', 'name']);
      }
      expect(
        (response.body as { id: string }[]).map((item) => item.id),
      ).not.toContain(gone.userId);

      const refused = await http()
        .get('/v1/admin/complaints/assignees')
        .set('Authorization', as(ordersDesk))
        .expect(403);
      expect(refused.body).toMatchObject({ code: 'PERMISSION_DENIED' });
      await http()
        .get('/v1/admin/complaints/assignees')
        .set('Authorization', as(customer))
        .expect(403);
      await http().get('/v1/admin/complaints/assignees').expect(401);
    } finally {
      await prisma.staffMember.deleteMany({
        where: { name: { endsWith: tag } },
      });
      await prisma.staffRole.deleteMany({
        where: { id: { in: roles.map((role) => role.id) } },
      });
    }
  });

  it('assigns only staff who can open complaints, and audits the assignees by name (QA F-1, F-2)', async () => {
    const roles = await Promise.all(
      [['complaints'], ['orders']].map((permissions, i) =>
        prisma.staffRole.create({
          data: {
            nameAr: `دور ${tag} أ${i}`,
            nameEn: `Role a${i}`,
            permissions,
          },
        }),
      ),
    );
    const member = async (label: string, roleId: string) => {
      const user = await journey.signIn(
        journey.phone(`assign-${label}`),
        'customer',
      );
      await prisma.userAccess.create({
        data: { userId: user.userId, audience: 'admin' },
      });
      await prisma.staffMember.create({
        data: { userId: user.userId, name: `${label} ${tag}`, roleId },
      });
      return user;
    };
    try {
      const handler = await member('assign-handler', roles[0].id);
      const ordersDesk = await member('assign-orders', roles[1].id);
      const orderId = await order('delivered', 2);
      const created = (await complain(orderId).expect(201))
        .body as ComplaintBody;
      const assign = (staffUserId: string | null) =>
        http()
          .post(`/v1/admin/complaints/${created.id}/assign`)
          .set('Authorization', as(admin))
          .send({ staffUserId });

      const refused = await assign(ordersDesk.userId).expect(422);
      expect(refused.body).toMatchObject({
        code: 'COMPLAINT_ASSIGNEE_NOT_ALLOWED',
      });
      expect(
        await prisma.complaint.findUnique({
          where: { id: created.id },
          select: { assigneeId: true },
        }),
      ).toEqual({ assigneeId: null });

      const assigned = await assign(handler.userId).expect(200);
      expect((assigned.body as AdminComplaintBody).assignee).toEqual({
        id: handler.userId,
        name: `assign-handler ${tag}`,
      });
      await assign(null).expect(200);

      const entries = await prisma.auditLog.findMany({
        where: {
          entityId: created.id,
          action: 'complaints.complaint.assigned',
        },
        select: { before: true, after: true, metadata: true },
      });
      // Two entries may share a millisecond: compare them in any order.
      expect(entries).toHaveLength(2);
      expect(entries).toEqual(
        expect.arrayContaining([
          {
            before: { assignee: null },
            after: { assignee: `assign-handler ${tag}` },
            metadata: { assigneeIdBefore: null, assigneeId: handler.userId },
          },
          {
            before: { assignee: `assign-handler ${tag}` },
            after: { assignee: null },
            metadata: { assigneeIdBefore: handler.userId, assigneeId: null },
          },
        ]),
      );
    } finally {
      await prisma.staffMember.deleteMany({
        where: { name: { endsWith: tag } },
      });
      await prisma.staffRole.deleteMany({
        where: { id: { in: roles.map((role) => role.id) } },
      });
    }
  });

  it('lets an admin assign and resolve it once, notifying the customer', async () => {
    const orderId = await order('delivered', 2);
    const created = (await complain(orderId).expect(201)).body as ComplaintBody;

    const assigned = await http()
      .post(`/v1/admin/complaints/${created.id}/assign`)
      .set('Authorization', as(admin))
      .send({ staffUserId: admin.userId })
      .expect(200);
    // An admin without a staff row (admin:create, the seeds) is named by their phone.
    expect((assigned.body as AdminComplaintBody).assignee).toEqual({
      id: admin.userId,
      name: admin.phone,
    });
    const mine = await http()
      .get(`/v1/customer/complaints/${created.id}`)
      .set('Authorization', as(customer))
      .expect(200);
    expect(mine.body).toMatchObject({ status: 'in_review' });

    await prisma.payment.create({
      data: {
        orderId,
        provider: 'fake',
        method: 'mada',
        amountHalalas: 100_000n,
        status: 'captured',
        providerRef: `complaints-${tag}-${orderId}`,
        idempotencyKey: randomUUID(),
      },
    });
    const resolve = (body: object) =>
      http()
        .post(`/v1/admin/complaints/${created.id}/resolve`)
        .set('Authorization', as(admin))
        .send({ replyToCustomer: 'نعتذر منك، رجعنا لك المبلغ', ...body });
    const nowhere = await resolve({ refundHalalas: 5_000 }).expect(400);
    expect(nowhere.body).toMatchObject({
      details: [{ field: 'destination' }],
    });
    const tooMuch = await resolve({
      refundHalalas: 100_001,
      destination: 'card',
    }).expect(422);
    expect(tooMuch.body).toMatchObject({
      code: 'REFUND_EXCEEDS_PAID',
      details: { refundableHalalas: 100_000 },
    });

    const resolved = await resolve({
      refundHalalas: 5_000,
      destination: 'card',
    }).expect(200);
    expect(resolved.body).toMatchObject({
      refundHalalas: 5_000,
      refundDestination: 'card',
      order: { refundableHalalas: 95_000 },
    });
    expect(
      await prisma.orderRefund.findMany({
        where: { orderId },
        select: { amountHalalas: true, destination: true, status: true },
      }),
    ).toEqual([
      { amountHalalas: 5_000n, destination: 'original', status: 'pending' },
    ]);
    expect(resolved.body).toMatchObject({
      status: 'resolved',
      resolvedBy: { id: admin.userId },
      order: { id: orderId, vendorId, totalHalalas: 100_000 },
    });
    const notice = await prisma.outboxEvent.findUnique({
      where: { sourceKey: `complaint:${created.id}:resolved` },
    });
    expect(notice?.payload).toMatchObject({
      userId: customer.userId,
      orderId,
      kind: 'complaint_resolved',
    });

    const twice = await http()
      .post(`/v1/admin/complaints/${created.id}/reject`)
      .set('Authorization', as(admin))
      .send({ replyToCustomer: 'متأخر' })
      .expect(409);
    expect(twice.body).toMatchObject({ code: 'COMPLAINT_NOT_OPEN' });
    // Once it is answered, the order can get a new complaint.
    await complain(orderId).expect(201);

    const queue = await http()
      .get('/v1/admin/complaints')
      .query({ vendorId, status: 'resolved', q: created.number })
      .set('Authorization', as(admin))
      .expect(200);
    // `q` matches part of a number, so another resolved complaint whose number contains this one may be listed too.
    const items = (queue.body as { items: AdminComplaintBody[] }).items;
    expect(items.map((item) => item.id)).toContain(created.id);
    expect(items.every((item) => item.status === 'resolved')).toBe(true);
  });
});
