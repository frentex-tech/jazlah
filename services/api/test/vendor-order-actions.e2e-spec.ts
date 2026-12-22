import type { INestApplication } from '@nestjs/common';
import type request from 'supertest';
import type { App } from 'supertest/types';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CreatePlatformVendorUseCase } from '@modules/vendors';
import { CapacityService } from '@modules/scheduling';
import { isoBmffVideo } from '../src/modules/media/iso-bmff-video.fake';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { holdRowLock } from './support/row-lock';
import { sent } from './support/sent-request';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type OrderBody = PlacedOrderBody['order'] & {
  slaughteredAt: string | null;
  allowedTransitions: string[];
  freshness: FreshnessBody | null;
};
type FreshnessBody = {
  orderId: string;
  slaughteredAt: string;
  mediaIds: string[];
  media: { id: string; url: string; contentType: string }[];
  vetName: string | null;
  vetStampMediaId: string | null;
  vetStampUrl: string | null;
};
type UploadTicket = {
  mediaId: string;
  url: string;
  fields: Record<string, string>;
  expiresAt: string;
};
const SLAUGHTERED = '2026-11-01T08:00:00.000Z';
const MEGABYTE = 1024 * 1024;
const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [59, 23],
      [59.2, 23],
      [59.2, 23.2],
      [59, 23.2],
      [59, 23],
    ],
  ],
};
const INSIDE = { latitude: 23.1, longitude: 59.1 };
const ACTIONS = [
  'accept',
  'start-preparing',
  'mark-ready',
  'mark-collected',
  'request-courier',
] as const;

