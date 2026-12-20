import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PrismaService } from '@infra/database/prisma.service';
import { SendCardRefundsUseCase } from '@modules/refunds/application/send-card-refunds.use-case';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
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
    options = await catalog.options(admin);
    productId = await catalog.published(vendor.owner, admin, options);
    const settings = await prisma.operationsSettings.findUnique({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = JSON.stringify(settings?.features ?? {});
    await setFlag('wallet', true);
    await setFlag('cancellation', true);
  });

  afterAll(async () => {
    if (!app) return;
    await prisma.$executeRaw`
      UPDATE "operations_settings" SET "features" = ${savedFeatures}::jsonb
      WHERE "singleton"`;
    await prisma.orderRefund.deleteMany({ where: { order: { vendorId } } });
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: { in: customerIds } } },
    });
    await prisma.wallet.deleteMany({ where: { userId: { in: customerIds } } });
    await prisma.auditLog.deleteMany({
      where: { entity: 'order', actorId: admin.userId },
    });
    const payment = { order: { vendorId } };
    await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
    await prisma.paymentEvent.deleteMany({ where: { payment } });
    await prisma.payment.deleteMany({ where: payment });
    await prisma.order.deleteMany({ where: { vendorId } });
    await prisma.dayCapacity.deleteMany({ where: { vendorId } });
    await catalog.cleanUp();
    await vendors.cleanUp();
    await app.close();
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
    expect(await balanceOf(customer)).toBe(5_000);
    await adminCancel({}).expect(409);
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
