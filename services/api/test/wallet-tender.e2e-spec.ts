import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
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
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type PaidOrderBody = PlacedOrderBody & {
  order: PlacedOrderBody['order'] & {
    payment: { walletHalalas: number; walletRestoredHalalas: number };
  };
  payment: { id: string; amountHalalas: number } | null;
};

/**
 * Paying an order from the wallet (PAY-API-1, wallet tender): the whole total without
 * the gateway, a part beside a card given back when the card fails. Writes
 * `operations_settings.features`, so it runs in the serial settings phase.
 */
describe('Wallet tender (e2e)', () => {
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
  let savedCod:
    | {
        codEnabled: boolean;
        codMaxOrderHalalas: number | null;
        codAllowedOrderTypes: string[];
      }
    | undefined;
  const customerIds: string[] = [];

  const setWallet = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object('wallet', ${on}::boolean)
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
    const vendor = await vendors.approvedVendor('wallet-tender-vendor');
    vendorId = vendor.vendorId;
    admin = vendor.admin;
    options = await catalog.options(admin);
    productId = await catalog.published(vendor.owner, admin, options);
    const settings = await prisma.operationsSettings.findUnique({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = JSON.stringify(settings?.features ?? {});
    const cod = await prisma.operationsSettings.findUnique({
      where: { singleton: true },
      select: {
        codEnabled: true,
        codMaxOrderHalalas: true,
        codAllowedOrderTypes: true,
      },
    });
    if (cod === null) throw new Error('Missing operations settings');
    savedCod = cod;
    await setWallet(true);
  });

  afterAll(async () => {
    if (!app) return;
    await prisma.$executeRaw`
      UPDATE "operations_settings" SET "features" = ${savedFeatures}::jsonb
      WHERE "singleton"`;
    if (savedCod) {
      await prisma.operationsSettings.update({
        where: { singleton: true },
        data: savedCod,
      });
    }
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: { in: customerIds } } },
    });
    await prisma.wallet.deleteMany({ where: { userId: { in: customerIds } } });
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: customerIds } },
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

  /** A customer with a cart ready to place and `halalas` in the wallet. */
  async function ready(label: string, halalas: number) {
    const customer = await checkout.namedCustomer(label);
    customerIds.push(customer.userId);
    await checkout.addToCart(customer, productId, options, 1);
    await checkout.choosePickupDay(customer);
    await catalog.http
      .post(`/v1/admin/customers/${customer.userId}/wallet/adjustments`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .set('Idempotency-Key', randomUUID())
      .send({ type: 'credit', amountHalalas: halalas, reason: 'رصيد تجربة' })
      .expect(201);
    return customer;
  }

  async function balanceOf(customer: TestUser): Promise<number> {
    const res = await catalog.http
      .get('/v1/customer/wallet')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(200);
    return (res.body as { balanceHalalas: number }).balanceHalalas;
  }

  it('confirms an order the wallet covers in full, without the gateway', async () => {
    const customer = await ready('wallet-full', 10_000_000);

    const res = await checkout
      .place(customer, randomUUID(), { paymentMethod: 'wallet' })
      .expect(201);
    const { order, payment } = res.body as PaidOrderBody;

    expect(order.status).toBe('confirmed');
    expect(payment).toBeNull();
    expect(order.payment.walletHalalas).toBe(order.totalHalalas);
    expect(await balanceOf(customer)).toBe(10_000_000 - order.totalHalalas);
    expect(await prisma.payment.count({ where: { orderId: order.id } })).toBe(
      0,
    );
  });

  it('refuses the wallet method beyond the balance, keeping nothing', async () => {
    const customer = await ready('wallet-short', 1);

    const res = await checkout
      .place(customer, randomUUID(), { paymentMethod: 'wallet' })
      .expect(409);

    expect(res.body).toMatchObject({
      code: 'WALLET_INSUFFICIENT',
      details: { balanceHalalas: 1 },
    });
    expect(await balanceOf(customer)).toBe(1);
  });

  it('charges the card the rest of a wallet part, and gives the part back when the card fails', async () => {
    const customer = await ready('wallet-part-failed', 1_000);

    const res = await checkout
      .place(customer, randomUUID(), {
        paymentMethod: 'card',
        walletAmountHalalas: 1_000,
      })
      .expect(201);
    const { order, payment } = res.body as PaidOrderBody;
    if (payment === null) throw new Error('Missing card payment');

    expect(order.status).toBe('pending_payment');
    expect(payment.amountHalalas).toBe(order.totalHalalas - 1_000);
    expect(await balanceOf(customer)).toBe(0);

    const failed = fake.resolve(payment.id, 'failed');
    if (failed === null) throw new Error('Missing fake session');
    await catalog.http
      .post('/v1/webhooks/payments/fake')
      .set('Content-Type', 'application/json')
      .set(
        'x-fake-payment-signature',
        failed.headers['x-fake-payment-signature'],
      )
      .send(failed.rawBody.toString('utf8'))
      .expect(200);

    expect(await balanceOf(customer)).toBe(1_000);
    const detail = await catalog.http
      .get(`/v1/customer/orders/${order.id}`)
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(200);
    expect(detail.body).toMatchObject({
      status: 'pending_payment',
      payment: { walletHalalas: 1_000, walletRestoredHalalas: 1_000 },
    });
  });

  it('lists the wallet with the real balance on the payment step', async () => {
    const customer = await ready('wallet-methods', 500);

    const res = await catalog.http
      .get('/v1/customer/checkout/payment-methods')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(200);

    expect(res.body).toMatchObject({ walletBalanceHalalas: 500 });
    expect(
      (res.body as { items: { method: string; isAvailable: boolean }[] }).items,
    ).toContainEqual({
      method: 'wallet',
      isAvailable: false,
      reason: 'INSUFFICIENT_BALANCE',
    });
  });

  it('applies the COD cap to the cash left after a wallet part', async () => {
    const customer = await ready('wallet-cod-cap', 1_000);
    const methods = await catalog.http
      .get('/v1/customer/checkout/payment-methods')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(200);
    const total = (methods.body as { totalHalalas: number }).totalHalalas;
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        codEnabled: true,
        codMaxOrderHalalas: total - 500,
        codAllowedOrderTypes: ['ready_meat'],
      },
    });

    const refused = await checkout
      .place(customer, randomUUID(), {
        paymentMethod: 'cod',
        walletAmountHalalas: 499,
      })
      .expect(422);
    expect(refused.body).toMatchObject({
      code: 'PAYMENT_METHOD_NOT_AVAILABLE',
    });
    expect(await balanceOf(customer)).toBe(1_000);

    const res = await checkout
      .place(customer, randomUUID(), {
        paymentMethod: 'cod',
        walletAmountHalalas: 500,
      })
      .expect(201);
    const { order, payment } = res.body as PaidOrderBody;
    expect(payment).toBeNull();
    expect(order.payment.walletHalalas).toBe(500);
    expect(await balanceOf(customer)).toBe(500);
  });
});
