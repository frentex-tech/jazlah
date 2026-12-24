import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import { CLOCK } from '@common/time/clock.port';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PrismaService } from '@infra/database/prisma.service';
import {
  FAKE_PAYMENT_SESSIONS,
  FakePaymentProvider,
} from '@integrations/payments/testing';
import { ExpireOrderUseCase } from '@modules/orders';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { CatalogJourney, type CatalogOptions } from './support/catalog-journey';
import { CheckoutSteps, type PlacedOrderBody } from './support/checkout-steps';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Placed = PlacedOrderBody & { payment: { id: string } | null };
type Money = {
  status: string;
  totalHalalas: number;
  paidHalalas: number;
  cashToCollectHalalas: number;
  serviceFeeHalalas: number;
  occasionRequestId: string | null;
  refundableHalalas: number;
  refundableCardHalalas: number;
  payment: { walletPaidHalalas: number; cardOrCashPaidHalalas: number };
  refunds: {
    id: string;
    amountHalalas: number;
    destination: string;
    status: string;
  }[];
};

// One unit of the journey's product: 95000 size + 1500 cutting + 300 trays = 96800.
const UNIT = 96_800;
const DELIVERY_FEE = 2_500;
const ZONE = {
  type: 'Polygon',
  coordinates: [
    [
      [56, 20],
      [56.2, 20],
      [56.2, 20.2],
      [56, 20.2],
      [56, 20],
    ],
  ],
};
const INSIDE = { latitude: 20.1, longitude: 56.1 };

/**
 * Ordinary orders keep today's money numbers to the halala (the occasion-payments
 * change): card + admin cancel, COD delivery, wallet + card + cancel, late capture.
 * Writes `operations_settings` (the `wallet` and `cancellation` flags, COD and the
 * delivery fee), so it runs in the serial settings phase.
 */
