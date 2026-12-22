import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type request from 'supertest';
import type { App } from 'supertest/types';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { PrismaService } from '@infra/database/prisma.service';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { MaterializeNotificationUseCase } from '@modules/notifications';
import { TransitionOrderUseCase } from '@modules/orders';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { holdRowLock } from './support/row-lock';
import { sent } from './support/sent-request';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type ShipmentBody = {
  id: string;
  orderId: string;
  vendorId: string;
  provider: string;
  status: string;
  courierName: string | null;
  courierPhone: string | null;
  codAmountHalalas: number;
};

type ShipmentPage = { items: ShipmentBody[]; nextCursor: string | null };
type SettlementBody = {
  id: string;
  status: string;
  totalHalalas: number;
  shipmentIds: string[];
};
type OutstandingBody = {
  totalHalalas: number;
  items: {
    shipmentId: string;
    orderId: string;
    amountHalalas: number;
    settlementId: string | null;
  }[];
};

const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [58, 22],
      [58.2, 22],
      [58.2, 22.2],
      [58, 22.2],
      [58, 22],
    ],
  ],
};
const INSIDE = { latitude: 22.1, longitude: 58.1 };
const COURIER = {
  courierName: 'مندوب التوصيل',
  courierPhone: '+966500000123',
};

