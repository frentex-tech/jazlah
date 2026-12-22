import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { App } from 'supertest/types';
import { Money } from '@common/money/money';
import { CLOCK } from '@common/time/clock.port';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PrismaService } from '@infra/database/prisma.service';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { OrderStatusChangedEvent } from '@modules/orders';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { holdRowLock } from './support/row-lock';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type PaymentBody = PlacedOrderBody & {
  payment: {
    id: string;
    amountHalalas: number;
    nextAction: { redirectUrl: string; returnUrl: string } | null;
  };
};

describe('Online payments (e2e)', () => {
  const clock = new TestClock();
  const fake = new FakePaymentProvider();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let admin: TestUser;
  let options: CatalogOptions;
  let productId: string;
  let vendorId: string;
  const couponIds: string[] = [];
  const bearer = (customer: TestUser) => `Bearer ${customer.accessToken}`;

  beforeAll(async () => {
    // The cases pick a day and then move time on by up to 15 minutes each.
    clock.keepClearOfDayChanges(4);
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    const config: PaymentsConfig = {
      activeProvider: 'fake',
      deploymentEnv: 'development',
      publicBaseUrl: 'http://localhost',
    };
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: FAKE_PAYMENT_SESSIONS, useValue: fake },
        {
          provide: paymentsConfig.KEY,
          useValue: config,
        },
      ],
    });
    prisma = app.get(PrismaService);
    await app.listen(0, '127.0.0.1');
    config.publicBaseUrl = await app.getUrl();
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    checkout = new CheckoutSteps(vendors, catalog);
    const vendor = await vendors.approvedVendor('online-payments-vendor');
    vendorId = vendor.vendorId;
    admin = vendor.admin;
    options = await catalog.options(admin);
    productId = await catalog.published(vendor.owner, admin, options);
  });

  afterEach(async () => {
    fake.failStatus = false;
    fake.failCreate = false;
    fake.failRefund = false;
    fake.timeoutAfterCreate = false;
    fake.statusAmount = null;
    if (!prisma || !vendorId) return;
    const payment = { order: { vendorId } };
    await prisma.refund.deleteMany({ where: { payment } });
    await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
    await prisma.paymentEvent.deleteMany({ where: { payment } });
    const attempts = await prisma.payment.findMany({
      where: payment,
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: attempts.map(({ id }) => id) } },
    });
    await prisma.payment.deleteMany({ where: payment });
    await prisma.order.deleteMany({ where: { vendorId } });
    await prisma.dayCapacity.deleteMany({ where: { vendorId } });
  });

  afterAll(async () => {
    if (!app) return;
    await prisma.coupon.deleteMany({ where: { id: { in: couponIds } } });
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
  });

  async function ready(label: string) {
    const customer = await checkout.namedCustomer(label);
    await checkout.addToCart(customer, productId, options, 1);
    const date = await checkout.choosePickupDay(customer);
    return { customer, date };
  }

  async function online(customer: TestUser): Promise<PaymentBody> {
    const res = await checkout
      .place(customer, randomUUID(), { paymentMethod: 'card' })
      .expect(201);
    return res.body as PaymentBody;
  }

  function detail(customer: TestUser, id: string) {
    return catalog.http
      .get(`/v1/customer/orders/${id}`)
      .set('Authorization', bearer(customer));
  }

  function retry(
    customer: TestUser,
    id: string,
    method: string,
    key: string | null = randomUUID(),
  ) {
    const req = catalog.http
      .post(`/v1/customer/orders/${id}/payments`)
      .set('Authorization', bearer(customer));
    return (key === null ? req : req.set('Idempotency-Key', key)).send({
      paymentMethod: method,
    });
  }

  function callback(id: string, amount?: Money) {
    const result = fake.resolve(id, 'captured', amount);
    if (result === null) throw new Error('Missing fake session');
    return result;
  }

  function postCallback(
    data: ReturnType<typeof callback>,
    signature = data.headers['x-fake-payment-signature'],
  ) {
    return catalog.http
      .post('/v1/webhooks/payments/fake')
      .set('Content-Type', 'application/json')
      .set('x-fake-payment-signature', signature)
      .send(data.rawBody.toString('utf8'));
  }

  async function capacity(date: string) {
    return prisma.dayCapacity.findFirst({
      where: { vendorId, date: new Date(`${date}T00:00:00Z`) },
    });
  }

  async function limit(date: string) {
    await prisma.dayCapacity.create({
      data: { vendorId, date: new Date(`${date}T00:00:00Z`), ordersLimit: 1 },
    });
  }

  it('places a card order, holds capacity, verifies the callback once and emits the transition', async () => {
    const { customer, date } = await ready('pay-capture');
    const { order, payment } = await online(customer);
    expect(order.status).toBe('pending_payment');
    expect(payment.nextAction).toMatchObject({ type: 'redirect' });
    expect((await capacity(date))?.ordersBooked).toBe(1);
    const events = app.get(EventEmitter2);
    const observed: OrderStatusChangedEvent[] = [];
    const onEvent = (event: OrderStatusChangedEvent) => observed.push(event);
    events.on(OrderStatusChangedEvent.eventName, onEvent);
    try {
      const signed = callback(payment.id);
      await postCallback(signed).expect(200);
      await postCallback(signed).expect(200);
      expect(
        await prisma.paymentEvent.count({ where: { paymentId: payment.id } }),
      ).toBe(1);
      expect(
        await prisma.paymentLedgerEntry.findMany({
          where: { paymentId: payment.id },
          select: { kind: true, amountHalalas: true },
        }),
      ).toEqual([
        { kind: 'capture', amountHalalas: BigInt(payment.amountHalalas) },
      ]);
      expect(
        await prisma.orderStatusHistory.count({
          where: { orderId: order.id, toStatus: 'confirmed' },
        }),
      ).toBe(1);
      expect(observed).toHaveLength(1);
      expect(
        (await prisma.order.findUnique({ where: { id: order.id } }))?.status,
      ).toBe('confirmed');
    } finally {
      events.off(OrderStatusChangedEvent.eventName, onEvent);
    }
  });

  it('serves the hosted payment page and sends its signed approval callback', async () => {
    const { customer } = await ready('pay-hosted-page');
    const { order, payment } = await online(customer);
    if (payment.nextAction === null)
      throw new Error('Missing hosted checkout URL');
    const path = new URL(payment.nextAction.redirectUrl).pathname;
    const page = await catalog.http.get(path).expect(200);
    expect(page.text).toContain(`${payment.id}/approve`);
    await catalog.http
      .post(`${path}/approve`)
      .expect(303)
      .expect('Location', payment.nextAction.returnUrl);
    expect(
      await prisma.paymentEvent.count({ where: { paymentId: payment.id } }),
    ).toBe(1);
    expect(
      (await prisma.order.findUnique({ where: { id: order.id } }))?.status,
    ).toBe('confirmed');
  });

  it('locks the order before marking payment captured', async () => {
    const { customer } = await ready('pay-lock');
    const { order, payment } = await online(customer);
    const lock = await holdRowLock(prisma, 'orders', order.id);
    const sent = postCallback(callback(payment.id)).then(
      (response) => response,
    );
    try {
      await lock.waitForWaiters(1);
      await prisma.$queryRaw`SELECT id FROM payments WHERE id = ${payment.id}::uuid FOR UPDATE NOWAIT`;
      expect(
        (await prisma.payment.findUnique({ where: { id: payment.id } }))
          ?.status,
      ).toBe('initiated');
      expect(
        await prisma.paymentEvent.count({ where: { paymentId: payment.id } }),
      ).toBe(0);
    } finally {
      await lock.release();
      expect((await sent).status).toBe(200);
    }
  });

  it('refuses a bad signature and a signed amount mismatch without writing an event', async () => {
    const { customer } = await ready('pay-signature-amount');
    const { order, payment } = await online(customer);
    const signed = callback(payment.id, Money.of(1));
    await postCallback(signed, 'bad').expect(401);
    await postCallback(signed).expect(503);
    expect(
      await prisma.paymentEvent.count({ where: { paymentId: payment.id } }),
    ).toBe(0);
    expect(
      (await prisma.order.findUnique({ where: { id: order.id } }))?.status,
    ).toBe('pending_payment');
  });

  it('refuses a signed and independently reported amount that differs from the attempt', async () => {
    const { customer } = await ready('pay-confirm-amount');
    const { order, payment } = await online(customer);
    fake.statusAmount = Money.of(1);
    await postCallback(callback(payment.id, fake.statusAmount)).expect(503);
    expect(
      await prisma.paymentEvent.count({ where: { paymentId: payment.id } }),
    ).toBe(0);
    expect(
      (await prisma.order.findUnique({ where: { id: order.id } }))?.status,
    ).toBe('pending_payment');
  });

  it.each([true, false])(
    'confirms on read when provider status becomes available, webhook=%s',
    async (sendWebhook) => {
      const { customer } = await ready(`pay-read-${sendWebhook}`);
      const { order, payment } = await online(customer);
      const signed = callback(payment.id);
      if (sendWebhook) {
        fake.failStatus = true;
        await postCallback(signed).expect(503);
        expect(
          (await detail(customer, order.id).expect(200)).body,
        ).toMatchObject({ status: 'pending_payment' });
        fake.failStatus = false;
        clock.advanceSeconds(11);
      }
      expect((await detail(customer, order.id).expect(200)).body).toMatchObject(
        { status: 'confirmed' },
      );
    },
  );

  it('expires on read and releases capacity', async () => {
    const { customer, date } = await ready('pay-expire-read');
    const next = await ready('pay-expire-reader-next');
    await limit(date);
    const { order, payment } = await online(customer);
    clock.advanceSeconds(901);
    expect((await detail(customer, order.id).expect(200)).body).toMatchObject({
      status: 'cancelled',
    });
    expect(
      (await prisma.payment.findUnique({ where: { id: payment.id } }))?.status,
    ).toBe('cancelled');
    expect((await capacity(date))?.ordersBooked).toBe(0);
    await checkout.place(next.customer).expect(201);
  });

  it('shows an expired slot as free without writes, then lets exactly one competing checkout reserve it', async () => {
    const { customer, date } = await ready('pay-reserve-first');
    const second = await ready('pay-reserve-second');
    const third = await ready('pay-reserve-third');
    await limit(date);
    const { order } = await online(customer);
    const days = () =>
      catalog.http
        .get('/v1/customer/checkout/days?method=pickup')
        .set('Authorization', bearer(second.customer))
        .expect(200);
    const availability = async () =>
      (
        (await days()).body as {
          items: {
            date: string;
            isAvailable: boolean;
            reason: string | null;
          }[];
        }
      ).items.find((day) => day.date === date);
    expect(await availability()).toMatchObject({
      isAvailable: false,
      reason: 'FULL',
    });
    await checkout.place(second.customer).expect(409);
    clock.advanceSeconds(901);
    expect(await availability()).toMatchObject({ isAvailable: true });
    expect(
      (await prisma.order.findUnique({ where: { id: order.id } }))?.status,
    ).toBe('pending_payment');
    const row = await capacity(date);
    if (row === null) throw new Error('Missing capacity row');
    const lock = await holdRowLock(prisma, 'day_capacities', row.id);
    const first = checkout.place(second.customer).then((response) => response);
    try {
      await lock.waitForWaiters(1);
      await checkout.place(third.customer).expect(409);
    } finally {
      await lock.release();
    }
    expect((await first).status).toBe(201);
    expect(
      (await prisma.order.findUnique({ where: { id: order.id } }))?.status,
    ).toBe('cancelled');
    expect((await capacity(date))?.ordersBooked).toBe(1);
  });

  it('reuses a same-method attempt, blocks method switching, and refunds a second capture', async () => {
    const { customer } = await ready('pay-double');
    const { order, payment } = await online(customer);
    await retry(customer, order.id, 'card', null).expect(400);
    const same = await retry(customer, order.id, 'card').expect(201);
    expect(same.body).toMatchObject({ payment: { id: payment.id } });
    await retry(customer, order.id, 'mada')
      .expect(409)
      .expect(({ body }) => {
        expect(body).toMatchObject({ code: 'PAYMENT_IN_PROGRESS' });
      });
    clock.advanceSeconds(601);
    const replacement = (await retry(customer, order.id, 'mada').expect(201))
      .body as PaymentBody;
    expect(replacement.payment.id).not.toBe(payment.id);
    await postCallback(callback(replacement.payment.id)).expect(200);
    const late = callback(payment.id);
    await postCallback(late).expect(200);
    await postCallback(late).expect(200);
    expect(
      await prisma.orderStatusHistory.count({
        where: { orderId: order.id, toStatus: 'confirmed' },
      }),
    ).toBe(1);
    expect(
      await prisma.refund.findUnique({ where: { paymentId: payment.id } }),
    ).toMatchObject({
      status: 'refunded',
      amountHalalas: BigInt(payment.amountHalalas),
    });
    expect(
      await prisma.auditLog.count({
        where: {
          action: 'payments.payment.late_captured',
          entityId: payment.id,
        },
      }),
    ).toBe(1);
  });

  it('refunds a capture after the order deadline', async () => {
    const { customer } = await ready('pay-late-expired');
    const { order, payment } = await online(customer);
    clock.advanceSeconds(901);
    await postCallback(callback(payment.id)).expect(200);
    expect(
      (await prisma.order.findUnique({ where: { id: order.id } }))?.status,
    ).toBe('cancelled');
    expect(
      await prisma.refund.findUnique({ where: { paymentId: payment.id } }),
    ).toMatchObject({
      status: 'refunded',
      amountHalalas: BigInt(payment.amountHalalas),
    });
    // QA7 J-4: the admin timeline shows the money taken and given back, after the capture.
    const res = await catalog.http
      .get(`/v1/admin/orders/${order.id}`)
      .set('Authorization', bearer(admin))
      .expect(200);
    const timeline = (
      res.body as {
        timeline: {
          kind: string;
          labelEn: string;
          amountHalalas: number | null;
        }[];
      }
    ).timeline;
    expect(
      timeline
        .filter(({ kind }) => kind !== 'status_changed')
        .map(({ kind, labelEn, amountHalalas }) => [
          kind,
          labelEn,
          amountHalalas,
        ]),
    ).toEqual([
      ['payment_captured', 'Paid (Credit card)', Number(payment.amountHalalas)],
      [
        'refund_created',
        'Refund to the card (succeeded)',
        Number(payment.amountHalalas),
      ],
    ]);
  });

  it('resumes a pending refund when delivery of the same webhook is retried', async () => {
    const { customer } = await ready('pay-refund-retry');
    const { order, payment } = await online(customer);
    clock.advanceSeconds(901);
    fake.failRefund = true;
    const signed = callback(payment.id);
    await postCallback(signed).expect(503);
    expect(
      await prisma.refund.findUnique({ where: { paymentId: payment.id } }),
    ).toMatchObject({ status: 'pending' });
    expect(
      (await prisma.order.findUnique({ where: { id: order.id } }))?.status,
    ).toBe('cancelled');
    fake.failRefund = false;
    await postCallback(signed).expect(200);
    expect(
      await prisma.refund.findUnique({ where: { paymentId: payment.id } }),
    ).toMatchObject({ status: 'refunded' });
    // Replayed webhook and resumed refund: one capture and one refund entry, netting to zero.
    expect(
      await prisma.paymentLedgerEntry.findMany({
        where: { paymentId: payment.id },
        select: { kind: true, amountHalalas: true },
        orderBy: { kind: 'asc' },
      }),
    ).toEqual([
      { kind: 'capture', amountHalalas: BigInt(payment.amountHalalas) },
      { kind: 'refund', amountHalalas: BigInt(payment.amountHalalas) },
    ]);
    expect(
      await prisma.outboxEvent.count({
        where: { sourceKey: `refund:${payment.id}` },
      }),
    ).toBe(1);
    expect(
      (
        await prisma.outboxEvent.findUnique({
          where: { sourceKey: `refund:${payment.id}` },
        })
      )?.payload,
    ).toMatchObject({ kind: 'refund_completed', orderId: order.id });
    expect(
      await prisma.auditLog.count({
        where: {
          entityId: payment.id,
          action: 'payments.payment.late_captured',
        },
      }),
    ).toBe(1);
  });

  it('recovers an intent timeout without creating a second provider session', async () => {
    const { customer } = await ready('pay-timeout');
    fake.timeoutAfterCreate = true;
    const { order, payment } = await online(customer);
    expect(payment.nextAction).toBeNull();
    fake.timeoutAfterCreate = false;
    expect(
      (await retry(customer, order.id, 'card').expect(201)).body,
    ).toMatchObject({
      payment: { id: payment.id, nextAction: { type: 'redirect' } },
    });
    expect(
      fake.calls.filter(
        (call) => call.paymentId === payment.id && call.operation === 'create',
      ),
    ).toHaveLength(1);
  });

  it('starts a new attempt with the same method after 10 minutes, cancelling the old one', async () => {
    const { customer } = await ready('pay-rotate-same');
    const { order, payment } = await online(customer);
    clock.advanceSeconds(601);
    fake.calls.length = 0;
    const replacement = (await retry(customer, order.id, 'card').expect(201))
      .body as PaymentBody;
    expect(replacement.payment.id).not.toBe(payment.id);
    expect(replacement.payment.nextAction).toMatchObject({ type: 'redirect' });
    expect(
      fake.calls.find(
        (call) =>
          call.operation === 'status' &&
          call.paymentId !== replacement.payment.id,
      ),
    ).toBeDefined();
    expect(
      (await prisma.payment.findUnique({ where: { id: payment.id } }))?.status,
    ).toBe('cancelled');
    expect(
      await prisma.payment.count({
        where: { orderId: order.id, status: 'initiated' },
      }),
    ).toBe(1);
    await postCallback(callback(replacement.payment.id)).expect(200);
    expect((await detail(customer, order.id).expect(200)).body).toMatchObject({
      status: 'confirmed',
    });
  });

  it('expires the unpaid orders on a list page, and only those', async () => {
    const { customer, date } = await ready('pay-expire-list');
    const other = await ready('pay-expire-list-other');
    const { order } = await online(customer);
    const { order: untouched } = await online(other.customer);
    clock.advanceSeconds(901);
    const page = await catalog.http
      .get('/v1/customer/orders')
      .set('Authorization', bearer(customer))
      .expect(200);
    expect(
      (page.body as { items: { id: string; status: string }[] }).items.find(
        (item) => item.id === order.id,
      ),
    ).toMatchObject({ status: 'cancelled' });
    expect(
      (await prisma.order.findUnique({ where: { id: order.id } }))?.status,
    ).toBe('cancelled');
    expect(
      (await prisma.order.findUnique({ where: { id: untouched.id } }))?.status,
    ).toBe('pending_payment');
    expect((await capacity(date))?.ordersBooked).toBe(1);
  });

  it.each(['unread expiry', 'read expiry', 'paid', 'cod', 'cancelled'])(
    'tracks coupon usage for %s',
    async (mode) => {
      const [{ customer }, next] = await Promise.all([
        ready(`coupon-first-${mode}`),
        ready(`coupon-next-${mode}`),
      ]);
      const coupon = await catalog.http
        .post('/v1/admin/coupons')
        .set('Authorization', bearer(admin))
        .send({
          code: `P${randomUUID().slice(0, 8)}`,
          type: 'percent',
          value: 10,
          usageLimit: 1,
          isActive: true,
          startsAt: new Date(clock.now().getTime() - 86_400_000).toISOString(),
          endsAt: new Date(clock.now().getTime() + 86_400_000).toISOString(),
          vendorIds: [vendorId],
          categoryIds: [],
          maxDiscountHalalas: null,
          minOrderHalalas: null,
          perUserLimit: null,
        })
        .expect(201);
      const created = coupon.body as { id: string; code: string };
      couponIds.push(created.id);
      const apply = (user: TestUser) =>
        catalog.http
          .post('/v1/customer/cart/coupon')
          .set('Authorization', bearer(user))
          .send({ code: created.code });
      await apply(customer).expect(200);
      if (mode === 'cod') {
        await checkout.place(customer).expect(201);
      } else if (mode === 'cancelled') {
        const placed = (await checkout.place(customer).expect(201))
          .body as PlacedOrderBody;
        expect(placed.order.status).toBe('new');
        await catalog.http
          .post(`/v1/admin/orders/${placed.order.id}/transition`)
          .set('Authorization', bearer(admin))
          .send({ to: 'cancelled', note: 'test cancellation' })
          .expect(200);
      } else {
        const { order, payment } = await online(customer);
        expect(payment.amountHalalas).toBe(order.totalHalalas);
        if (mode === 'paid')
          await postCallback(callback(payment.id)).expect(200);
        clock.advanceSeconds(901);
        if (mode === 'read expiry')
          await detail(customer, order.id).expect(200);
        if (mode === 'unread expiry') {
          expect(
            (await prisma.order.findUnique({ where: { id: order.id } }))
              ?.status,
          ).toBe('pending_payment');
        }
      }
      if (mode === 'paid' || mode === 'cod') {
        await apply(next.customer)
          .expect(422)
          .expect(({ body }) => {
            expect(body).toMatchObject({ code: 'COUPON_LIMIT_REACHED' });
          });
      } else {
        await apply(next.customer).expect(200);
        await checkout.place(next.customer).expect(201);
      }
    },
  );

  it('keeps Apple Pay and wallet unavailable and allows COD', async () => {
    const { customer } = await ready('pay-methods-refused');
    for (const method of ['applepay', 'wallet']) {
      await checkout
        .place(customer, randomUUID(), { paymentMethod: method })
        .expect(422);
    }
    await checkout
      .place(customer, randomUUID(), {
        paymentMethod: 'cod',
        walletAmountHalalas: 1,
      })
      .expect(404);
    expect((await checkout.place(customer).expect(201)).body).toMatchObject({
      payment: null,
    });
  });
});
