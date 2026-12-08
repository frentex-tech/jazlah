import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import type { GeideaConfig } from '@config/geidea-config.type';
import { geideaConfig } from '@config/geidea.config';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { GEIDEA_STUB_CREDENTIALS, GeideaStub } from './support/geidea-stub';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type PaymentBody = PlacedOrderBody & {
  payment: {
    id: string;
    amountHalalas: number;
    nextAction: { redirectUrl: string; returnUrl: string } | null;
  };
};

/** The card flow with PAYMENT_PROVIDER=geidea against a local Geidea stub (CI has no Geidea). */
describe('Geidea payments (e2e)', () => {
  const clock = new TestClock();
  const stub = new GeideaStub();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendors: VendorJourney;
  let catalog: CatalogJourney;
  let checkout: CheckoutSteps;
  let options: CatalogOptions;
  let productId: string;
  let vendorId: string;
  let hppBaseUrl: string;
  const bearer = (user: TestUser) => `Bearer ${user.accessToken}`;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    const baseUrl = await stub.start();
    hppBaseUrl = 'https://hpp.geidea.test';
    const geidea: GeideaConfig = {
      ...GEIDEA_STUB_CREDENTIALS,
      baseUrl,
      hppBaseUrl,
      sessionDiagnostics: false,
    };
    const payments: PaymentsConfig = {
      activeProvider: 'geidea',
      deploymentEnv: 'development',
      publicBaseUrl: 'https://api.jazla.test',
    };
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
        { provide: paymentsConfig.KEY, useValue: payments },
        { provide: geideaConfig.KEY, useValue: geidea },
      ],
    });
    prisma = app.get(PrismaService);
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    checkout = new CheckoutSteps(vendors, catalog);
    const vendor = await vendors.approvedVendor('geidea-payments-vendor');
    vendorId = vendor.vendorId;
    options = await catalog.options(vendor.admin);
    productId = await catalog.published(vendor.owner, vendor.admin, options);
  });

  afterEach(async () => {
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
    if (app) {
      await catalog.cleanUp();
      await vendors.cleanUp();
      await app.close();
    }
    await stub.stop();
  });

  async function cardOrder(
    label: string,
  ): Promise<{ customer: TestUser; body: PaymentBody }> {
    const customer = await checkout.namedCustomer(label);
    await checkout.addToCart(customer, productId, options, 1);
    await checkout.choosePickupDay(customer);
    const res = await checkout
      .place(customer, randomUUID(), { paymentMethod: 'card' })
      .expect(201);
    return { customer, body: res.body as PaymentBody };
  }

  function postCallback(body: string) {
    return catalog.http
      .post('/v1/webhooks/payments/geidea')
      .set('Content-Type', 'application/json')
      .send(body);
  }

  function detail(customer: TestUser, id: string) {
    return catalog.http
      .get(`/v1/customer/orders/${id}`)
      .set('Authorization', bearer(customer));
  }

  it('opens a hosted session, verifies the signed callback with getStatus and confirms', async () => {
    const { customer, body } = await cardOrder('geidea-capture');
    expect(body.order.status).toBe('pending_payment');
    const session = stub.sessions.find(
      (candidate) => candidate.merchantReferenceId === body.payment.id,
    );
    expect(session).toMatchObject({
      amount: body.payment.amountHalalas / 100,
      callbackUrl: 'https://api.jazla.test/v1/webhooks/payments/geidea',
    });
    expect(body.payment.nextAction).toMatchObject({
      redirectUrl: `${hppBaseUrl}/hpp/checkout/?${session?.id}`,
    });
    const paid = stub.pay(body.payment.id);
    const signed = stub.callback(paid);
    await postCallback(stub.callback(paid, 'wrong-api-password')).expect(401);
    const lookups = stub.requests.filter(
      ({ method }) => method === 'GET',
    ).length;
    await postCallback(signed).expect(200);
    expect(stub.requests.filter(({ method }) => method === 'GET').length).toBe(
      lookups + 1,
    );
    expect(
      (await detail(customer, body.order.id).expect(200)).body,
    ).toMatchObject({
      status: 'confirmed',
    });
    await postCallback(signed).expect(200);
    expect(
      await prisma.orderStatusHistory.count({
        where: { orderId: body.order.id, toStatus: 'confirmed' },
      }),
    ).toBe(1);
  });

  it('refunds a late capture once and takes the refund callback without changing the order', async () => {
    const { body } = await cardOrder('geidea-late');
    clock.advanceSeconds(901);
    const paid = stub.pay(body.payment.id);
    await postCallback(stub.callback(paid)).expect(200);
    expect(
      (await prisma.order.findUnique({ where: { id: body.order.id } }))?.status,
    ).toBe('cancelled');
    expect(stub.refunds()).toBe(1);
    expect(
      await prisma.refund.findUnique({ where: { paymentId: body.payment.id } }),
    ).toMatchObject({ status: 'refunded' });
    // Geidea reports the refund on the same webhook; twice, as it retries.
    const refundCallback = stub.callback(paid);
    await postCallback(refundCallback).expect(200);
    await postCallback(refundCallback).expect(200);
    expect(
      (await prisma.order.findUnique({ where: { id: body.order.id } }))?.status,
    ).toBe('cancelled');
    expect(stub.refunds()).toBe(1);
    expect(
      await prisma.refund.count({ where: { paymentId: body.payment.id } }),
    ).toBe(1);
    expect(
      (await prisma.payment.findUnique({ where: { id: body.payment.id } }))
        ?.status,
    ).toBe('refunded');
  });

  it('reads a declined hosted page attempt as failed and opens a fresh session on pay-again', async () => {
    const { customer, body } = await cardOrder('geidea-declined');
    const declined = stub.fail(body.payment.id, 'PayFailed');
    await postCallback(stub.callback(declined)).expect(200);
    expect(
      (await prisma.payment.findUnique({ where: { id: body.payment.id } }))
        ?.status,
    ).toBe('failed');
    expect(
      (await detail(customer, body.order.id).expect(200)).body,
    ).toMatchObject({
      status: 'pending_payment',
    });
    const retry = await catalog.http
      .post(`/v1/customer/orders/${body.order.id}/payments`)
      .set('Authorization', bearer(customer))
      .set('Idempotency-Key', randomUUID())
      .send({ paymentMethod: 'card' })
      .expect(201);
    const next = retry.body as PaymentBody;
    expect(next.payment.id).not.toBe(body.payment.id);
    const session = stub.sessions.find(
      (candidate) => candidate.merchantReferenceId === next.payment.id,
    );
    expect(next.payment.nextAction).toMatchObject({
      redirectUrl: `${hppBaseUrl}/hpp/checkout/?${session?.id}`,
    });
  });

  it('accepts a superseded failure callback for a captured attempt once, changing nothing', async () => {
    const { customer, body } = await cardOrder('geidea-stale-failure');
    const paid = stub.pay(body.payment.id);
    await postCallback(stub.callback(paid)).expect(200);
    expect(
      (await detail(customer, body.order.id).expect(200)).body,
    ).toMatchObject({
      status: 'confirmed',
    });
    const stale = stub.fail(body.payment.id);
    const failureCallback = stub.callback(stale);
    const requestCount = stub.requests.length;
    await postCallback(failureCallback).expect(200);
    await postCallback(failureCallback).expect(200);
    expect(stub.requests).toHaveLength(requestCount);
    expect(
      (await prisma.payment.findUnique({ where: { id: body.payment.id } }))
        ?.status,
    ).toBe('captured');
    expect(
      (await prisma.order.findUnique({ where: { id: body.order.id } }))?.status,
    ).toBe('confirmed');
    expect(
      await prisma.paymentEvent.count({
        where: {
          paymentId: body.payment.id,
          eventId: `${stale.orderId}:Failed:OrderFailed`,
        },
      }),
    ).toBe(1);
  });
});