/** Manual delivery against the real API, database transactions and both audiences. */
describe('Delivery and COD reconciliation (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let admin: TestUser;
  let owner: TestUser;
  let otherOwner: TestUser;
  let vendorId: string;
  let options: CatalogOptions;
  let productId: string;
  const vendorIds: string[] = [];
  const zoneIds: string[] = [];
  const settlementIds: string[] = [];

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
    const main = await vendors.approvedVendor('dlv98-main');
    const other = await vendors.approvedVendor('dlv98-other');
    admin = main.admin;
    owner = main.owner;
    otherOwner = other.owner;
    vendorId = main.vendorId;
    vendorIds.push(main.vendorId, other.vendorId);
    options = await catalog.options(admin);
    productId = await catalog.published(owner, admin, options);
    const zone = await vendors.http
      .post('/v1/admin/coverage-zones')
      .set(...bearer(admin))
      .send({
        name: { ar: 'منطقة التوصيل اليدوي', en: 'DLV98 manual delivery zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneIds.push((zone.body as { id: string }).id);
  });

  afterAll(async () => {
    if (app === undefined) return;
    const orders = await prisma.order.findMany({
      where: { vendorId: { in: vendorIds } },
      select: { id: true },
    });
    const shipments = await prisma.shipment.findMany({
      where: { orderId: { in: orders.map((order) => order.id) } },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: {
        entityId: {
          in: [
            ...orders.map((order) => order.id),
            ...shipments.map((shipment) => shipment.id),
            ...settlementIds,
            ...zoneIds,
          ],
        },
      },
    });
    await prisma.codSettlement.deleteMany({
      where: { id: { in: settlementIds } },
    });
    await prisma.order.deleteMany({ where: { vendorId: { in: vendorIds } } });
    await prisma.coverageZone.deleteMany({ where: { id: { in: zoneIds } } });
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
  });

  function bearer(user: TestUser): [string, string] {
    return ['Authorization', `Bearer ${user.accessToken}`];
  }

  async function placed(
    label: string,
    method: 'delivery' | 'pickup' = 'delivery',
  ): Promise<{ user: TestUser; order: PlacedOrderBody['order'] }> {
    const user = await checkout.namedCustomer(`dlv98-${label}`);
    await checkout.addToCart(user, productId, options, 1);
    await checkout.chooseFulfilment(
      user,
      method,
      'first',
      undefined,
      method === 'delivery' ? INSIDE : undefined,
    );
    const response = await checkout.place(user).expect(201);
    return { user, order: (response.body as PlacedOrderBody).order };
  }

  function moveOrder(id: string, status: string): request.Test {
    return vendors.http
      .post(`/v1/vendor/orders/${id}/transition`)
      .set(...bearer(owner))
      .send({ to: status });
  }

  async function shipmentOf(
    orderId: string,
    audience: 'admin' | 'vendor' = 'admin',
    user: TestUser = admin,
  ): Promise<ShipmentBody> {
    const response = await vendors.http
      .get(`/v1/${audience}/shipments`)
      .query({ orderId })
      .set(...bearer(user))
      .expect(200);
    const { items } = response.body as ShipmentPage;
    expect(items).toHaveLength(1);
    return items[0];
  }

  async function ready(label: string): Promise<{
    user: TestUser;
    order: PlacedOrderBody['order'];
    shipment: ShipmentBody;
  }> {
    const result = await placed(label);
    for (const status of ['confirmed', 'preparing', 'ready']) {
      await moveOrder(result.order.id, status).expect(200);
    }
    return { ...result, shipment: await shipmentOf(result.order.id) };
  }

  function assign(
    id: string,
    audience: 'admin' | 'vendor' = 'admin',
    user: TestUser = admin,
    body: object = COURIER,
  ): request.Test {
    return vendors.http
      .post(`/v1/${audience}/shipments/${id}/assign`)
      .set(...bearer(user))
      .send(body);
  }

  function moveShipment(
    id: string,
    status: string,
    audience: 'admin' | 'vendor' = 'admin',
    user: TestUser = admin,
  ): request.Test {
    return vendors.http
      .post(`/v1/${audience}/shipments/${id}/status`)
      .set(...bearer(user))
      .send({ status });
  }

  async function delivered(label: string): Promise<ShipmentBody> {
    const { shipment } = await ready(label);
    await assign(shipment.id).expect(200);
    for (const status of ['picked_up', 'in_transit', 'delivered']) {
      await moveShipment(shipment.id, status).expect(200);
    }
    return shipment;
  }

  function createSettlement(
    shipmentIds: string[],
    reference: string,
  ): request.Test {
    return vendors.http
      .post('/v1/admin/cod/settlements')
      .set(...bearer(admin))
      .send({
        provider: 'manual',
        reference: `dlv98-${reference}`,
        period: '2026-12',
        shipmentIds,
      });
  }

  async function outstanding(): Promise<OutstandingBody> {
    const response = await vendors.http
      .get('/v1/admin/cod/outstanding')
      .set(...bearer(admin))
      .expect(200);
    return response.body as OutstandingBody;
  }

  it('creates one shipment only when a delivery order becomes ready, with its COD amount', async () => {
    const { order } = await placed('ready-creation');
    for (const status of ['confirmed', 'preparing']) {
      await moveOrder(order.id, status).expect(200);
      expect(
        await prisma.shipment.count({ where: { orderId: order.id } }),
      ).toBe(0);
    }
    await moveOrder(order.id, 'ready').expect(200);
    const shipment = await shipmentOf(order.id);
    expect(shipment).toMatchObject({
      orderId: order.id,
      vendorId,
      provider: 'manual',
      status: 'created',
      codAmountHalalas: order.totalHalalas,
    });
    await moveOrder(order.id, 'ready').expect(409);
    expect(await prisma.shipment.count({ where: { orderId: order.id } })).toBe(
      1,
    );
  });

  it('does not create a shipment for pickup orders', async () => {
    const { order } = await placed('pickup', 'pickup');
    for (const status of ['confirmed', 'preparing', 'ready']) {
      await moveOrder(order.id, status).expect(200);
    }
    expect(await prisma.shipment.count({ where: { orderId: order.id } })).toBe(
      0,
    );
  });

  it('rolls back the shipment together with a ready transition', async () => {
    const { order } = await placed('rollback');
    for (const status of ['confirmed', 'preparing']) {
      await moveOrder(order.id, status).expect(200);
    }
    await expect(
      app.get(TransactionRunner).run(async () => {
        await app.get(TransitionOrderUseCase).execute(order.id, 'ready', {
          type: 'vendor',
          id: owner.userId,
          vendorId,
        });
        throw new AppError(ErrorCode.CONFLICT);
      }),
    ).rejects.toMatchObject({ code: ErrorCode.CONFLICT });
    expect(await prisma.shipment.count({ where: { orderId: order.id } })).toBe(
      0,
    );
    expect(
      await prisma.order.findUniqueOrThrow({ where: { id: order.id } }),
    ).toMatchObject({ status: 'preparing' });
    await moveOrder(order.id, 'ready').expect(200);
    expect(await prisma.shipment.count({ where: { orderId: order.id } })).toBe(
      1,
    );
  });

  it('serializes concurrent ready transitions and commits a single shipment', async () => {
    const { order } = await placed('concurrent-ready');
    for (const status of ['confirmed', 'preparing']) {
      await moveOrder(order.id, status).expect(200);
    }
    const lock = await holdRowLock(prisma, 'orders', order.id);
    let first!: ReturnType<typeof sent>;
    let second!: ReturnType<typeof sent>;
    try {
      first = sent(moveOrder(order.id, 'ready'));
      second = sent(moveOrder(order.id, 'ready'));
      await lock.waitForWaiters(2);
    } finally {
      await lock.release();
    }
    const responses = await Promise.all([first.response, second.response]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 409,
    ]);
    expect(await prisma.shipment.count({ where: { orderId: order.id } })).toBe(
      1,
    );
    expect(
      await prisma.orderStatusHistory.count({
        where: { orderId: order.id, toStatus: 'ready' },
      }),
    ).toBe(1);
  });

  it.each(['admin', 'vendor'] as const)(
    '%s assigns a manual courier and drives the order through delivery',
    async (audience) => {
      const { order, shipment } = await ready(`${audience}-delivery`);
      const actor = audience === 'admin' ? admin : owner;
      const assigned = await assign(shipment.id, audience, actor).expect(200);
      expect(assigned.body).toMatchObject({ status: 'assigned', ...COURIER });
      for (const [shipmentStatus, orderStatus] of [
        ['picked_up', 'picked_up'],
        ['in_transit', 'out_for_delivery'],
        ['delivered', 'delivered'],
      ]) {
        const response = await moveShipment(
          shipment.id,
          shipmentStatus,
          audience,
          actor,
        ).expect(200);
        expect(response.body).toMatchObject({ status: shipmentStatus });
        const saved = await prisma.order.findUniqueOrThrow({
          where: { id: order.id },
        });
        expect(saved.status).toBe(orderStatus);
      }
      const detail = await vendors.http
        .get(`/v1/${audience}/shipments/${shipment.id}`)
        .set(...bearer(actor))
        .expect(200);
      expect(detail.body).toMatchObject({
        id: shipment.id,
        status: 'delivered',
      });
    },
  );

  it('refuses another vendor on detail, assignment and status and scopes its list', async () => {
    const { shipment } = await ready('ownership');
    const listed = await vendors.http
      .get('/v1/vendor/shipments')
      .query({ orderId: shipment.orderId })
      .set(...bearer(otherOwner))
      .expect(200);
    expect((listed.body as ShipmentPage).items).toEqual([]);
    await vendors.http
      .get(`/v1/vendor/shipments/${shipment.id}`)
      .set(...bearer(otherOwner))
      .expect(404);
    await assign(shipment.id, 'vendor', otherOwner).expect(404);
    await moveShipment(shipment.id, 'picked_up', 'vendor', otherOwner).expect(
      404,
    );
    expect((await shipmentOf(shipment.orderId, 'vendor', owner)).status).toBe(
      'created',
    );
  });

  it('filters the list by several statuses and the shipment delivery day, with cursor paging', async () => {
    // Days no other test or suite uses, so the admin list (every vendor) holds only these.
    const days = ['2099-03-01', '2099-03-02', '2099-03-03'];
    const shipments: ShipmentBody[] = [];
    for (const [index, day] of days.entries()) {
      const { shipment } = await ready(`filters-${index}`);
      await prisma.shipment.update({
        where: { id: shipment.id },
        data: { deliveryDate: new Date(`${day}T00:00:00Z`) },
      });
      shipments.push(shipment);
    }
    const [early, middle, late] = shipments;
    await assign(middle.id).expect(200);
    await assign(late.id).expect(200);
    await moveShipment(late.id, 'picked_up').expect(200);
    const list = async (
      query: Record<string, string | number>,
      audience: 'admin' | 'vendor' = 'admin',
      user: TestUser = admin,
    ): Promise<ShipmentPage> =>
      (
        await vendors.http
          .get(`/v1/${audience}/shipments`)
          .query(query)
          .set(...bearer(user))
          .expect(200)
      ).body as ShipmentPage;
    const ids = (page: ShipmentPage): string[] =>
      page.items.map((item) => item.id);
    const all = { from: days[0], to: days[2] };

    const first = await list({ ...all, limit: 2 });
    expect(ids(first)).toEqual([late.id, middle.id]);
    // Each item says its order's number and its own day and window, read in the same query (QA6, U-2, #772).
    const placedOrder = await prisma.order.findUniqueOrThrow({
      where: { id: late.orderId },
    });
    expect(first.items[0]).toMatchObject({
      orderNumber: placedOrder.number,
      deliveryDate: days[2],
      window:
        placedOrder.windowStart === null
          ? null
          : { start: placedOrder.windowStart, end: placedOrder.windowEnd },
    });
    expect(first.nextCursor).not.toBeNull();
    const second = await list({ ...all, limit: 2, cursor: first.nextCursor! });
    expect(ids(second)).toEqual([early.id]);
    expect(second.nextCursor).toBeNull();

    expect(ids(await list({ from: days[1], to: days[1] }))).toEqual([
      middle.id,
    ]);
    expect(ids(await list({ from: days[1], to: days[2] }))).toEqual([
      late.id,
      middle.id,
    ]);
    expect(ids(await list({ ...all, status: 'created,picked_up' }))).toEqual([
      late.id,
      early.id,
    ]);
    expect(ids(await list({ ...all, status: 'assigned' }))).toEqual([
      middle.id,
    ]);
    expect(
      ids(await list({ ...all, status: 'assigned' }, 'vendor', owner)),
    ).toEqual([middle.id]);
    expect(ids(await list(all, 'vendor', otherOwner))).toEqual([]);

    for (const query of [
      { status: 'lost' },
      { status: 'created,' },
      { from: '2099-02-30' },
      { to: '01-03-2099' },
      // QA6 H-10: a range whose last day is before its first.
      { from: days[2], to: days[1] },
    ]) {
      await vendors.http
        .get('/v1/admin/shipments')
        .query(query)
        .set(...bearer(admin))
        .expect(400);
    }
    const backwards = await vendors.http
      .get('/v1/vendor/shipments')
      .query({ from: days[1], to: days[0] })
      .set(...bearer(owner))
      .expect(400);
    expect(backwards.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(ids(await list({ from: days[1], to: days[1] }))).toEqual([
      middle.id,
    ]);
  });

  it('lets delivery staff reschedule as orders staff do, and refuses other areas (QA6, U-6)', async () => {
    const tag = randomUUID().slice(0, 8);
    const roles = await Promise.all(
      [['delivery'], ['marketing']].map((permissions, i) =>
        prisma.staffRole.create({
          data: { nameAr: `دور ${tag} ${i}`, nameEn: `Role ${i}`, permissions },
        }),
      ),
    );
    const member = async (label: string, roleId: string) => {
      const phone = vendors.phone(`dlv98-staff-${label}`);
      const user = await vendors.signIn(phone, 'customer');
      await prisma.userAccess.create({
        data: { userId: user.userId, audience: 'admin' },
      });
      await prisma.staffMember.create({
        data: { userId: user.userId, name: `${label} ${tag}`, roleId },
      });
      return vendors.signIn(phone, 'admin');
    };
    try {
      const courierDesk = await member('delivery', roles[0].id);
      const marketer = await member('marketing', roles[1].id);
      const { order } = await ready('reschedule-staff');
      const sameDay = (user: TestUser): request.Test =>
        vendors.http
          .post(`/v1/admin/orders/${order.id}/reschedule`)
          .set(...bearer(user))
          .send({ date: order.fulfilmentDate });

      // Past the permission check: the route's own answer, not PERMISSION_DENIED.
      expect((await sameDay(courierDesk).expect(409)).body).toMatchObject({
        code: 'RESCHEDULE_SAME_DAY',
      });
      expect((await sameDay(marketer).expect(403)).body).toMatchObject({
        code: 'PERMISSION_DENIED',
        details: { permission: 'orders' },
      });

      // The days only, for the same staff: the order's current day left out.
      const days = (user: TestUser): request.Test =>
        vendors.http
          .get(`/v1/admin/orders/${order.id}/reschedule-days`)
          .set(...bearer(user));
      const listed = (await days(courierDesk).expect(200)).body as {
        items: { date: string; isAvailable: boolean }[];
      };
      expect(listed.items.length).toBeGreaterThan(0);
      expect(listed.items.map((day) => day.date)).not.toContain(
        order.fulfilmentDate,
      );
      expect((await days(marketer).expect(403)).body).toMatchObject({
        code: 'PERMISSION_DENIED',
        details: { permission: 'orders' },
      });
    } finally {
      await prisma.staffMember.deleteMany({
        where: { name: { endsWith: tag } },
      });
      await prisma.staffRole.deleteMany({
        where: { id: { in: roles.map((role) => role.id) } },
      });
    }
  });

  it('says why a reschedule is refused: the same day, or an order that cannot move (QA6 H-9)', async () => {
    const { order } = await ready('reschedule-refused');
    const sameDay = await vendors.http
      .post(`/v1/admin/orders/${order.id}/reschedule`)
      .set(...bearer(admin))
      .send({ date: order.fulfilmentDate })
      .expect(409);
    expect(sameDay.body).toMatchObject({ code: 'RESCHEDULE_SAME_DAY' });

    const done = await delivered('reschedule-delivered');
    const tooLate = await vendors.http
      .post(`/v1/admin/orders/${done.orderId}/reschedule`)
      .set(...bearer(admin))
      .send({ date: '2099-01-01' })
      .expect(409);
    expect(tooLate.body).toMatchObject({
      code: 'ORDER_NOT_RESCHEDULABLE',
      details: { status: 'delivered', fulfilment: 'delivery' },
    });
    const noDays = await vendors.http
      .get(`/v1/admin/orders/${done.orderId}/reschedule-days`)
      .set(...bearer(admin))
      .expect(409);
    expect(noDays.body).toMatchObject({ code: 'ORDER_NOT_RESCHEDULABLE' });
    await vendors.http
      .get(`/v1/admin/orders/${randomUUID()}/reschedule-days`)
      .set(...bearer(admin))
      .expect(404);
  });

  it.each(['admin', 'vendor'] as const)(
    '%s rejects invalid input and forbidden transitions without changing history',
    async (audience) => {
      const { shipment } = await ready(`invalid-${audience}`);
      const actor = audience === 'admin' ? admin : owner;
      await assign(shipment.id, audience, actor, {
        courierName: '',
        courierPhone: 'not-a-phone',
      }).expect(400);
      await moveShipment(shipment.id, 'not-a-status', audience, actor).expect(
        400,
      );
      await moveShipment(shipment.id, 'delivered', audience, actor).expect(409);
      await vendors.http
        .get(`/v1/${audience}/shipments/not-a-uuid`)
        .set(...bearer(actor))
        .expect(400);
      await vendors.http
        .get(`/v1/${audience}/shipments`)
        .query({ orderId: 'not-a-uuid' })
        .set(...bearer(actor))
        .expect(400);
      expect((await shipmentOf(shipment.orderId)).status).toBe('created');
      expect(
        await prisma.shipmentStatusHistory.count({
          where: { shipmentId: shipment.id },
        }),
      ).toBe(1);
    },
  );

  it('allows only admins to retry or return a failed shipment', async () => {
    const { shipment } = await ready('failure');
    await assign(shipment.id).expect(200);
    for (const status of ['picked_up', 'in_transit', 'failed']) {
      await moveShipment(shipment.id, status).expect(200);
    }
    await moveShipment(shipment.id, 'in_transit', 'vendor', owner).expect(409);
    await moveShipment(shipment.id, 'returned', 'vendor', owner).expect(409);
    await moveShipment(shipment.id, 'in_transit').expect(200);
    await moveShipment(shipment.id, 'failed').expect(200);
    await moveShipment(shipment.id, 'returned').expect(200);
    expect(
      await prisma.order.findUniqueOrThrow({ where: { id: shipment.orderId } }),
    ).toMatchObject({ status: 'returned' });
    expect(
      (await outstanding()).items.map((item) => item.shipmentId),
    ).not.toContain(shipment.id);
  });

  it('records cash only once when two delivered requests race', async () => {
    const { shipment } = await ready('duplicate-delivered');
    await assign(shipment.id).expect(200);
    for (const status of ['picked_up', 'in_transit']) {
      await moveShipment(shipment.id, status).expect(200);
    }
    const lock = await holdRowLock(prisma, 'orders', shipment.orderId);
    let first!: ReturnType<typeof sent>;
    let second!: ReturnType<typeof sent>;
    try {
      first = sent(moveShipment(shipment.id, 'delivered'));
      second = sent(moveShipment(shipment.id, 'delivered'));
      await lock.waitForWaiters(2);
    } finally {
      await lock.release();
    }
    const responses = await Promise.all([first.response, second.response]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 200,
    ]);
    expect(
      await prisma.shipmentCashCollection.count({
        where: { shipmentId: shipment.id },
      }),
    ).toBe(1);
    expect(
      await prisma.orderStatusHistory.count({
        where: { orderId: shipment.orderId, toStatus: 'delivered' },
      }),
    ).toBe(1);
  });

  it('tells the customer the courier assigned and the new delivery date, in the inbox opening the order (DLV-DSH-1)', async () => {
    const { user, order, shipment } = await ready('notify');
    /** Materializes the order's facts of `kind` and answers the customer's matching inbox items. */
    const inbox = async (kind: string) => {
      const facts = await prisma.outboxEvent.findMany({
        where: {
          topic: 'notifications.transactional',
          payload: { path: ['orderId'], equals: order.id },
        },
      });
      const ofKind = facts.filter(
        (fact) => (fact.payload as { kind?: string }).kind === kind,
      );
      for (const fact of ofKind) {
        await app.get(MaterializeNotificationUseCase).execute(fact.id);
      }
      const list = await vendors.http
        .get('/v1/customer/notifications')
        .set(...bearer(user))
        .expect(200);
      return {
        facts: ofKind.length,
        items: (
          list.body as {
            items: { type: string; bodyAr: string; bodyEn: string }[];
          }
        ).items.filter((item) => item.type === kind),
      };
    };

    await assign(shipment.id).expect(200);
    await assign(shipment.id).expect(200);
    const assigned = await inbox('courier_assigned');
    expect(assigned.facts).toBe(1);
    expect(assigned.items).toEqual([
      expect.objectContaining({
        bodyAr: `تم تعيين المندوب ${COURIER.courierName} لطلبك`,
        bodyEn: `Courier ${COURIER.courierName} is assigned to your order.`,
        data: { route: 'order', id: order.id },
      }),
    ]);

    const probe = await checkout.namedCustomer('dlv100-reschedule-days');
    await checkout.addToCart(probe, productId, options, 1);
    const days = await vendors.http
      .get('/v1/customer/checkout/days?method=delivery')
      .set(...bearer(probe))
      .expect(200);
    const newDate = (
      days.body as { items: { date: string; isAvailable: boolean }[] }
    ).items.find(
      (item) => item.isAvailable && item.date !== order.fulfilmentDate,
    )?.date;
    expect(newDate).toBeDefined();
    await vendors.http
      .post(`/v1/admin/orders/${order.id}/reschedule`)
      .set(...bearer(admin))
      .send({ date: newDate })
      .expect(200);
    const moved = await inbox('delivery_rescheduled');
    expect(moved.facts).toBe(1);
    expect(moved.items).toEqual([
      expect.objectContaining({
        bodyAr: `تغيّر موعد توصيل طلبك إلى ${RiyadhCalendar.longDayOf(newDate!, 'ar')}`,
        bodyEn: `Your order’s delivery date changed to ${RiyadhCalendar.longDayOf(newDate!, 'en')}.`,
        data: { route: 'order', id: order.id },
      }),
    ]);
  });

  it('reschedules a ready delivery, moves its capacity and replaces its active shipment', async () => {
    const { order, shipment } = await ready('reschedule');
    const probe = await checkout.namedCustomer('dlv98-reschedule-days');
    await checkout.addToCart(probe, productId, options, 1);
    const response = await vendors.http
      .get('/v1/customer/checkout/days?method=delivery')
      .set(...bearer(probe))
      .expect(200);
    const day = (
      response.body as { items: { date: string; isAvailable: boolean }[] }
    ).items.find(
      (item) => item.isAvailable && item.date !== order.fulfilmentDate,
    );
    expect(day).toBeDefined();
    const newDate = day!.date;
    const booking = async (date: string): Promise<number> => {
      const row = await prisma.dayCapacity.findUnique({
        where: {
          vendorId_date: { vendorId, date: new Date(`${date}T00:00:00Z`) },
        },
      });
      return row?.ordersBooked ?? 0;
    };
    const oldBooking = await booking(order.fulfilmentDate);
    const newBooking = await booking(newDate);
    await vendors.http
      .post(`/v1/admin/orders/${order.id}/reschedule`)
      .set(...bearer(admin))
      .send({ date: newDate })
      .expect(200);
    expect(await booking(order.fulfilmentDate)).toBe(oldBooking - 1);
    expect(await booking(newDate)).toBe(newBooking + 1);
    const changed = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(changed.fulfilmentDate.toISOString().slice(0, 10)).toBe(newDate);
    const shipments = await prisma.shipment.findMany({
      where: { orderId: order.id },
    });
    expect(shipments).toHaveLength(2);
    expect(shipments.find((item) => item.id === shipment.id)).toMatchObject({
      status: 'cancelled',
      active: false,
    });
    expect(shipments.filter((item) => item.active)).toHaveLength(1);
    expect(shipments.find((item) => item.active)).toMatchObject({
      status: 'created',
      attempts: 2,
    });
    await vendors.http
      .post(`/v1/admin/orders/${order.id}/reschedule`)
      .set(...bearer(admin))
      .send({ date: 'not-a-date' })
      .expect(400);
  });

  it('keeps the cancelled shipment on its old day and window after a reschedule, and filters each by its own day (#772)', async () => {
    const { order, shipment } = await ready('reschedule-own-day');
    const probe = await checkout.namedCustomer('dlv772-reschedule-days');
    await checkout.addToCart(probe, productId, options, 1);
    const response = await vendors.http
      .get('/v1/customer/checkout/days?method=delivery')
      .set(...bearer(probe))
      .expect(200);
    const newDate = (
      response.body as { items: { date: string; isAvailable: boolean }[] }
    ).items.find(
      (item) => item.isAvailable && item.date !== order.fulfilmentDate,
    )?.date;
    expect(newDate).toBeDefined();
    const before = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    await vendors.http
      .post(`/v1/admin/orders/${order.id}/reschedule`)
      .set(...bearer(admin))
      .send({ date: newDate })
      .expect(200);
    const list = async (
      query: Record<string, string>,
    ): Promise<ShipmentBody[]> =>
      (
        (
          await vendors.http
            .get('/v1/admin/shipments')
            .query({ orderId: order.id, ...query })
            .set(...bearer(admin))
            .expect(200)
        ).body as { items: ShipmentBody[] }
      ).items;
    const items = await list({});
    expect(items).toHaveLength(2);
    expect(items.find((item) => item.id === shipment.id)).toMatchObject({
      status: 'cancelled',
      deliveryDate: order.fulfilmentDate,
      window:
        before.windowStart === null
          ? null
          : { start: before.windowStart, end: before.windowEnd },
    });
    const replacement = items.find((item) => item.id !== shipment.id)!;
    expect(replacement).toMatchObject({
      status: 'created',
      deliveryDate: newDate,
    });
    const ids = async (day: string): Promise<string[]> =>
      (await list({ from: day, to: day })).map((item) => item.id);
    expect(await ids(newDate!)).toEqual([replacement.id]);
    expect(await ids(order.fulfilmentDate)).toEqual([shipment.id]);
  });

  it('totals delivered COD collections, reserves selected shipments, and removes them only once settled', async () => {
    const first = await delivered('cod-first');
    const second = await delivered('cod-second');
    const report = await outstanding();
    expect(report.totalHalalas).toBe(
      Money.sum(report.items.map((item) => Money.of(item.amountHalalas)))
        .halalas,
    );
    for (const shipment of [first, second]) {
      expect(report.items).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            shipmentId: shipment.id,
            orderId: shipment.orderId,
            amountHalalas: shipment.codAmountHalalas,
            settlementId: null,
          }),
        ]),
      );
    }
    const created = await createSettlement(
      [first.id, second.id],
      'cod-pair',
    ).expect(201);
    const settlement = created.body as SettlementBody;
    settlementIds.push(settlement.id);
    expect(settlement).toMatchObject({
      status: 'pending',
      totalHalalas: Money.sum([
        Money.of(first.codAmountHalalas),
        Money.of(second.codAmountHalalas),
      ]).halalas,
    });
    expect([...settlement.shipmentIds].sort()).toEqual(
      [first.id, second.id].sort(),
    );
    const pending = await outstanding();
    expect(
      pending.items.filter((item) =>
        [first.id, second.id].includes(item.shipmentId),
      ),
    ).toHaveLength(2);
    await createSettlement([first.id], 'already-reserved').expect(409);
    const settled = await vendors.http
      .post(`/v1/admin/cod/settlements/${settlement.id}/settle`)
      .set(...bearer(admin))
      .expect(200);
    expect(settled.body).toMatchObject({
      id: settlement.id,
      status: 'settled',
    });
    await vendors.http
      .post(`/v1/admin/cod/settlements/${settlement.id}/settle`)
      .set(...bearer(admin))
      .expect(200);
    const after = await outstanding();
    expect(
      after.items.filter((item) =>
        [first.id, second.id].includes(item.shipmentId),
      ),
    ).toEqual([]);
    expect(after.totalHalalas).toBe(
      Money.sum(after.items.map((item) => Money.of(item.amountHalalas)))
        .halalas,
    );
  });

  it('collects in cash only what the wallet part has not paid, to the halala, through outstanding and settlement (QA M-10)', async () => {
    const { order } = await placed('cod-wallet');
    // A wallet part of 15.00 (placing one needs the wallet flag, which this parallel suite leaves alone).
    await prisma.order.update({
      where: { id: order.id },
      data: { walletHalalas: 1_500 },
    });
    for (const status of ['confirmed', 'preparing', 'ready']) {
      await moveOrder(order.id, status).expect(200);
    }
    const shipment = await shipmentOf(order.id);
    const cash = Money.of(order.totalHalalas).subtract(Money.of(1_500));
    expect(shipment.codAmountHalalas).toBe(cash.halalas);
    await assign(shipment.id).expect(200);
    for (const status of ['picked_up', 'in_transit', 'delivered']) {
      await moveShipment(shipment.id, status).expect(200);
    }

    expect((await outstanding()).items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          shipmentId: shipment.id,
          amountHalalas: cash.halalas,
        }),
      ]),
    );
    const created = await createSettlement([shipment.id], 'cod-wallet').expect(
      201,
    );
    settlementIds.push((created.body as SettlementBody).id);
    expect(created.body).toMatchObject({ totalHalalas: cash.halalas });
  });

  it('serializes competing settlement batches so cash cannot be reconciled twice', async () => {
    const shipment = await delivered('settlement-race');
    const lock = await holdRowLock(prisma, 'shipments', shipment.id);
    let first!: ReturnType<typeof sent>;
    let second!: ReturnType<typeof sent>;
    try {
      first = sent(createSettlement([shipment.id], 'race-a'));
      second = sent(createSettlement([shipment.id], 'race-b'));
      await lock.waitForWaiters(2);
    } finally {
      await lock.release();
    }
    const responses = await Promise.all([first.response, second.response]);
    for (const response of responses) {
      if (response.status === 201) {
        settlementIds.push((response.body as SettlementBody).id);
      }
    }
    expect(responses.map((response) => response.status).sort()).toEqual([
      201, 409,
    ]);
  });

  it('refuses unsettled deliveries, duplicate IDs and malformed settlement input', async () => {
    const { shipment } = await ready('settlement-invalid');
    await createSettlement([shipment.id], 'not-delivered').expect(409);
    await createSettlement([shipment.id, shipment.id], 'duplicate-ids').expect(
      400,
    );
    await vendors.http
      .post('/v1/admin/cod/settlements')
      .set(...bearer(admin))
      .send({ provider: 'manual', reference: '', period: '', shipmentIds: [] })
      .expect(400);
    await vendors.http
      .post('/v1/admin/cod/settlements/not-a-uuid/settle')
      .set(...bearer(admin))
      .expect(400);
    await vendors.http
      .post(
        '/v1/admin/cod/settlements/00000000-0000-4000-8000-000000000098/settle',
      )
      .set(...bearer(admin))
      .expect(404);
  });

  it('requires the correct signed-in audience on every delivery and COD endpoint', async () => {
    const { shipment, user } = await ready('authentication');
    for (const audience of ['admin', 'vendor']) {
      await vendors.http.get(`/v1/${audience}/shipments`).expect(401);
      await vendors.http
        .get(`/v1/${audience}/shipments/${shipment.id}`)
        .expect(401);
      await vendors.http
        .post(`/v1/${audience}/shipments/${shipment.id}/assign`)
        .send(COURIER)
        .expect(401);
      await vendors.http
        .post(`/v1/${audience}/shipments/${shipment.id}/status`)
        .send({ status: 'picked_up' })
        .expect(401);
      await vendors.http
        .get(`/v1/${audience}/shipments`)
        .set(...bearer(user))
        .expect(403);
    }
    await vendors.http.get('/v1/admin/cod/outstanding').expect(401);
    await vendors.http.post('/v1/admin/cod/settlements').send({}).expect(401);
    await vendors.http
      .post(
        '/v1/admin/cod/settlements/00000000-0000-4000-8000-000000000098/settle',
      )
      .expect(401);
    await vendors.http
      .get('/v1/admin/cod/outstanding')
      .set(...bearer(owner))
      .expect(403);
    await vendors.http
      .post('/v1/admin/cod/settlements')
      .set(...bearer(owner))
      .send({})
      .expect(403);
    await vendors.http
      .post(
        '/v1/admin/cod/settlements/00000000-0000-4000-8000-000000000098/settle',
      )
      .set(...bearer(owner))
      .expect(403);
    await vendors.http
      .post(`/v1/admin/orders/${shipment.orderId}/reschedule`)
      .send({ date: '2026-12-10' })
      .expect(401);
    await vendors.http
      .post(`/v1/admin/orders/${shipment.orderId}/reschedule`)
      .set(...bearer(owner))
      .send({ date: '2026-12-10' })
      .expect(403);
  });
  it('keeps existing generic logistics transitions and COD reports in sync', async () => {
    const { order, shipment } = await ready('generic-logistics');
    for (const status of ['picked_up', 'out_for_delivery', 'delivered'])
      await moveOrder(order.id, status).expect(200);
    const saved = await prisma.shipment.findUnique({
      where: { id: shipment.id },
    });
    expect(saved).toMatchObject({ status: 'delivered', active: false });
    const collections = await prisma.shipmentCashCollection.findMany({
      where: { shipmentId: shipment.id },
    });
    expect(collections).toHaveLength(1);
    expect(
      (await outstanding()).items.find(
        (item) => item.shipmentId === shipment.id,
      ),
    ).toMatchObject({ amountHalalas: order.totalHalalas });
  });
  it('rejects order progression after shipment cancellation and collects COD after replacement', async () => {
    const { order, shipment } = await ready('cancelled-progress');
    await moveShipment(shipment.id, 'cancelled', 'vendor', owner).expect(200);
    const historyBefore = await prisma.orderStatusHistory.findMany({
      where: { orderId: order.id },
      orderBy: { createdAt: 'asc' },
    });
    const rejected = await moveOrder(order.id, 'picked_up').expect(409);
    expect(rejected.body).toMatchObject({ code: 'ORDER_SHIPMENT_REQUIRED' });
    expect(
      await prisma.order.findUnique({ where: { id: order.id } }),
    ).toMatchObject({ status: 'ready' });
    expect(
      await prisma.orderStatusHistory.findMany({
        where: { orderId: order.id },
        orderBy: { createdAt: 'asc' },
      }),
    ).toEqual(historyBefore);
    expect(
      await prisma.shipmentCashCollection.count({
        where: { shipmentId: shipment.id },
      }),
    ).toBe(0);
    expect(
      (await outstanding()).items.find(
        (item) => item.shipmentId === shipment.id,
      ),
    ).toBeUndefined();
    const probe = await checkout.namedCustomer('dlv98-cancelled-progress-days');
    await checkout.addToCart(probe, productId, options, 1);
    const days = await vendors.http
      .get('/v1/customer/checkout/days?method=delivery')
      .set(...bearer(probe))
      .expect(200);
    const day = (
      days.body as { items: { date: string; isAvailable: boolean }[] }
    ).items.find(
      (item) => item.isAvailable && item.date !== order.fulfilmentDate,
    );
    expect(day).toBeDefined();
    const response = await vendors.http
      .post(`/v1/admin/orders/${order.id}/reschedule`)
      .set(...bearer(admin))
      .send({ date: day!.date })
      .expect(200);
    const replacement = response.body as ShipmentBody;
    expect(replacement.id).not.toBe(shipment.id);
    for (const status of ['picked_up', 'out_for_delivery', 'delivered'])
      await moveOrder(order.id, status).expect(200);
    expect(
      await prisma.order.findUnique({ where: { id: order.id } }),
    ).toMatchObject({ status: 'delivered' });
    const collections = await prisma.shipmentCashCollection.findMany({
      where: { shipment: { orderId: order.id } },
    });
    expect(collections).toHaveLength(1);
    expect(collections[0]).toMatchObject({
      shipmentId: replacement.id,
      amountHalalas: BigInt(order.totalHalalas),
    });
    expect(
      (await outstanding()).items.find(
        (item) => item.shipmentId === replacement.id,
      ),
    ).toMatchObject({ amountHalalas: order.totalHalalas });
  });

  it('serializes overlapping receipt confirmations without collecting or settling cash twice', async () => {
    const shipment = await delivered('receipt-race');
    const created = await createSettlement(
      [shipment.id],
      'receipt-race',
    ).expect(201);
    const batch = created.body as SettlementBody;
    settlementIds.push(batch.id);
    const originalCollections = await prisma.shipmentCashCollection.findMany({
      where: { shipmentId: shipment.id },
    });
    const lock = await holdRowLock(prisma, 'cod_settlements', batch.id);
    let first!: ReturnType<typeof sent>;
    let second!: ReturnType<typeof sent>;
    const confirm = () =>
      vendors.http
        .post(`/v1/admin/cod/settlements/${batch.id}/settle`)
        .set(...bearer(admin));
    try {
      first = sent(confirm());
      second = sent(confirm());
      await lock.waitForWaiters(2);
    } finally {
      await lock.release();
    }
    const responses = await Promise.all([first.response, second.response]);
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(responses[0].body).toEqual(responses[1].body);
    expect(responses[0].body).toMatchObject({
      id: batch.id,
      status: 'settled',
      totalHalalas: shipment.codAmountHalalas,
    });
    expect(
      await prisma.shipmentCashCollection.findMany({
        where: { shipmentId: shipment.id },
      }),
    ).toEqual(originalCollections);
    expect(
      await prisma.codSettlementItem.count({
        where: { shipmentId: shipment.id },
      }),
    ).toBe(1);
    expect(
      (await outstanding()).items.find(
        (item) => item.shipmentId === shipment.id,
      ),
    ).toBeUndefined();
  });
});
