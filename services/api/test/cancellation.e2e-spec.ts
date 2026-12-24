import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { OutboxStore } from '@infra/database/outbox-store';
import { PrismaService } from '@infra/database/prisma.service';
import { Prisma } from '@infra/database/generated/prisma/client';
import { ApplyOrderPointsUseCase } from '@modules/loyalty/application/apply-order-points.use-case';
import { ProcessOrderPointsFeedUseCase } from '@modules/loyalty/application/process-order-points-feed.use-case';
import { OutboxOrderPointsFeed } from '@modules/loyalty/infrastructure/outbox-order-points-feed';
import { SendCardRefundsUseCase } from '@modules/refunds/application/send-card-refunds.use-case';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { Money } from '@common/money/money';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type PaidOrderBody = PlacedOrderBody & {
  payment: { id: string; amountHalalas: number } | null;
};
type OrderBody = {
  id: string;
  status: string;
  totalHalalas: number;
  canCancel: boolean;
  refunds: {
    amountHalalas: number;
    destination: string;
    status: string;
    reason: string;
  }[];
};

/**
 * Cancelling an order with a refund (CAN-API-1): the customer before preparing, an admin
 * at any stage before delivery; the refund to the wallet or the card; the day's capacity
 * given back. Writes `operations_settings.features`, so it runs in the serial phase.
 */