describe('Order money regression (e2e)', () => {
  const fake = new FakePaymentProvider();
  const clock = new TestClock();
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
  let zoneId: string | undefined;
  let saved:
    | {
        features: string;
        codEnabled: boolean;
        codMaxOrderHalalas: number | null;
        codAllowedOrderTypes: string[];
        deliveryFeeHalalas: number;
        minOrderHalalas: number;
      }
    | undefined;
  const customerIds: string[] = [];

  beforeAll(async () => {
    // The late capture moves time on by 15 minutes.
    clock.keepClearOfDayChanges(1);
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
        { provide: paymentsConfig.KEY, useValue: config },
      ],
    });
    prisma = app.get(PrismaService);
    await app.listen(0, '127.0.0.1');
    config.publicBaseUrl = await app.getUrl();
    vendors = new VendorJourney(app, sms, storage);
    catalog = new CatalogJourney(app, vendors);
    checkout = new CheckoutSteps(vendors, catalog);
    const vendor = await vendors.approvedVendor('money-regression-vendor');
    vendorId = vendor.vendorId;
    admin = vendor.admin;
    owner = vendor.owner;
    options = await catalog.options(admin);
    productId = await catalog.published(owner, admin, options);
    const zone = await catalog.http
      .post('/v1/admin/coverage-zones')
      .set('Authorization', bearer(admin))
      .send({
        name: { ar: 'منطقة اختبار المبالغ', en: 'Money regression zone' },
        city: 'الرياض',
        polygon: ZONE,
      })
      .expect(201);
    zoneId = (zone.body as { id: string }).id;

    const row = await prisma.operationsSettings.findUnique({
      where: { singleton: true },
    });
    if (row === null) throw new Error('Missing operations settings');
    saved = {
      features: JSON.stringify(row.features ?? {}),
      codEnabled: row.codEnabled,
      codMaxOrderHalalas: row.codMaxOrderHalalas,
      codAllowedOrderTypes: row.codAllowedOrderTypes,
      deliveryFeeHalalas: row.deliveryFeeHalalas,
      minOrderHalalas: row.minOrderHalalas,
    };
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = "features" || '{"wallet": true, "cancellation": true, "loyalty": false}'::jsonb
      WHERE "singleton"`;
    await prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        codEnabled: true,
        codMaxOrderHalalas: null,
        codAllowedOrderTypes: ['ready_meat'],
        deliveryFeeHalalas: DELIVERY_FEE,
        minOrderHalalas: 0,
      },
    });
  });

  afterAll(async () => {
    if (!app) return;
    try {
      if (saved) {
        const { features, ...rest } = saved;
        await prisma.$executeRaw`
          UPDATE "operations_settings" SET "features" = ${features}::jsonb
          WHERE "singleton"`;
        await prisma.operationsSettings.update({
          where: { singleton: true },
          data: rest,
        });
      }
      const orders = await prisma.order.findMany({
        where: { vendorId },
        select: { id: true },
      });
      const shipments = await prisma.shipment.findMany({
        where: { vendorId },
        select: { id: true },
      });
      const payment = { order: { vendorId } };
      const payments = await prisma.payment.findMany({
        where: payment,
        select: { id: true },
      });
      await prisma.auditLog.deleteMany({
        where: {
          entityId: {
            in: [
              ...orders.map(({ id }) => id),
              ...shipments.map(({ id }) => id),
              ...payments.map(({ id }) => id),
              ...customerIds,
              ...(zoneId ? [zoneId] : []),
            ],
          },
        },
      });
      await prisma.auditLog.deleteMany({ where: { actorId: admin.userId } });
      await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
      await prisma.orderRefund.deleteMany({ where: { order: { vendorId } } });
      await prisma.refund.deleteMany({ where: { payment } });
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
      await prisma.paymentEvent.deleteMany({ where: { payment } });
      await prisma.payment.deleteMany({ where: payment });
      await prisma.order.deleteMany({ where: { vendorId } });
      await prisma.dayCapacity.deleteMany({ where: { vendorId } });
      if (zoneId) {
        await prisma.coverageZone.deleteMany({ where: { id: zoneId } });
      }
      await catalog.cleanUp();
      await vendors.cleanUp();
    } finally {
      await app.close();
    }
  });

  function bearer(user: TestUser): string {
    return `Bearer ${user.accessToken}`;
  }

  /** A customer with one unit in the cart, `walletHalalas` in the wallet, pickup or delivery chosen. */
  async function ready(
    label: string,
    walletHalalas: number,
    method: 'pickup' | 'delivery' = 'pickup',
  ): Promise<TestUser> {
    const customer = await checkout.namedCustomer(`money-${label}`);
    customerIds.push(customer.userId);
    if (walletHalalas > 0) {
      await catalog.http
        .post(`/v1/admin/customers/${customer.userId}/wallet/adjustments`)
        .set('Authorization', bearer(admin))
        .set('Idempotency-Key', randomUUID())
        .send({
          type: 'credit',
          amountHalalas: walletHalalas,
          reason: 'رصيد تجربة',
        })
        .expect(201);
    }
    await checkout.addToCart(customer, productId, options, 1);
    await checkout.chooseFulfilment(
      customer,
      method,
      'first',
      undefined,
      method === 'delivery' ? INSIDE : undefined,
    );
    return customer;
  }

  async function place(customer: TestUser, body: object): Promise<Placed> {
    const res = await checkout.place(customer, randomUUID(), body).expect(201);
    return res.body as Placed;
  }

  async function capture(paymentId: string): Promise<void> {
    const captured = fake.resolve(paymentId, 'captured');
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

  async function adminDetail(orderId: string): Promise<Money> {
    const res = await catalog.http
      .get(`/v1/admin/orders/${orderId}`)
      .set('Authorization', bearer(admin))
      .expect(200);
    return res.body as Money;
  }

  async function customerDetail(
    customer: TestUser,
    orderId: string,
  ): Promise<Money> {
    const res = await catalog.http
      .get(`/v1/customer/orders/${orderId}`)
      .set('Authorization', bearer(customer))
      .expect(200);
    return res.body as Money;
  }

  /** The money fields every order answers, customer and admin alike. */
  function money(parts: {
    total: number;
    wallet: number;
    cardOrCash: number;
    cashToCollect: number;
  }) {
    return {
      totalHalalas: parts.total,
      paidHalalas: parts.wallet + parts.cardOrCash,
      cashToCollectHalalas: parts.cashToCollect,
      serviceFeeHalalas: 0,
      occasionRequestId: null,
      payment: expect.objectContaining({
        walletPaidHalalas: parts.wallet,
        cardOrCashPaidHalalas: parts.cardOrCash,
      }) as unknown,
    };
  }

  async function balanceOf(customer: TestUser): Promise<number> {
    const res = await catalog.http
      .get('/v1/customer/wallet')
      .set('Authorization', bearer(customer))
      .expect(200);
    return (res.body as { balanceHalalas: number }).balanceHalalas;
  }

  async function cancelByAdmin(orderId: string): Promise<void> {
    await catalog.http
      .post(`/v1/admin/orders/${orderId}/cancel`)
      .set('Authorization', bearer(admin))
      .send({ reason: 'نفد المنتج عند المتجر', refundTo: 'card' })
      .expect(200);
  }

  const paymentIdOf = async (refundId: string) =>
    (
      await prisma.orderRefund.findUnique({
        where: { id: refundId },
        select: { paymentId: true },
      })
    )?.paymentId;

  it('card order captured, then cancelled by an admin to the card', async () => {
    // Pickup, no fee: total 96800, all on the card; nothing in cash, nothing from the wallet.
    const customer = await ready('card-cancel', 0);
    const { order, payment } = await place(customer, {
      paymentMethod: 'card',
    });
    if (payment === null) throw new Error('Missing card payment');
    await capture(payment.id);

    const parts = { total: UNIT, wallet: 0, cardOrCash: 96_800 };
    const paid = money({ ...parts, cashToCollect: 0 });
    expect(await customerDetail(customer, order.id)).toMatchObject(paid);
    expect(await adminDetail(order.id)).toMatchObject({
      ...paid,
      status: 'confirmed',
      refundableHalalas: 96_800,
      refundableCardHalalas: 96_800,
      refunds: [],
    });

    await cancelByAdmin(order.id);

    // What was paid stays paid; the whole 96800 goes back to the card, once.
    const after = await adminDetail(order.id);
    expect(after).toMatchObject({
      ...paid,
      status: 'cancelled',
      refundableHalalas: 0,
      refundableCardHalalas: 0,
    });
    expect(after.refunds).toEqual([
      expect.objectContaining({
        amountHalalas: 96_800,
        destination: 'original',
        status: 'pending',
      }),
    ]);
    expect(await paymentIdOf(after.refunds[0].id)).toBe(payment.id);
  });

  it('COD delivery order with a wallet part, taken to delivered', async () => {
    // 96800 + 2500 delivery = 99300; 1500 from the wallet, so 99300 − 1500 = 97800 in cash.
    const customer = await ready('cod-delivery', 1_500, 'delivery');
    const { order } = await place(customer, {
      paymentMethod: 'cod',
      walletAmountHalalas: 1_500,
    });
    const total = UNIT + DELIVERY_FEE;
    expect(total).toBe(99_300);

    for (const to of ['confirmed', 'preparing', 'ready']) {
      await catalog.http
        .post(`/v1/vendor/orders/${order.id}/transition`)
        .set('Authorization', bearer(owner))
        .send({ to })
        .expect(200);
    }
    const shipment = await prisma.shipment.findFirst({
      where: { orderId: order.id },
      select: { id: true, codAmountHalalas: true },
    });
    if (shipment === null) throw new Error('Missing shipment');
    expect(shipment.codAmountHalalas).toBe(97_800n);
    // Before delivery: only the wallet part is paid, and only it is refundable.
    expect(await adminDetail(order.id)).toMatchObject({
      ...money({ total, wallet: 1_500, cardOrCash: 0, cashToCollect: 97_800 }),
      status: 'ready',
      refundableHalalas: 1_500,
      refundableCardHalalas: 0,
    });

    await catalog.http
      .post(`/v1/admin/shipments/${shipment.id}/assign`)
      .set('Authorization', bearer(admin))
      .send({ courierName: 'مندوب التوصيل', courierPhone: '+966500000123' })
      .expect(200);
    for (const status of ['picked_up', 'in_transit', 'delivered']) {
      await catalog.http
        .post(`/v1/admin/shipments/${shipment.id}/status`)
        .set('Authorization', bearer(admin))
        .send({ status })
        .expect(200);
    }

    // Delivered: 1500 wallet + 97800 cash = 99300 paid, all refundable (to the wallet only).
    const paid = money({
      total,
      wallet: 1_500,
      cardOrCash: 97_800,
      cashToCollect: 97_800,
    });
    expect(await customerDetail(customer, order.id)).toMatchObject(paid);
    expect(await adminDetail(order.id)).toMatchObject({
      ...paid,
      status: 'delivered',
      refundableHalalas: 99_300,
      refundableCardHalalas: 0,
      refunds: [],
    });
  });

  it('wallet + card order captured, then cancelled by an admin to the card', async () => {
    // 96800 total: 30000 from the wallet, 96800 − 30000 = 66800 captured on the card.
    const customer = await ready('wallet-card-cancel', 30_000);
    const { order, payment } = await place(customer, {
      paymentMethod: 'card',
      walletAmountHalalas: 30_000,
    });
    if (payment === null) throw new Error('Missing card payment');
    await capture(payment.id);

    const paid = money({
      total: UNIT,
      wallet: 30_000,
      cardOrCash: 66_800,
      cashToCollect: 0,
    });
    expect(await customerDetail(customer, order.id)).toMatchObject(paid);
    expect(await adminDetail(order.id)).toMatchObject({
      ...paid,
      status: 'confirmed',
      refundableHalalas: 96_800,
      refundableCardHalalas: 66_800,
      refunds: [],
    });

    await cancelByAdmin(order.id);

    // The card takes back its 66800, the wallet its 30000: 96800, nothing left.
    const after = await adminDetail(order.id);
    expect(after).toMatchObject({
      ...paid,
      status: 'cancelled',
      refundableHalalas: 0,
      refundableCardHalalas: 0,
    });
    expect(after.refunds).toHaveLength(2);
    const card = after.refunds.find((one) => one.destination === 'original');
    expect(card).toMatchObject({ amountHalalas: 66_800, status: 'pending' });
    expect(await paymentIdOf(card?.id ?? '')).toBe(payment.id);
    expect(
      after.refunds.find((one) => one.destination === 'wallet'),
    ).toMatchObject({ amountHalalas: 30_000, status: 'succeeded' });
  });

  describe('an attempt a retry cancelled, captured after all', () => {
    /** What the customer paid on the order: card captures less card refunds, plus the wallet taken. */
    const charged = async (
      customer: TestUser,
      orderId: string,
      wallet: number,
    ) => {
      const ledger = await prisma.paymentLedgerEntry.findMany({
        where: { payment: { orderId } },
        select: { kind: true, amountHalalas: true },
      });
      const card = ledger.reduce(
        (sum, e) =>
          e.kind === 'capture'
            ? sum + Number(e.amountHalalas)
            : e.kind === 'refund'
              ? sum - Number(e.amountHalalas)
              : sum,
        0,
      );
      return { card, wallet: wallet - (await balanceOf(customer)) };
    };
    /** A card order 10 minutes old, retried with `walletAmountHalalas`: its two attempts. */
    const retried = async (label: string, wallet: number) => {
      const customer = await ready(label, wallet);
      const { order, payment: first } = await place(customer, {
        paymentMethod: 'card',
      });
      if (first === null) throw new Error('Missing card payment');
      clock.advanceSeconds(601);
      const res = await catalog.http
        .post(`/v1/customer/orders/${order.id}/payments`)
        .set('Authorization', bearer(customer))
        .set('Idempotency-Key', randomUUID())
        .send({
          paymentMethod: 'card',
          ...(wallet > 0 ? { walletAmountHalalas: wallet } : {}),
        })
        .expect(201);
      const second = (
        res.body as { payment: { id: string; amountHalalas: number } }
      ).payment;
      expect(
        (await prisma.payment.findUnique({ where: { id: first.id } }))?.status,
      ).toBe('cancelled');
      return { customer, order, first, second };
    };

    it('pays the order on the old attempt when it charges what the card owes, and refunds the new one whole', async () => {
      // 96800 on both attempts: the old one, captured first, pays; the new one is late.
      const { customer, order, first, second } = await retried('stale-same', 0);
      expect(second.amountHalalas).toBe(UNIT);

      await capture(first.id);
      const paid = money({
        total: UNIT,
        wallet: 0,
        cardOrCash: UNIT,
        cashToCollect: 0,
      });
      expect(await adminDetail(order.id)).toMatchObject({
        ...paid,
        status: 'confirmed',
      });
      await capture(second.id);

      expect(
        await prisma.refund.findMany({
          where: { payment: { orderId: order.id } },
          select: { paymentId: true, amountHalalas: true, reason: true },
        }),
      ).toEqual([
        {
          paymentId: second.id,
          amountHalalas: 96_800n,
          reason: 'late_capture',
        },
      ]);
      expect(await charged(customer, order.id, 0)).toEqual({
        card: UNIT,
        wallet: 0,
      });
      expect(await customerDetail(customer, order.id)).toMatchObject(paid);
    });

    it('refunds the old attempt whole when the retry added a wallet part, and pays the order on the new one: the total once', async () => {
      // 96800: the retry takes 30000 from the wallet and opens 66800 on the card. The old
      // attempt (96800) captured after it would charge 126800: it is refunded whole.
      const { customer, order, first, second } = await retried(
        'stale-wallet',
        30_000,
      );
      expect(second.amountHalalas).toBe(66_800);

      await capture(first.id);
      expect(await adminDetail(order.id)).toMatchObject({
        status: 'pending_payment',
      });
      expect(
        await prisma.refund.findUnique({ where: { paymentId: first.id } }),
      ).toMatchObject({ amountHalalas: 96_800n, reason: 'late_capture' });
      expect(await charged(customer, order.id, 30_000)).toEqual({
        card: 0,
        wallet: 30_000,
      });
      await capture(first.id);

      await capture(second.id);
      const paid = money({
        total: UNIT,
        wallet: 30_000,
        cardOrCash: 66_800,
        cashToCollect: 0,
      });
      expect(await adminDetail(order.id)).toMatchObject({
        ...paid,
        status: 'confirmed',
      });
      expect(await customerDetail(customer, order.id)).toMatchObject(paid);
      expect(await charged(customer, order.id, 30_000)).toEqual({
        card: 66_800,
        wallet: 30_000,
      });
      expect(
        await prisma.refund.count({
          where: { payment: { orderId: order.id } },
        }),
      ).toBe(1);
    });
    it('gives the 30000 back to the wallet when the old attempt is refunded and the new one is never paid: the order expires', async () => {
      const { customer, order, first } = await retried(
        'stale-wallet-expired',
        30_000,
      );

      await capture(first.id);
      expect(await adminDetail(order.id)).toMatchObject({
        status: 'pending_payment',
      });
      clock.advanceSeconds(900);
      await app.get(ExpireOrderUseCase).execute(order.id);

      expect(await adminDetail(order.id)).toMatchObject({
        ...money({ total: UNIT, wallet: 0, cardOrCash: 0, cashToCollect: 0 }),
        status: 'cancelled',
        refundableHalalas: 0,
      });
      expect(await balanceOf(customer)).toBe(30_000);
      expect(await charged(customer, order.id, 30_000)).toEqual({
        card: 0,
        wallet: 0,
      });
      expect(
        await prisma.refund.findUnique({ where: { paymentId: first.id } }),
      ).toMatchObject({ amountHalalas: 96_800n, reason: 'late_capture' });
    });

    it('pays the order on the new attempt captured first and refunds the old one whole after: the total once', async () => {
      const { customer, order, first, second } = await retried(
        'stale-wallet-reverse',
        30_000,
      );

      await capture(second.id);
      const paid = money({
        total: UNIT,
        wallet: 30_000,
        cardOrCash: 66_800,
        cashToCollect: 0,
      });
      expect(await adminDetail(order.id)).toMatchObject({
        ...paid,
        status: 'confirmed',
      });
      await capture(first.id);
      await capture(first.id);

      expect(await adminDetail(order.id)).toMatchObject({
        ...paid,
        status: 'confirmed',
      });
      expect(await customerDetail(customer, order.id)).toMatchObject(paid);
      expect(await charged(customer, order.id, 30_000)).toEqual({
        card: 66_800,
        wallet: 30_000,
      });
      expect(
        await prisma.refund.findMany({
          where: { payment: { orderId: order.id } },
          select: { paymentId: true, amountHalalas: true, reason: true },
        }),
      ).toEqual([
        { paymentId: first.id, amountHalalas: 96_800n, reason: 'late_capture' },
      ]);
    });
  });

  it('card payment captured after the order expired: refunded whole, nothing paid', async () => {
    // 96800 on the card, captured after the 15-minute deadline: the order is cancelled
    // unpaid and the provider gives back all 96800; 0 paid, 0 refundable.
    const customer = await ready('late-capture', 0);
    const { order, payment } = await place(customer, {
      paymentMethod: 'card',
    });
    if (payment === null) throw new Error('Missing card payment');
    const unpaid = money({
      total: UNIT,
      wallet: 0,
      cardOrCash: 0,
      cashToCollect: 0,
    });
    expect(await adminDetail(order.id)).toMatchObject({
      ...unpaid,
      status: 'pending_payment',
      refundableHalalas: 0,
      refundableCardHalalas: 0,
    });

    clock.advanceSeconds(901);
    await capture(payment.id);

    expect(
      await prisma.refund.findUnique({ where: { paymentId: payment.id } }),
    ).toMatchObject({ status: 'refunded', amountHalalas: 96_800n });
    expect(await customerDetail(customer, order.id)).toMatchObject(unpaid);
    expect(await adminDetail(order.id)).toMatchObject({
      ...unpaid,
      status: 'cancelled',
      refundableHalalas: 0,
      refundableCardHalalas: 0,
      refunds: [],
    });
  });
});