/** Vendor actions use real auth/checkout, order locks, freshness and the #416 readiness hook. */
describe('Vendor order actions and freshness (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let storage: FakeStorageProvider;
  let sms: FakeSmsProvider;
  let admin: TestUser;
  let owner: TestUser;
  let otherOwner: TestUser;
  let platformVendorId: string;
  let productId: string;
  let platformProductId: string;
  let options: CatalogOptions;
  const orderIds: string[] = [];
  const zoneIds: string[] = [];
  const extraMediaIds: string[] = [];

  beforeAll(async () => {
    sms = new FakeSmsProvider();
    storage = new FakeStorageProvider();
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
    const first = await vendors.approvedVendor('vop108-main');
    const second = await vendors.approvedVendor('vop108-other');
    admin = first.admin;
    owner = first.owner;
    otherOwner = second.owner;
    options = await catalog.options(admin);
    productId = await catalog.published(owner, admin, options);
    const platform = await app
      .get(CreatePlatformVendorUseCase, { strict: false })
      .execute();
    platformVendorId = platform.vendor.id;
    const image = await catalog.image(admin, 'admin');
    const created = await vendors.http
      .post('/v1/admin/products')
      .set(...bearer(admin))
      .send(catalog.body(options, [image]))
      .expect(201);
    platformProductId = (created.body as { id: string }).id;
    catalog.rememberProduct(platformProductId);
    await vendors.http
      .post(`/v1/admin/products/${platformProductId}/publish`)
      .set(...bearer(admin))
      .expect(200);
    const zone = await vendors.http
      .post('/v1/admin/coverage-zones')
      .set(...bearer(admin))
      .send({
        name: { ar: 'منطقة عمليات التاجر', en: 'VOP108 operations zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneIds.push((zone.body as { id: string }).id);
  });

  afterAll(async () => {
    if (app === undefined) return;
    const platformOrders = await prisma.order.findMany({
      where: { id: { in: orderIds }, vendorId: platformVendorId },
    });
    for (const order of platformOrders)
      await app.get(CapacityService).release({
        vendorId: platformVendorId,
        date: order.fulfilmentDate.toISOString().slice(0, 10),
        carcasses: order.carcasses,
      });
    const shipments = await prisma.shipment.findMany({
      where: { orderId: { in: orderIds } },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: {
        entityId: {
          in: [...orderIds, ...shipments.map((row) => row.id), ...zoneIds],
        },
      },
    });
    await prisma.payment.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    await prisma.media.deleteMany({ where: { id: { in: extraMediaIds } } });
    await prisma.coverageZone.deleteMany({ where: { id: { in: zoneIds } } });
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
  });

  function bearer(user: TestUser): [string, string] {
    return ['Authorization', `Bearer ${user.accessToken}`];
  }
  function action(
    id: string,
    name: string,
    user: TestUser = owner,
    audience: 'vendor' | 'admin' = 'vendor',
    body: object = {},
  ): request.Test {
    return vendors.http
      .post(`/v1/${audience}/orders/${id}/${name}`)
      .set(...bearer(user))
      .send(body);
  }
  function saveFreshness(
    id: string,
    body: object,
    user: TestUser = owner,
    audience: 'vendor' | 'admin' = 'vendor',
  ): request.Test {
    return vendors.http
      .put(`/v1/${audience}/orders/${id}/freshness`)
      .set(...bearer(user))
      .send(body);
  }
  /** The vendor GET detail; every vendor action answers exactly this (QA8 K-2). */
  async function vendorDetail(id: string): Promise<unknown> {
    const response = await vendors.http
      .get(`/v1/vendor/orders/${id}`)
      .set(...bearer(owner))
      .expect(200);
    return response.body;
  }
  async function place(
    label: string,
    method: 'delivery' | 'pickup' = 'delivery',
    platform = false,
    selectedProductId = platform ? platformProductId : productId,
  ): Promise<{ user: TestUser; order: OrderBody }> {
    const user = await checkout.namedCustomer(`vop108-${label}`);
    await checkout.addToCart(user, selectedProductId, options, 1);
    await checkout.chooseFulfilment(
      user,
      method,
      'first',
      undefined,
      method === 'delivery' ? INSIDE : undefined,
    );
    const response = await checkout.place(user).expect(201);
    const order = (response.body as { order: OrderBody }).order;
    orderIds.push(order.id);
    expect(order.status).toBe('new');
    return { user, order };
  }
  async function confirmed(
    label: string,
    method: 'delivery' | 'pickup' = 'delivery',
    platform = false,
  ) {
    const result = await place(label, method, platform);
    await action(
      result.order.id,
      'accept',
      platform ? admin : owner,
      platform ? 'admin' : 'vendor',
    ).expect(200);
    return result;
  }
  async function preparing(label: string) {
    const result = await confirmed(label);
    await action(result.order.id, 'start-preparing', owner, 'vendor', {
      slaughteredAt: SLAUGHTERED,
    }).expect(200);
    return result;
  }
  async function requestUpload(
    purpose: string,
    contentType: string,
    user: TestUser = owner,
    audience: 'vendor' | 'admin' = 'vendor',
  ): Promise<UploadTicket> {
    const response = await vendors.http
      .post(`/v1/${audience}/media/uploads`)
      .set(...bearer(user))
      .send({ purpose, contentType })
      .expect(201);
    const ticket = response.body as UploadTicket;
    extraMediaIds.push(ticket.mediaId);
    return ticket;
  }
  function upload(
    ticket: UploadTicket,
    bytes: Uint8Array,
    contentType: string,
  ) {
    return storage.upload(
      {
        url: ticket.url,
        fields: ticket.fields,
        expiresAt: new Date(ticket.expiresAt),
      },
      { bytes, contentType },
    );
  }
  function confirmUpload(
    ticket: UploadTicket,
    user: TestUser = owner,
    audience: 'vendor' | 'admin' = 'vendor',
  ): request.Test {
    return vendors.http
      .post(`/v1/${audience}/media/${ticket.mediaId}/confirm`)
      .set(...bearer(user));
  }

  it('accepts once and serializes concurrent double-accept under the order lock', async () => {
    const { order } = await place('double-accept');
    const lock = await holdRowLock(prisma, 'orders', order.id);
    let first!: ReturnType<typeof sent>;
    let second!: ReturnType<typeof sent>;
    try {
      first = sent(action(order.id, 'accept'));
      second = sent(action(order.id, 'accept'));
      await lock.waitForWaiters(2);
    } finally {
      await lock.release();
    }
    const responses = await Promise.all([first.response, second.response]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 409,
    ]);
    expect(
      await prisma.orderStatusHistory.count({
        where: { orderId: order.id, toStatus: 'confirmed' },
      }),
    ).toBe(1);
  });

  it('rejects generic non-COD confirmation and preserves vendor COD rejection', async () => {
    const { order } = await place('generic-non-cod');
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentMethod: 'card' },
    });
    const generic = (id: string, body: object) =>
      vendors.http
        .post(`/v1/vendor/orders/${id}/transition`)
        .set(...bearer(owner))
        .send(body);
    const denied = await generic(order.id, { to: 'confirmed' }).expect(409);
    expect(denied.body).toMatchObject({ code: 'ORDER_TRANSITION_NOT_ALLOWED' });
    const named = await action(order.id, 'accept').expect(409);
    expect(named.body).toMatchObject({ code: 'ORDER_TRANSITION_NOT_ALLOWED' });
    expect(
      await prisma.order.findUnique({ where: { id: order.id } }),
    ).toMatchObject({ status: 'new' });

    const cod = await place('generic-cod-reject');
    await generic(cod.order.id, { to: 'cancelled' }).expect(400);
    const note = 'Vendor cannot fulfil the order';
    const cancelled = await generic(cod.order.id, {
      to: 'cancelled',
      note,
    }).expect(200);
    expect(cancelled.body).toMatchObject({ status: 'cancelled' });
    // The vendor transition answers what the vendor GET reads (QA8 K-2).
    expect(cancelled.body).toEqual(await vendorDetail(cod.order.id));
    expect(
      await prisma.orderStatusHistory.findFirst({
        where: { orderId: cod.order.id, toStatus: 'cancelled' },
      }),
    ).toMatchObject({ note });
  });

  it('serializes concurrent mark-ready requests and creates exactly one shipment', async () => {
    const { order } = await preparing('double-ready');
    const lock = await holdRowLock(prisma, 'orders', order.id);
    const first = sent(action(order.id, 'mark-ready'));
    const second = sent(action(order.id, 'mark-ready'));
    try {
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

  it('requires a slaughter timestamp for carcass preparation, including the generic transition path', async () => {
    const { order } = await confirmed('carcass');
    await prisma.order.update({
      where: { id: order.id },
      data: { carcasses: 1, orderType: 'carcass' },
    });
    const missing = await action(order.id, 'start-preparing').expect(400);
    expect(missing.body).toMatchObject({ code: 'SLAUGHTER_TIME_REQUIRED' });
    await vendors.http
      .post(`/v1/vendor/orders/${order.id}/transition`)
      .set(...bearer(owner))
      .send({ to: 'preparing' })
      .expect(400);
    expect(
      await prisma.order.findUnique({ where: { id: order.id } }),
    ).toMatchObject({ status: 'confirmed', slaughteredAt: null });
    const prepared = await action(
      order.id,
      'start-preparing',
      owner,
      'vendor',
      { slaughteredAt: SLAUGHTERED },
    ).expect(200);
    expect(prepared.body).toMatchObject({
      status: 'preparing',
      slaughteredAt: SLAUGHTERED,
    });
    expect(
      await prisma.orderStatusHistory.count({
        where: { orderId: order.id, toStatus: 'preparing' },
      }),
    ).toBe(1);
  });

  it('prepares ready-meat, marks delivery ready and requests its existing courier shipment', async () => {
    const { order } = await place('ready-courier');
    // Every answer is the vendor GET detail, payment and courier included (QA8 K-2).
    const accepted = await action(order.id, 'accept').expect(200);
    expect(accepted.body).toEqual(await vendorDetail(order.id));
    // Now card-paid, so `payment` is not null in what follows.
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentMethod: 'card' },
    });
    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: 'fake',
        method: 'card',
        amountHalalas: 25_000n,
        status: 'captured',
        providerRef: `vop108-k2-${order.id}`,
        idempotencyKey: `vop108-k2-${order.id}`,
      },
    });
    const preparingAnswer = await action(order.id, 'start-preparing').expect(
      200,
    );
    expect(preparingAnswer.body).toMatchObject({
      payment: { status: 'captured' },
    });
    expect(preparingAnswer.body).toEqual(await vendorDetail(order.id));
    const ready = await action(order.id, 'mark-ready').expect(200);
    expect(ready.body).toMatchObject({ status: 'ready' });
    expect(ready.body).toEqual(await vendorDetail(order.id));
    const shipments = await prisma.shipment.findMany({
      where: { orderId: order.id },
    });
    expect(shipments).toHaveLength(1);
    expect(shipments[0]).toMatchObject({ active: true, status: 'created' });
    await vendors.http
      .post(`/v1/vendor/shipments/${shipments[0].id}/assign`)
      .set(...bearer(owner))
      .send({ courierName: 'مندوب التوصيل', courierPhone: '+966500000123' })
      .expect(200);
    const historyBefore = await prisma.orderStatusHistory.count({
      where: { orderId: order.id },
    });
    const requested = await action(order.id, 'request-courier').expect(200);
    expect(requested.body).toMatchObject({
      courier: { name: 'مندوب التوصيل' },
    });
    expect(requested.body).toEqual(await vendorDetail(order.id));
    expect(
      await prisma.shipment.findMany({ where: { orderId: order.id } }),
    ).toHaveLength(1);
    expect(
      await prisma.orderStatusHistory.count({ where: { orderId: order.id } }),
    ).toBe(historyBefore);
    await action(order.id, 'mark-ready').expect(409);
    await action(order.id, 'mark-collected').expect(409);
  });

  it('marks pickup collected and never creates a delivery shipment', async () => {
    const { order } = await confirmed('pickup', 'pickup');
    await action(order.id, 'start-preparing').expect(200);
    await action(order.id, 'mark-ready').expect(200);
    await action(order.id, 'request-courier').expect(409);
    const collected = await action(order.id, 'mark-collected').expect(200);
    expect(collected.body).toMatchObject({ status: 'collected' });
    expect(collected.body).toEqual(await vendorDetail(order.id)); // QA8 K-2
    expect(await prisma.shipment.count({ where: { orderId: order.id } })).toBe(
      0,
    );
    await action(order.id, 'mark-collected').expect(409);
  });

  it('rejects production actions before confirmation and all actions on pending payment', async () => {
    const { order } = await place('unconfirmed');
    for (const name of ACTIONS.filter((name) => name !== 'accept'))
      await action(order.id, name).expect(409);
    await saveFreshness(order.id, {
      slaughteredAt: SLAUGHTERED,
      mediaIds: [],
    }).expect(409);
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'pending_payment',
        paymentMethod: 'card',
        expiresAt: new Date('2099-01-01T00:00:00Z'),
      },
    });
    for (const name of ACTIONS) await action(order.id, name).expect(409);
    await saveFreshness(order.id, {
      slaughteredAt: SLAUGHTERED,
      mediaIds: [],
    }).expect(409);
    const detail = await vendors.http
      .get(`/v1/vendor/orders/${order.id}`)
      .set(...bearer(owner))
      .expect(200);
    expect(detail.body).toMatchObject({ allowedTransitions: [] });
    expect(await prisma.shipment.count({ where: { orderId: order.id } })).toBe(
      0,
    );
  });

  it('rejects skipping steps, repeated acceptance and malformed action timestamps', async () => {
    const { order } = await confirmed('forbidden');
    await action(order.id, 'accept').expect(409);
    await action(order.id, 'mark-ready').expect(409);
    await action(order.id, 'mark-collected').expect(409);
    await action(order.id, 'request-courier').expect(409);
    for (const slaughteredAt of [
      null,
      'not-a-time',
      '2026-11-01',
      '2099-01-01T00:00:00.000Z',
    ])
      await action(order.id, 'start-preparing', owner, 'vendor', {
        slaughteredAt,
      }).expect(400);
    expect(
      await prisma.order.findUnique({ where: { id: order.id } }),
    ).toMatchObject({ status: 'confirmed', slaughteredAt: null });
    await action('not-a-uuid', 'accept').expect(400);
  });

  it('hides every action and freshness write from another vendor', async () => {
    const { order } = await place('cross-vendor');
    for (const name of ACTIONS)
      await action(order.id, name, otherOwner).expect(404);
    await saveFreshness(
      order.id,
      { slaughteredAt: SLAUGHTERED, mediaIds: [] },
      otherOwner,
    ).expect(404);
  });

  it('restricts admin equivalents to the platform vendor and completes its pickup flow', async () => {
    const partner = await place('admin-partner');
    for (const name of ACTIONS)
      await action(partner.order.id, name, admin, 'admin').expect(404);
    await saveFreshness(
      partner.order.id,
      { slaughteredAt: SLAUGHTERED, mediaIds: [] },
      admin,
      'admin',
    ).expect(404);
    const { order, user } = await confirmed('admin-platform', 'pickup', true);
    await action(order.id, 'start-preparing', admin, 'admin', {
      slaughteredAt: SLAUGHTERED,
    }).expect(200);
    const photo = await vendors.uploadedFile(
      admin,
      'admin',
      'freshness.media',
      'png',
    );
    expect(
      await prisma.media.findUnique({ where: { id: photo } }),
    ).toMatchObject({
      ownerId: admin.userId,
      organisationId: platformVendorId,
    });
    await saveFreshness(
      order.id,
      { slaughteredAt: SLAUGHTERED, mediaIds: [photo], vetName: 'طبيب جزلة' },
      admin,
      'admin',
    ).expect(200);
    const ready = await action(order.id, 'mark-ready', admin, 'admin').expect(
      200,
    );
    // The answer is the order as the admin detail reads it (QA J-1).
    const adminDetail = () =>
      vendors.http
        .get(`/v1/admin/orders/${order.id}`)
        .set(...bearer(admin))
        .expect(200);
    expect(ready.body).toEqual((await adminDetail()).body);
    await action(order.id, 'request-courier', admin, 'admin').expect(409);
    const collected = await action(
      order.id,
      'mark-collected',
      admin,
      'admin',
    ).expect(200);
    expect(collected.body).toEqual((await adminDetail()).body);
    const detail = await vendors.http
      .get(`/v1/customer/orders/${order.id}`)
      .set(...bearer(user))
      .expect(200);
    expect((detail.body as OrderBody).freshness).toMatchObject({
      orderId: order.id,
      vetName: 'طبيب جزلة',
    });
  });

  it('lets an admin request the existing delivery shipment for a platform order', async () => {
    const { order } = await confirmed('admin-delivery', 'delivery', true);
    await action(order.id, 'start-preparing', admin, 'admin').expect(200);
    await action(order.id, 'mark-ready', admin, 'admin').expect(200);
    const original = await prisma.shipment.findMany({
      where: { orderId: order.id },
    });
    expect(original).toHaveLength(1);
    await action(order.id, 'request-courier', admin, 'admin').expect(200);
    expect(
      (await prisma.shipment.findMany({ where: { orderId: order.id } })).map(
        (row) => row.id,
      ),
    ).toEqual(original.map((row) => row.id));
  });

  it('includes private freshness proof only in the owning customer order detail', async () => {
    const { order, user } = await confirmed('freshness');
    await prisma.order.update({
      where: { id: order.id },
      data: { carcasses: 1, orderType: 'carcass' },
    });
    await action(order.id, 'start-preparing', owner, 'vendor', {
      slaughteredAt: SLAUGHTERED,
    }).expect(200);
    const photo = await vendors.uploadedFile(
      owner,
      'vendor',
      'freshness.media',
      'png',
    );
    const stamp = await vendors.uploadedFile(
      owner,
      'vendor',
      'freshness.vet-stamp',
      'png',
    );
    const response = await saveFreshness(order.id, {
      slaughteredAt: SLAUGHTERED,
      mediaIds: [photo],
      vetName: 'د. عبدالله',
      vetStampMediaId: stamp,
    }).expect(200);
    expect(response.body).toMatchObject({
      orderId: order.id,
      slaughteredAt: SLAUGHTERED,
      mediaIds: [photo],
      vetName: 'د. عبدالله',
      vetStampMediaId: stamp,
    });
    const record = response.body as FreshnessBody;
    expect(record.media[0].url).toEqual(expect.any(String));
    expect(record.vetStampUrl).toEqual(expect.any(String));
    const detail = await vendors.http
      .get(`/v1/customer/orders/${order.id}`)
      .set(...bearer(user))
      .expect(200);
    expect((detail.body as OrderBody).freshness).toMatchObject({
      slaughteredAt: SLAUGHTERED,
      mediaIds: [photo],
      vetStampMediaId: stamp,
    });
    const other = await checkout.namedCustomer('vop108-freshness-stranger');
    await vendors.http
      .get(`/v1/customer/orders/${order.id}`)
      .set(...bearer(other))
      .expect(404);
    await saveFreshness(order.id, {
      slaughteredAt: '2026-11-02T08:00:00.000Z',
      mediaIds: [photo],
    }).expect(409);
  });

  it('rejects proof uploaded before the same staff member moved to another vendor', async () => {
    const access = await prisma.userAccess.findUniqueOrThrow({
      where: { userId_audience: { userId: owner.userId, audience: 'vendor' } },
    });
    const destination = await prisma.userAccess.findUniqueOrThrow({
      where: {
        userId_audience: { userId: otherOwner.userId, audience: 'vendor' },
      },
    });
    const photo = await vendors.uploadedFile(
      owner,
      'vendor',
      'freshness.media',
      'png',
    );
    expect(
      await prisma.media.findUnique({ where: { id: photo } }),
    ).toMatchObject({
      ownerId: owner.userId,
      organisationId: access.organisationId,
    });
    const otherProductId = await catalog.published(otherOwner, admin, options);
    const { order } = await place(
      'staff-moved',
      'delivery',
      false,
      otherProductId,
    );
    await prisma.userAccess.update({
      where: { id: access.id },
      data: { organisationId: destination.organisationId },
    });
    try {
      // Start a new login after reassignment without waiting on the fixture login's resend cooldown.
      await prisma.otpChallenge.deleteMany({
        where: { phone: owner.phone, audience: 'vendor' },
      });
      sms.sent.length = 0;
      const moved = await vendors.signIn(owner.phone, 'vendor');
      expect(moved.userId).toBe(owner.userId);
      await action(order.id, 'accept', moved).expect(200);
      await action(order.id, 'start-preparing', moved, 'vendor', {
        slaughteredAt: SLAUGHTERED,
      }).expect(200);
      const rejected = await saveFreshness(
        order.id,
        {
          slaughteredAt: SLAUGHTERED,
          mediaIds: [photo],
        },
        moved,
      ).expect(404);
      expect(rejected.body).toMatchObject({ code: 'MEDIA_NOT_FOUND' });
    } finally {
      await prisma.userAccess.update({
        where: { id: access.id },
        data: { organisationId: access.organisationId },
      });
    }
  });

  it('validates freshness timestamps, duplicate IDs and text lengths', async () => {
    const { order } = await preparing('freshness-invalid');
    for (const body of [
      { mediaIds: [] },
      { slaughteredAt: null, mediaIds: [] },
      { slaughteredAt: '2099-01-01T00:00:00Z', mediaIds: [] },
      { slaughteredAt: SLAUGHTERED, mediaIds: ['not-a-uuid'] },
      { slaughteredAt: SLAUGHTERED, mediaIds: [], vetName: 'x'.repeat(121) },
    ])
      await saveFreshness(order.id, body).expect(400);
    const photo = await vendors.uploadedFile(
      owner,
      'vendor',
      'freshness.media',
      'png',
    );
    await saveFreshness(order.id, {
      slaughteredAt: SLAUGHTERED,
      mediaIds: [photo, photo],
    }).expect(400);
  });

  it('rejects foreign, wrong-purpose and unconfirmed freshness media', async () => {
    const { order } = await preparing('freshness-media-invalid');
    const foreign = await vendors.uploadedFile(
      otherOwner,
      'vendor',
      'freshness.media',
      'png',
    );
    const wrong = await catalog.image(owner, 'vendor');
    const pending = await requestUpload('freshness.media', 'image/png');
    for (const id of [foreign, wrong])
      await saveFreshness(order.id, {
        slaughteredAt: SLAUGHTERED,
        mediaIds: [id],
      }).expect(404);
    await saveFreshness(order.id, {
      slaughteredAt: SLAUGHTERED,
      mediaIds: [pending.mediaId],
    }).expect(409);
    await saveFreshness(order.id, {
      slaughteredAt: SLAUGHTERED,
      mediaIds: [],
      vetStampMediaId: wrong,
    }).expect(404);
  });

  it('rejects a video over 30 MB at the upload policy and the HTTP confirmation boundary', async () => {
    const ticket = await requestUpload('freshness.media', 'video/mp4');
    const bytes = new Uint8Array(30 * MEGABYTE + 1);
    bytes.set(isoBmffVideo(20_000));
    expect(upload(ticket, bytes, 'video/mp4')).toEqual({
      accepted: false,
      code: 'EntityTooLarge',
    });
    storage.putObject(
      { bucket: ticket.fields.bucket, key: ticket.fields.key },
      bytes,
      'video/mp4',
    );
    const rejected = await confirmUpload(ticket).expect(422);
    expect(rejected.body).toMatchObject({
      code: 'MEDIA_UPLOAD_REJECTED',
      details: { reason: 'TOO_LARGE' },
    });
  });

  it('rejects videos over 30 seconds and accepts a short video as freshness proof', async () => {
    const long = await requestUpload('freshness.media', 'video/mp4');
    expect(upload(long, isoBmffVideo(31_000), 'video/mp4')).toEqual({
      accepted: true,
    });
    const rejected = await confirmUpload(long).expect(422);
    expect(rejected.body).toMatchObject({
      code: 'MEDIA_UPLOAD_REJECTED',
      details: { reason: 'DURATION_NOT_ALLOWED' },
    });
    const short = await requestUpload('freshness.media', 'video/mp4');
    expect(upload(short, isoBmffVideo(20_000), 'video/mp4')).toEqual({
      accepted: true,
    });
    await confirmUpload(short).expect(200);
    const { order } = await preparing('freshness-video');
    await saveFreshness(order.id, {
      slaughteredAt: SLAUGHTERED,
      mediaIds: [short.mediaId],
    }).expect(200);
  });

  it('requires the correct audience on every action and freshness endpoint', async () => {
    const { order, user } = await place('auth');
    for (const audience of ['vendor', 'admin']) {
      for (const name of ACTIONS) {
        await vendors.http
          .post(`/v1/${audience}/orders/${order.id}/${name}`)
          .send({})
          .expect(401);
        await action(
          order.id,
          name,
          user,
          audience as 'vendor' | 'admin',
        ).expect(403);
      }
      await vendors.http
        .put(`/v1/${audience}/orders/${order.id}/freshness`)
        .send({ slaughteredAt: SLAUGHTERED, mediaIds: [] })
        .expect(401);
      await saveFreshness(
        order.id,
        { slaughteredAt: SLAUGHTERED, mediaIds: [] },
        user,
        audience as 'vendor' | 'admin',
      ).expect(403);
    }
  });
});