describe('Cancellation (e2e)', () => {
  const fake = new FakePaymentProvider();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let admin: TestUser;
  let owner: TestUser;
  let options: CatalogOptions;
  let productId: string;
  let vendorId: string;
  let savedFeatures: string;
  const customerIds: string[] = [];

  const setFlag = (flag: string, on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object(${flag}::text, ${on}::boolean)
    WHERE "singleton"`;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    const config: PaymentsConfig = {
      activeProvider: 'fake',
      deploymentEnv: 'development',
      publicBaseUrl: 'http://localhost',
    };
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: FAKE_PAYMENT_SESSIONS, useValue: fake },
        { provide: paymentsConfig.KEY, useValue: config },
      ],
    });
    prisma = app.get(PrismaService);
    await app.listen(0, '127.0.0.1');
    config.publicBaseUrl = await app.getUrl();
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    checkout = new CheckoutSteps(vendors, catalog);
    const vendor = await vendors.approvedVendor('cancellation-vendor');
    vendorId = vendor.vendorId;
    admin = vendor.admin;
    owner = vendor.owner;
    options = await catalog.options(admin);
    productId = await catalog.published(vendor.owner, admin, options);
    const settings = await prisma.operationsSettings.findUnique({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = JSON.stringify(settings?.features ?? {});
    await setFlag('wallet', true);
    await setFlag('cancellation', true);
    await setFlag('loyalty', true);
  });

  afterAll(async () => {
    if (!app) return;
    try {
      await prisma.$executeRaw`
        UPDATE "operations_settings" SET "features" = ${savedFeatures}::jsonb
        WHERE "singleton"`;
      const payment = { order: { vendorId } };
      await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
      await prisma.orderRefund.deleteMany({ where: { order: { vendorId } } });
      await prisma.walletTransaction.deleteMany({
        where: { wallet: { userId: { in: customerIds } } },
      });
      await prisma.wallet.deleteMany({
        where: { userId: { in: customerIds } },
      });
      await prisma.pointsTransaction.deleteMany({
        where: { userId: { in: customerIds } },
      });
      await prisma.pointsAccount.deleteMany({
        where: { userId: { in: customerIds } },
      });
      await prisma.auditLog.deleteMany({
        where: { entityId: { in: customerIds } },
      });
      await prisma.auditLog.deleteMany({
        where: { entity: 'order', actorId: admin.userId },
      });
      await prisma.paymentEvent.deleteMany({ where: { payment } });
      await prisma.payment.deleteMany({ where: payment });
      await prisma.shipment.deleteMany({ where: { vendorId } });
      await prisma.order.deleteMany({ where: { vendorId } });
      await prisma.dayCapacity.deleteMany({ where: { vendorId } });
      await catalog.cleanUp();
      await vendors.cleanUp();
    } finally {
      await app.close();
    }
  });

  const bearer = (user: TestUser) => `Bearer ${user.accessToken}`;

  /** A confirmed pickup order paid in full by card; the day's capacity it booked. */
  async function paidOrder(label: string) {
    const customer = await checkout.namedCustomer(label);
    customerIds.push(customer.userId);
    await checkout.addToCart(customer, productId, options, 1);
    await checkout.choosePickupDay(customer);
    const placed = await checkout
      .place(customer, randomUUID(), { paymentMethod: 'card' })
      .expect(201);
    const { order, payment } = placed.body as PaidOrderBody;
    if (payment === null) throw new Error('Missing card payment');
    const captured = fake.resolve(payment.id, 'captured');
    if (captured === null) throw new Error('Missing fake session');
    await catalog.http
      .post('/v1/webhooks/payments/fake')
      .set('Content-Type', 'application/json')
      .set(
        'x-fake-payment-signature',
        captured.headers['x-fake-payment-signature'],
      )
      .send(captured.rawBody.toString('utf8'))
      .expect(200);
    return { customer, orderId: order.id };
  }

  const booked = async () =>
    (
      await prisma.dayCapacity.aggregate({
        where: { vendorId },
        _sum: { ordersBooked: true },
      })
    )._sum.ordersBooked ?? 0;

  async function balanceOf(customer: TestUser): Promise<number> {
    const res = await catalog.http
      .get('/v1/customer/wallet')
      .set('Authorization', bearer(customer))
      .expect(200);
    return (res.body as { balanceHalalas: number }).balanceHalalas;
  }

  /**
   * QA H-8 invariant: the synced `refund_pending_halalas` equals what the detail reads
   * live (`refundableHalalas`, for a cancelled or returned order; 0 otherwise), and the
   * «بانتظار الاسترداد» list carries the order with that amount exactly when above 0.
   */
  async function expectRefundPendingInSync(orderId: string): Promise<number> {
    const detail = (
      await catalog.http
        .get(`/v1/admin/orders/${orderId}`)
        .set('Authorization', bearer(admin))
        .expect(200)
    ).body as { number: string; status: string; refundableHalalas: number };
    const live = ['cancelled', 'returned'].includes(detail.status)
      ? detail.refundableHalalas
      : 0;
    const row = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { refundPendingHalalas: true },
    });
    expect({ orderId, synced: row.refundPendingHalalas }).toEqual({
      orderId,
      synced: live,
    });
    const listed = (
      await catalog.http
        .get('/v1/admin/orders')
        .query({ refundPending: 'true', q: detail.number })
        .set('Authorization', bearer(admin))
        .expect(200)
    ).body as { items: { id: string; refundPendingHalalas: number }[] };
    expect(listed.items).toEqual(
      live > 0
        ? [expect.objectContaining({ id: orderId, refundPendingHalalas: live })]
        : [],
    );
    return live;
  }

  const cancel = (
    customer: TestUser,
    orderId: string,
    key: string,
    refundTo = 'wallet',
  ) =>
    catalog.http
      .post(`/v1/customer/orders/${orderId}/cancel`)
      .set('Authorization', bearer(customer))
      .set('Idempotency-Key', key)
      .send({ reason: 'changed_mind', refundTo });

  it('cancels a confirmed card order to the wallet: the balance grows and the capacity comes back', async () => {
    const { customer, orderId } = await paidOrder('cancel-to-wallet');
    const detail = await catalog.http
      .get(`/v1/customer/orders/${orderId}`)
      .set('Authorization', bearer(customer))
      .expect(200);
    const order = detail.body as OrderBody;
    expect(order).toMatchObject({
      status: 'confirmed',
      canCancel: true,
      refunds: [],
    });
    const quote = await catalog.http
      .get(`/v1/customer/orders/${orderId}/cancellation-quote`)
      .set('Authorization', bearer(customer))
      .expect(200);
    expect(quote.body).toMatchObject({
      refundHalalas: order.totalHalalas,
      cancellationFeeHalalas: 0,
      originalAllowed: true,
    });
    const before = await booked();
    const key = randomUUID();

    const res = await cancel(customer, orderId, key).expect(200);

    expect(res.body).toMatchObject({
      status: 'cancelled',
      canCancel: false,
      refunds: [
        {
          amountHalalas: order.totalHalalas,
          destination: 'wallet',
          status: 'succeeded',
          reason: 'changed_mind',
        },
      ],
    });
    // The cancel answers the full customer detail, as GET does (QA J-1).
    expect(res.body).toEqual(
      (
        await catalog.http
          .get(`/v1/customer/orders/${orderId}`)
          .set('Authorization', bearer(customer))
          .expect(200)
      ).body,
    );
    expect(await balanceOf(customer)).toBe(order.totalHalalas);
    expect(await booked()).toBe(before - 1);

    const again = await cancel(customer, orderId, key).expect(200);
    expect((again.body as OrderBody).refunds).toHaveLength(1);
    expect(await balanceOf(customer)).toBe(order.totalHalalas);
    await cancel(customer, orderId, key, 'card').expect(422);
  });

  it('refuses the customer once the store is preparing, and another customer’s order', async () => {
    const { customer, orderId } = await paidOrder('cancel-preparing');
    const stranger = await checkout.namedCustomer('cancel-stranger');
    customerIds.push(stranger.userId);
    await cancel(stranger, orderId, randomUUID()).expect(404);
    await prisma.order.update({
      where: { id: orderId },
      data: { status: 'preparing' },
    });

    const res = await cancel(customer, orderId, randomUUID()).expect(409);

    expect(res.body).toMatchObject({ code: 'CANCEL_NOT_ALLOWED' });
    expect(await prisma.orderRefund.count({ where: { orderId } })).toBe(0);
  });

  it('lets an admin cancel while preparing with a partial refund, and no more than was paid', async () => {
    const { customer, orderId } = await paidOrder('cancel-admin');
    await prisma.order.update({
      where: { id: orderId },
      data: { status: 'preparing' },
    });
    const adminCancel = (body: object) =>
      catalog.http
        .post(`/v1/admin/orders/${orderId}/cancel`)
        .set('Authorization', bearer(admin))
        .send({ reason: 'نفد المنتج عند المتجر', refundTo: 'wallet', ...body });

    const tooMuch = await adminCancel({ refundHalalas: 100_000_000 }).expect(
      422,
    );
    expect(tooMuch.body).toMatchObject({ code: 'REFUND_EXCEEDS_PAID' });

    const res = await adminCancel({ refundHalalas: 5_000 }).expect(200);
    expect(res.body).toMatchObject({
      status: 'cancelled',
      refunds: [
        { amountHalalas: 5_000, destination: 'wallet', status: 'succeeded' },
      ],
    });
    // The cancel answers the full admin detail, as GET does (QA J-1).
    expect(res.body).toEqual(
      (
        await catalog.http
          .get(`/v1/admin/orders/${orderId}`)
          .set('Authorization', bearer(admin))
          .expect(200)
      ).body,
    );
    expect(await balanceOf(customer)).toBe(5_000);
    await adminCancel({}).expect(409);
  });

  it('tells admins canCancel exactly when the admin cancel route takes the order (QA F-4)', async () => {
    const statuses = [
      ['confirmed', true],
      ['preparing', true],
      ['out_for_delivery', true],
      ['delivered', false],
      ['returned', false],
    ] as const;
    const orders = await Promise.all(
      statuses.map(async ([status]) => {
        const { orderId } = await paidOrder(`can-cancel-${status}`);
        await prisma.order.update({ where: { id: orderId }, data: { status } });
        return orderId;
      }),
    );
    const detailOf = async (orderId: string) =>
      (
        await catalog.http
          .get(`/v1/admin/orders/${orderId}`)
          .set('Authorization', bearer(admin))
          .expect(200)
      ).body as { canCancel: boolean; allowedTransitions: string[] };
    const adminCancel = (orderId: string) =>
      catalog.http
        .post(`/v1/admin/orders/${orderId}/cancel`)
        .set('Authorization', bearer(admin))
        .send({ reason: 'نفد المنتج عند المتجر', refundTo: 'wallet' });

    await setFlag('cancellation', false);
    try {
      // The route is closed with the flag off, so the detail says no.
      expect(await detailOf(orders[0])).toMatchObject({ canCancel: false });
      const closed = await adminCancel(orders[0]).expect(404);
      expect(closed.body).toMatchObject({ code: 'FEATURE_DISABLED' });
    } finally {
      await setFlag('cancellation', true);
    }

    for (const [index, [status, expected]] of statuses.entries()) {
      const detail = await detailOf(orders[index]);
      expect({ status, canCancel: detail.canCancel }).toEqual({
        status,
        canCancel: expected,
      });
      // allowedTransitions stays the state machine's: no refunding cancel in it.
      expect(detail.allowedTransitions).not.toContain('cancelled');
      const res = await adminCancel(orders[index]).expect(expected ? 200 : 409);
      expect(res.body).toMatchObject(
        expected
          ? { status: 'cancelled' }
          : { code: 'ORDER_TRANSITION_NOT_ALLOWED' },
      );
    }
  });

  it('shows admins a card refund still pending after a day as overdue', async () => {
    const { orderId } = await paidOrder('cancel-card-overdue');
    const res = await catalog.http
      .post(`/v1/admin/orders/${orderId}/cancel`)
      .set('Authorization', bearer(admin))
      .send({ reason: 'طلب العميل بالهاتف', refundTo: 'card' })
      .expect(200);
    expect(res.body).toMatchObject({
      refunds: [{ destination: 'original', status: 'pending', overdue: false }],
    });
    await prisma.orderRefund.updateMany({
      where: { orderId },
      data: { createdAt: new Date(Date.now() - 25 * 60 * 60 * 1_000) },
    });

    const detail = await catalog.http
      .get(`/v1/admin/orders/${orderId}`)
      .set('Authorization', bearer(admin))
      .expect(200);

    expect(detail.body).toMatchObject({
      refunds: [{ destination: 'original', status: 'pending', overdue: true }],
    });

    // The way out: the same amount to the wallet, once; the card refund is failed.
    const [card] = (detail.body as { refunds: { id: string }[] }).refunds;
    const toWallet = () =>
      catalog.http
        .post(`/v1/admin/refunds/${card.id}/to-wallet`)
        .set('Authorization', bearer(admin));
    const moved = await toWallet().expect(200);
    const again = await toWallet().expect(200);
    expect(again.body).toEqual(moved.body);
    const after = await catalog.http
      .get(`/v1/admin/orders/${orderId}`)
      .set('Authorization', bearer(admin))
      .expect(200);
    const { refunds } = after.body as {
      refunds: { id: string; destination: string; status: string }[];
    };
    expect(refunds).toHaveLength(2);
    expect(refunds).toContainEqual(
      expect.objectContaining({ id: card.id, status: 'failed' }),
    );
    expect(refunds).toContainEqual(
      expect.objectContaining({
        id: (moved.body as { refundId: string }).refundId,
        destination: 'wallet',
        status: 'succeeded',
      }),
    );
    expect(
      await prisma.auditLog.count({
        where: {
          action: 'refunds.card_refund.to_wallet',
          actorId: admin.userId,
        },
      }),
    ).toBe(1);
  });

  it('refunds part of a card payment through the fake, and refuses to move a fresh card refund', async () => {
    const { customer, orderId } = await paidOrder('cancel-card-partial');
    const res = await catalog.http
      .post(`/v1/admin/orders/${orderId}/cancel`)
      .set('Authorization', bearer(admin))
      .send({ reason: 'قطعة ناقصة', refundTo: 'card', refundHalalas: 1_234 })
      .expect(200);
    const [card] = (res.body as { refunds: { id: string }[] }).refunds;
    const early = await catalog.http
      .post(`/v1/admin/refunds/${card.id}/to-wallet`)
      .set('Authorization', bearer(admin))
      .expect(409);
    expect(early.body).toMatchObject({
      code: 'REFUND_NOT_REDIRECTABLE',
      details: { status: 'pending' },
    });
    await catalog.http
      .post(`/v1/admin/refunds/${card.id}/to-wallet`)
      .set('Authorization', bearer(customer))
      .expect(403);
    await catalog.http
      .post(`/v1/admin/refunds/${randomUUID()}/to-wallet`)
      .set('Authorization', bearer(admin))
      .expect(404);

    await app.get(SendCardRefundsUseCase).execute(50);

    const refund = await prisma.orderRefund.findUnique({
      where: { id: card.id },
    });
    expect(refund).toMatchObject({
      status: 'succeeded',
      amountHalalas: 1_234n,
    });
    const ledgerEntries = await prisma.paymentLedgerEntry.findMany({
      where: { orderRefundId: card.id },
    });
    expect(ledgerEntries).toHaveLength(1);
    expect(ledgerEntries[0]).toMatchObject({
      kind: 'refund',
      orderRefundId: card.id,
      amountHalalas: 1_234n,
    });
  });

  it('records two partial card refunds of one payment once each, and shows each once on the timeline (#801)', async () => {
    const { orderId } = await paidOrder('cancel-card-two-partials');
    const cancelled = await catalog.http
      .post(`/v1/admin/orders/${orderId}/cancel`)
      .set('Authorization', bearer(admin))
      .send({ reason: 'قطعة ناقصة', refundTo: 'card', refundHalalas: 1_234 })
      .expect(200);
    const [first] = (cancelled.body as { refunds: { id: string }[] }).refunds;
    await catalog.http
      .post(`/v1/admin/orders/${orderId}/refund`)
      .set('Authorization', bearer(admin))
      .set('Idempotency-Key', randomUUID())
      .send({ reason: 'قطعة ثانية', refundTo: 'card', refundHalalas: 2_000 })
      .expect(200);
    const refunds = await prisma.orderRefund.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
    });
    expect(refunds.map((r) => [r.destination, r.amountHalalas])).toEqual([
      ['original', 1_234n],
      ['original', 2_000n],
    ]);
    expect(refunds[0].id).toBe(first.id);
    const payment = await prisma.payment.findFirstOrThrow({
      where: { orderId, status: 'captured' },
    });
    const refundRows = () =>
      prisma.paymentLedgerEntry.findMany({
        where: { paymentId: payment.id, kind: 'refund' },
        orderBy: { amountHalalas: 'asc' },
      });

    await app.get(SendCardRefundsUseCase).execute(50);
    const rows = await refundRows();
    expect(rows.map((row) => [row.orderRefundId, row.amountHalalas])).toEqual([
      [refunds[0].id, 1_234n],
      [refunds[1].id, 2_000n],
    ]);

    // A second pass finds nothing left to send and writes nothing.
    await app.get(SendCardRefundsUseCase).execute(50);
    expect(await refundRows()).toEqual(rows);

    const detail = await catalog.http
      .get(`/v1/admin/orders/${orderId}`)
      .set('Authorization', bearer(admin))
      .expect(200);
    const timeline = (
      detail.body as {
        timeline: {
          kind: string;
          labelEn: string;
          amountHalalas: number | null;
          actorName: string | null;
        }[];
      }
    ).timeline;
    // Before QA10 M-1 each refund also showed as an actorless ledger line: four, not two.
    expect(
      timeline
        .filter((entry) => entry.kind === 'refund_created')
        .map(({ labelEn, amountHalalas, actorName }) => [
          labelEn,
          amountHalalas,
          actorName,
        ]),
    ).toEqual([
      ['Refund to the card (succeeded)', 1_234, admin.phone],
      ['Refund to the card (succeeded)', 2_000, admin.phone],
    ]);
  });

  describe('rejecting an order through the plain transition (QA M-2)', () => {
    const WALLET = 1_500;
    const POINTS = 600;

    /** A confirmed-by-nobody COD order paying WALLET from the wallet and POINTS in points. */
    async function codOrder(label: string) {
      const customer = await checkout.namedCustomer(label);
      customerIds.push(customer.userId);
      await catalog.http
        .post(`/v1/admin/customers/${customer.userId}/wallet/adjustments`)
        .set('Authorization', bearer(admin))
        .set('Idempotency-Key', randomUUID())
        .send({ type: 'credit', amountHalalas: WALLET, reason: 'رصيد تجربة' })
        .expect(201);
      await catalog.http
        .post(`/v1/admin/customers/${customer.userId}/points/adjustments`)
        .set('Authorization', bearer(admin))
        .set('Idempotency-Key', randomUUID())
        .send({ type: 'credit', points: POINTS, reason: 'نقاط تجربة' })
        .expect(201);
      await checkout.addToCart(customer, productId, options, 1);
      await checkout.choosePickupDay(customer);
      const placed = await checkout
        .place(customer, randomUUID(), {
          paymentMethod: 'cod',
          walletAmountHalalas: WALLET,
          pointsToRedeem: POINTS,
        })
        .expect(201);
      const { order } = placed.body as PlacedOrderBody;
      expect(order.status).toBe('new');
      // QA R-M-2: the placement answers the same `canCancel` as the detail.
      const detail = await catalog.http
        .get(`/v1/customer/orders/${order.id}`)
        .set('Authorization', bearer(customer))
        .expect(200);
      expect((placed.body as { order: OrderBody }).order.canCancel).toBe(true);
      expect((detail.body as OrderBody).canCancel).toBe(true);
      expect(await balanceOf(customer)).toBe(0);
      expect(await pointsOf(customer)).toBe(0);
      return { customer, orderId: order.id };
    }

    async function pointsOf(customer: TestUser): Promise<number> {
      const res = await catalog.http
        .get('/v1/customer/points')
        .set('Authorization', bearer(customer))
        .expect(200);
      return (res.body as { balancePoints: number }).balancePoints;
    }

    /** Loyalty's feed, as its job runs it, over this order only. */
    function runPointsFeed(orderId: string) {
      const store = app.get(OutboxStore);
      const ours = {
        // Asked by order, not the store's oldest 100: a local database keeps other runs' rows.
        pending: () =>
          prisma.outboxEvent.findMany({
            where: {
              topic: 'loyalty.order-points',
              processedAt: null,
              payload: { path: ['orderId'], equals: orderId },
            },
            orderBy: { createdAt: 'asc' },
          }),
        complete: (id: string) => store.complete(id),
      } as unknown as OutboxStore;
      return new ProcessOrderPointsFeedUseCase(
        new OutboxOrderPointsFeed(ours),
        app.get(ApplyOrderPointsUseCase),
      ).execute();
    }

    const reject = (
      orderId: string,
      by: 'vendor' | 'admin' = 'vendor',
    ): Promise<{ status: number }> =>
      catalog.http
        .post(`/v1/${by}/orders/${orderId}/transition`)
        .set('Authorization', bearer(by === 'vendor' ? owner : admin))
        .send({ to: 'cancelled', note: 'نفد المنتج عند المتجر' })
        .then((res) => res);

    async function walletKinds(customer: TestUser) {
      const rows = await prisma.walletTransaction.findMany({
        where: { wallet: { userId: customer.userId } },
        orderBy: { createdAt: 'asc' },
        select: { kind: true, amountHalalas: true },
      });
      return rows.map((row) => [row.kind, Number(row.amountHalalas)]);
    }

    it('gives the wallet part and the points back when the store rejects a COD order, once', async () => {
      const { customer, orderId } = await codOrder('reject-cod-wallet');

      expect((await reject(orderId)).status).toBe(200);
      expect((await reject(orderId)).status).toBe(409);
      await runPointsFeed(orderId);
      await runPointsFeed(orderId);

      expect(await balanceOf(customer)).toBe(WALLET);
      expect(await pointsOf(customer)).toBe(POINTS);
      expect(await walletKinds(customer)).toEqual([
        ['admin_credit', WALLET],
        ['order_payment', -WALLET],
        ['payment_restored', WALLET],
      ]);
      const detail = await catalog.http
        .get(`/v1/admin/orders/${orderId}`)
        .set('Authorization', bearer(admin))
        .expect(200);
      expect(detail.body).toMatchObject({
        status: 'cancelled',
        payment: {
          walletHalalas: WALLET,
          walletRestoredHalalas: WALLET,
          // QA R-M-1: the wallet paid, no cash was ever collected, and the part given
          // back is a refund.
          walletPaidHalalas: WALLET,
          cardOrCashPaidHalalas: 0,
          walletGivenBackHalalas: WALLET,
        },
        refunds: [],
      });
      // Never sold, so nothing for the store's ledger.
      expect(await prisma.vendorLedgerEntry.count({ where: { orderId } })).toBe(
        0,
      );
    });

    it('gives it back once when the store and an admin reject at the same time', async () => {
      const { customer, orderId } = await codOrder('reject-race');

      const statuses = (
        await Promise.all([reject(orderId), reject(orderId, 'admin')])
      )
        .map((res) => res.status)
        .sort();

      expect(statuses).toEqual([200, 409]);
      expect(await balanceOf(customer)).toBe(WALLET);
      expect(await walletKinds(customer)).toEqual([
        ['admin_credit', WALLET],
        ['order_payment', -WALLET],
        ['payment_restored', WALLET],
      ]);
    });

    it('gives a returned card + wallet order its wallet part back, and lets an admin refund the card, never more than was paid (after a declined attempt, QA R-M-1)', async () => {
      const customer = await checkout.namedCustomer('returned-card-wallet');
      customerIds.push(customer.userId);
      await catalog.http
        .post(`/v1/admin/customers/${customer.userId}/wallet/adjustments`)
        .set('Authorization', bearer(admin))
        .set('Idempotency-Key', randomUUID())
        .send({ type: 'credit', amountHalalas: WALLET, reason: 'رصيد تجربة' })
        .expect(201);
      await checkout.addToCart(customer, productId, options, 1);
      await checkout.choosePickupDay(customer);
      // Attempt 1 takes 500 from the wallet and is declined: the 500 comes back, never paid.
      const DECLINED = 500;
      const PAID = 700;
      const placed = await checkout
        .place(customer, randomUUID(), {
          paymentMethod: 'card',
          walletAmountHalalas: DECLINED,
        })
        .expect(201);
      const { order, payment: attempt } = placed.body as PaidOrderBody;
      if (attempt === null) throw new Error('Missing card payment');
      const declined = fake.resolve(attempt.id, 'failed');
      if (declined === null) throw new Error('Missing fake session');
      await catalog.http
        .post('/v1/webhooks/payments/fake')
        .set('Content-Type', 'application/json')
        .set(
          'x-fake-payment-signature',
          declined.headers['x-fake-payment-signature'],
        )
        .send(declined.rawBody.toString('utf8'))
        .expect(200);
      expect(await balanceOf(customer)).toBe(WALLET);
      // Attempt 2 takes 700 and the card is captured.
      const retried = await catalog.http
        .post(`/v1/customer/orders/${order.id}/payments`)
        .set('Authorization', bearer(customer))
        .set('Idempotency-Key', randomUUID())
        .send({ paymentMethod: 'card', walletAmountHalalas: PAID })
        .expect(201);
      const { payment } = retried.body as PaidOrderBody;
      if (payment === null) throw new Error('Missing card payment');
      expect(payment.amountHalalas).toBe(order.totalHalalas - PAID);
      const captured = fake.resolve(payment.id, 'captured');
      if (captured === null) throw new Error('Missing fake session');
      await catalog.http
        .post('/v1/webhooks/payments/fake')
        .set('Content-Type', 'application/json')
        .set(
          'x-fake-payment-signature',
          captured.headers['x-fake-payment-signature'],
        )
        .send(captured.rawBody.toString('utf8'))
        .expect(200);
      // A failed delivery: only the courier path reaches it, so the row is set directly.
      await prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'delivery_failed',
          fulfilmentMethod: 'delivery',
          pickupSnapshot: Prisma.DbNull,
          addressSnapshot: {
            label: 'البيت',
            location: { latitude: 24.7136, longitude: 46.6753 },
            city: 'الرياض',
            district: null,
            street: null,
            building: null,
            shortNationalAddress: null,
            driverInstructions: null,
          },
          windowStart: '16:00',
          windowEnd: '20:00',
        },
      });
      await prisma.shipment.create({
        data: {
          orderId: order.id,
          vendorId,
          deliveryDate: new Date(`${order.fulfilmentDate}T00:00:00Z`),
          windowStart: '16:00',
          windowEnd: '20:00',
          provider: 'manual',
          status: 'failed',
          pickupPoint: {
            kind: 'vendor',
            id: vendorId,
            name: 'المتجر',
            phone: null,
            latitude: null,
            longitude: null,
            address: null,
          },
          deliveryAddress: {
            name: 'العميل',
            phone: customer.phone,
            latitude: 24.7136,
            longitude: 46.6753,
            city: 'الرياض',
            district: null,
            street: null,
            building: null,
            instructions: null,
          },
          codAmountHalalas: 0n,
        },
      });
      const refund = (body: object, key = randomUUID()) =>
        catalog.http
          .post(`/v1/admin/orders/${order.id}/refund`)
          .set('Authorization', bearer(admin))
          .set('Idempotency-Key', key)
          .send({ reason: 'رجع الطلب بعد تعذّر التوصيل', ...body });

      const early = await refund({ refundTo: 'card' }).expect(409);
      expect(early.body).toMatchObject({
        code: 'ORDER_NOT_RETURNED',
        details: { status: 'delivery_failed' },
      });
      await catalog.http
        .post(`/v1/admin/orders/${order.id}/transition`)
        .set('Authorization', bearer(admin))
        .send({ to: 'returned' })
        .expect(200);
      expect(await balanceOf(customer)).toBe(WALLET);
      // The wallet part came back with the return; the card part waits.
      expect(await expectRefundPendingInSync(order.id)).toBe(
        payment.amountHalalas,
      );
      const detail = await catalog.http
        .get(`/v1/admin/orders/${order.id}`)
        .set('Authorization', bearer(admin))
        .expect(200);
      expect(detail.body).toMatchObject({
        status: 'returned',
        payment: {
          walletHalalas: DECLINED + PAID,
          walletRestoredHalalas: DECLINED + PAID,
          // QA R-M-1: only the retry's 700 paid, and it came back as a refund.
          walletPaidHalalas: PAID,
          cardOrCashPaidHalalas: payment.amountHalalas,
          walletGivenBackHalalas: PAID,
        },
        refundableHalalas: payment.amountHalalas,
        refundableCardHalalas: payment.amountHalalas,
      });
      // The CSV says the same: wallet + card = total, and the 700 under refunded.
      const today = RiyadhCalendar.dateOf(new Date());
      const exported = await catalog.http
        .get('/v1/admin/orders/export')
        .query({ from: today, to: today, vendorId })
        .set('Authorization', bearer(admin))
        .expect(200);
      const sar = (halalas: number) => Money.of(halalas).toSignedSarText();
      const csvRow = (exported.body as { content: string }).content
        .split('\r\n')
        .find((line) => line.startsWith(`${order.number},`));
      expect(
        csvRow?.endsWith(
          `,${sar(PAID)},${sar(payment.amountHalalas)},${sar(PAID)}`,
        ),
      ).toBe(true);

      const tooMuch = await refund({
        refundTo: 'card',
        refundHalalas: payment.amountHalalas + 1,
      }).expect(422);
      expect(tooMuch.body).toMatchObject({
        code: 'REFUND_EXCEEDS_PAID',
        details: { refundableHalalas: payment.amountHalalas },
      });
      // Two at once: the order lock lets one through, the other finds nothing left.
      const keys = [randomUUID(), randomUUID()];
      const [first, second] = await Promise.all(
        keys.map((one) => refund({ refundTo: 'card' }, one)),
      );
      expect([first.status, second.status].sort()).toEqual([200, 422]);
      const key = first.status === 200 ? keys[0] : keys[1];
      expect(await expectRefundPendingInSync(order.id)).toBe(0);
      const retry = await refund({ refundTo: 'card' }, key).expect(200);
      expect((retry.body as OrderBody).refunds).toEqual([
        expect.objectContaining({
          destination: 'original',
          amountHalalas: payment.amountHalalas,
          status: 'pending',
        }),
      ]);
      await refund({ refundTo: 'wallet' }, key).expect(422);
      const after = await catalog.http
        .get(`/v1/admin/orders/${order.id}`)
        .set('Authorization', bearer(admin))
        .expect(200);
      expect(after.body).toMatchObject({
        refundableHalalas: 0,
        refundableCardHalalas: 0,
      });
      expect(await balanceOf(customer)).toBe(WALLET);
      expect(
        await prisma.auditLog.count({
          where: {
            action: 'refunds.refund.created',
            entityId: order.id,
            actorId: admin.userId,
          },
        }),
      ).toBe(1);
    });

    it('cancels a paid card + wallet order only with a refund, which gives the wallet part back once', async () => {
      const customer = await checkout.namedCustomer('reject-card-wallet');
      customerIds.push(customer.userId);
      await catalog.http
        .post(`/v1/admin/customers/${customer.userId}/wallet/adjustments`)
        .set('Authorization', bearer(admin))
        .set('Idempotency-Key', randomUUID())
        .send({ type: 'credit', amountHalalas: WALLET, reason: 'رصيد تجربة' })
        .expect(201);
      await checkout.addToCart(customer, productId, options, 1);
      await checkout.choosePickupDay(customer);
      const placed = await checkout
        .place(customer, randomUUID(), {
          paymentMethod: 'card',
          walletAmountHalalas: WALLET,
        })
        .expect(201);
      const { order, payment } = placed.body as PaidOrderBody;
      if (payment === null) throw new Error('Missing card payment');
      const captured = fake.resolve(payment.id, 'captured');
      if (captured === null) throw new Error('Missing fake session');
      await catalog.http
        .post('/v1/webhooks/payments/fake')
        .set('Content-Type', 'application/json')
        .set(
          'x-fake-payment-signature',
          captured.headers['x-fake-payment-signature'],
        )
        .send(captured.rawBody.toString('utf8'))
        .expect(200);

      // Paid orders are confirmed: the plain transition cannot cancel them.
      expect((await reject(order.id)).status).toBe(409);
      expect((await reject(order.id, 'admin')).status).toBe(409);
      const res = await catalog.http
        .post(`/v1/admin/orders/${order.id}/cancel`)
        .set('Authorization', bearer(admin))
        .send({ reason: 'نفد المنتج عند المتجر', refundTo: 'card' })
        .expect(200);

      expect(res.body).toMatchObject({
        status: 'cancelled',
        payment: { walletHalalas: WALLET, walletRestoredHalalas: 0 },
      });
      const { refunds } = res.body as OrderBody;
      expect(
        refunds.map((refund) => [refund.destination, refund.amountHalalas]),
      ).toEqual(
        expect.arrayContaining([
          ['original', payment.amountHalalas],
          ['wallet', WALLET],
        ]),
      );
      expect(refunds).toHaveLength(2);
      expect(await balanceOf(customer)).toBe(WALLET);
    });
  });

  describe('refunding the rest of a partially cancelled order (QA G-2)', () => {
    /** A confirmed pickup order: by the wallet in full, or `walletHalalas` of it and the rest by card. */
    async function placed(label: string, walletHalalas: number | 'all') {
      const customer = await checkout.namedCustomer(label);
      customerIds.push(customer.userId);
      await catalog.http
        .post(`/v1/admin/customers/${customer.userId}/wallet/adjustments`)
        .set('Authorization', bearer(admin))
        .set('Idempotency-Key', randomUUID())
        .send({
          type: 'credit',
          amountHalalas: 10_000_000,
          reason: 'رصيد تجربة',
        })
        .expect(201);
      await checkout.addToCart(customer, productId, options, 1);
      await checkout.choosePickupDay(customer);
      const res = await checkout
        .place(
          customer,
          randomUUID(),
          walletHalalas === 'all'
            ? { paymentMethod: 'wallet' }
            : { paymentMethod: 'card', walletAmountHalalas: walletHalalas },
        )
        .expect(201);
      const { order, payment } = res.body as PaidOrderBody;
      if (payment !== null) {
        const captured = fake.resolve(payment.id, 'captured');
        if (captured === null) throw new Error('Missing fake session');
        await catalog.http
          .post('/v1/webhooks/payments/fake')
          .set('Content-Type', 'application/json')
          .set(
            'x-fake-payment-signature',
            captured.headers['x-fake-payment-signature'],
          )
          .send(captured.rawBody.toString('utf8'))
          .expect(200);
      }
      return { customer, order };
    }
    const partialCancel = (orderId: string, body: object) =>
      catalog.http
        .post(`/v1/admin/orders/${orderId}/cancel`)
        .set('Authorization', bearer(admin))
        .send({ reason: 'نفد جزء من الطلب', ...body })
        .expect(200);
    const refund = (orderId: string, body: object = {}) =>
      catalog.http
        .post(`/v1/admin/orders/${orderId}/refund`)
        .set('Authorization', bearer(admin))
        .set('Idempotency-Key', randomUUID())
        .send({ reason: 'نرجع الباقي', refundTo: 'card', ...body });
    const detailOf = async (orderId: string) =>
      (
        await catalog.http
          .get(`/v1/admin/orders/${orderId}`)
          .set('Authorization', bearer(admin))
          .expect(200)
      ).body as {
        status: string;
        refundableHalalas: number;
        refunds: { amountHalalas: number; destination: string }[];
      };
    /** The order's CSV row (lang=en): its paid parts and what was refunded, in SAR. */
    async function csvOf(orderId: string, number: string) {
      const row = await prisma.order.findUniqueOrThrow({
        where: { id: orderId },
        select: { createdAt: true },
      });
      const day = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Riyadh',
      }).format(row.createdAt);
      const res = await catalog.http
        .get('/v1/admin/orders/export')
        .query({ from: day, to: day, vendorId, lang: 'en' })
        .set('Authorization', bearer(admin))
        .expect(200);
      const line = (res.body as { content: string }).content
        .split('\r\n')
        .find((cells) => cells.startsWith(`${number},`));
      if (line === undefined) throw new Error(`No CSV row for ${number}`);
      const [walletPaid, cardOrCashPaid, refunded] = line.split(',').slice(-3);
      return { walletPaid, cardOrCashPaid, refunded };
    }
    const sar = (halalas: number) => Money.of(halalas).toSignedSarText();

    it('refunds the rest of a wallet order after a partial cancel, and the CSV reconciles', async () => {
      const { customer, order } = await placed('g2-wallet', 'all');
      const kept = order.totalHalalas - 3_000;
      await partialCancel(order.id, {
        refundTo: 'wallet',
        refundHalalas: 3_000,
      });
      expect(await detailOf(order.id)).toMatchObject({
        status: 'cancelled',
        refundableHalalas: kept,
      });

      const res = await refund(order.id, { refundTo: 'wallet' }).expect(200);
      expect(res.body).toMatchObject({ status: 'cancelled' });

      const detail = await detailOf(order.id);
      // The refund answers the full admin detail, as GET does (QA J-1).
      expect(res.body).toEqual(detail);
      expect(detail.refundableHalalas).toBe(0);
      expect(
        detail.refunds.map((r) => [r.destination, r.amountHalalas]),
      ).toEqual([
        ['wallet', 3_000],
        ['wallet', kept],
      ]);
      expect(await balanceOf(customer)).toBe(10_000_000);
      expect(await csvOf(order.id, order.number)).toEqual({
        walletPaid: sar(order.totalHalalas),
        cardOrCashPaid: sar(0),
        refunded: sar(order.totalHalalas),
      });
      // Nothing left: refused, and nothing refunded again.
      const none = await refund(order.id).expect(409);
      expect(none.body).toMatchObject({
        code: 'ORDER_NOT_RETURNED',
        details: { status: 'cancelled' },
      });
      expect(
        await prisma.orderRefund.count({ where: { orderId: order.id } }),
      ).toBe(2);
    });

    it('refunds the rest of a card + wallet order to the card, its wallet part to the wallet (QA H-7)', async () => {
      const WALLET = 1_000;
      const { order } = await placed('g2-card-wallet', WALLET);
      const card = order.totalHalalas - WALLET;
      await partialCancel(order.id, { refundTo: 'card', refundHalalas: 2_000 });

      await refund(order.id).expect(200);

      const detail = await detailOf(order.id);
      expect(detail.refundableHalalas).toBe(0);
      expect(
        detail.refunds.map((r) => [r.destination, r.amountHalalas]),
      ).toEqual([
        ['original', 2_000],
        // The card takes several partial refunds up to what it paid (QA H-7).
        ['original', card - 2_000],
        ['wallet', WALLET],
      ]);
      // The CSV counts refunds that succeeded: the card one once it is sent.
      await app.get(SendCardRefundsUseCase).execute(50);
      expect(await csvOf(order.id, order.number)).toEqual({
        walletPaid: sar(WALLET),
        cardOrCashPaid: sar(card),
        refunded: sar(order.totalHalalas),
      });
    });

    it('keeps refundPending equal to what is refundable live through every money move (QA H-8, H-7)', async () => {
      const WALLET = 1_000;
      const { order } = await placed('h8-invariant', WALLET);
      const card = order.totalHalalas - WALLET;
      expect(await expectRefundPendingInSync(order.id)).toBe(0);

      await partialCancel(order.id, { refundTo: 'card', refundHalalas: 2_000 });
      expect(await expectRefundPendingInSync(order.id)).toBe(
        order.totalHalalas - 2_000,
      );
      await app.get(SendCardRefundsUseCase).execute(50);
      await expectRefundPendingInSync(order.id);

      // A second partial card refund of the same payment (QA H-7).
      await refund(order.id, { refundHalalas: 1_000 }).expect(200);
      expect(await expectRefundPendingInSync(order.id)).toBe(
        order.totalHalalas - 3_000,
      );
      // The provider loses the payment: that card refund fails for good, refundable again.
      const paymentRow = await prisma.payment.findFirstOrThrow({
        where: { orderId: order.id },
      });
      await prisma.payment.update({
        where: { id: paymentRow.id },
        data: { providerRef: null },
      });
      await app.get(SendCardRefundsUseCase).execute(50);
      await prisma.payment.update({
        where: { id: paymentRow.id },
        data: { providerRef: paymentRow.providerRef },
      });
      const failed = await prisma.orderRefund.findFirstOrThrow({
        where: { orderId: order.id, status: 'failed' },
      });
      expect(Number(failed.amountHalalas)).toBe(1_000);
      expect(await expectRefundPendingInSync(order.id)).toBe(
        order.totalHalalas - 2_000,
      );
      // The failed one goes to the wallet instead.
      await catalog.http
        .post(`/v1/admin/refunds/${failed.id}/to-wallet`)
        .set('Authorization', bearer(admin))
        .expect(200);
      expect(await expectRefundPendingInSync(order.id)).toBe(
        order.totalHalalas - 3_000,
      );
      // The rest: the card up to what it paid less its card refunds, any more to the wallet.
      await refund(order.id).expect(200);
      expect(await expectRefundPendingInSync(order.id)).toBe(0);
      await app.get(SendCardRefundsUseCase).execute(50);
      const kept = await prisma.orderRefund.findMany({
        where: { orderId: order.id, status: { not: 'failed' } },
        orderBy: { createdAt: 'asc' },
      });
      expect(
        kept.map((row) => [
          row.destination,
          Number(row.amountHalalas),
          row.status,
        ]),
      ).toEqual([
        ['original', 2_000, 'succeeded'],
        ['wallet', 1_000, 'succeeded'],
        // The card takes all it has left; the 1,000 sent to the wallet covered the rest.
        ['original', card - 2_000, 'succeeded'],
      ]);
      // Never more than was paid, on the card or in all.
      expect(
        await fake.getStatus({ providerRef: paymentRow.id }),
      ).toMatchObject({ refunded: Money.of(card) });
      expect(
        kept.reduce((sum, row) => sum + Number(row.amountHalalas), 0),
      ).toBe(order.totalHalalas);
    });

    it('lets one of four refunds at once win', async () => {
      const { customer, order } = await placed('g2-race', 'all');
      await partialCancel(order.id, {
        refundTo: 'wallet',
        refundHalalas: 3_000,
      });

      const statuses = (
        await Promise.all(
          [1, 2, 3, 4].map(() => refund(order.id, { refundTo: 'wallet' })),
        )
      )
        .map((res) => res.status)
        .sort();

      expect(statuses).toEqual([200, 409, 409, 409]);
      expect(
        await prisma.orderRefund.count({ where: { orderId: order.id } }),
      ).toBe(2);
      expect(await balanceOf(customer)).toBe(10_000_000);
      expect((await detailOf(order.id)).refundableHalalas).toBe(0);
    });

    it('refuses a cancelled order with nothing left to refund', async () => {
      const { order } = await placed('g2-nothing-left', 'all');
      await partialCancel(order.id, { refundTo: 'wallet' });

      const res = await refund(order.id, { refundTo: 'wallet' }).expect(409);

      expect(res.body).toMatchObject({
        code: 'ORDER_NOT_RETURNED',
        details: { status: 'cancelled' },
      });
      expect(
        await prisma.orderRefund.count({ where: { orderId: order.id } }),
      ).toBe(1);
    });
  });

  it('answers FEATURE_DISABLED while the flag is off', async () => {
    const { customer, orderId } = await paidOrder('cancel-flag-off');
    await setFlag('cancellation', false);
    try {
      const res = await cancel(customer, orderId, randomUUID()).expect(404);
      expect(res.body).toMatchObject({ code: 'FEATURE_DISABLED' });
      const detail = await catalog.http
        .get(`/v1/customer/orders/${orderId}`)
        .set('Authorization', bearer(customer))
        .expect(200);
      expect(detail.body).toMatchObject({ canCancel: false });
    } finally {
      await setFlag('cancellation', true);
    }
  });
});
