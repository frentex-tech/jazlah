import { randomUUID } from 'node:crypto';
import { OutboxStore } from '@infra/database/outbox-store';
import { ApplyOrderPointsUseCase } from '@modules/loyalty/application/apply-order-points.use-case';
import { ProcessOrderPointsFeedUseCase } from '@modules/loyalty/application/process-order-points-feed.use-case';
import { OutboxOrderPointsFeed } from '@modules/loyalty/infrastructure/outbox-order-points-feed';
import { SendCardRefundsUseCase } from '@modules/refunds/application/send-card-refunds.use-case';
import {
  CookingJourney,
  type PlacedCookingOrder,
  type TestKitchen,
  type TestZone,
} from './support/cooking-journey';
import type { TestUser } from './support/vendor-journey';

type OrderBody = {
  id: string;
  status: string;
  subtotalHalalas: number;
  discountHalalas: number;
  pointsDiscountHalalas: number;
  deliveryFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  items: {
    quantity: number;
    unitPriceHalalas: number;
    totalHalalas: number;
    cook: { id: string } | null;
  }[];
  payment: { walletHalalas: number; status: string | null };
  refunds: { amountHalalas: number; destination: string }[];
  timeline: { kind: string; amountHalalas: number | null }[];
  cookingJob: { job: { status: string } | null } | null;
};

const DRIVER = { courierName: 'فهد', courierPhone: '0500000001' };

/**
 * The money of cooking orders, to the halala (KIT-API-2, contract kitchens.md §4.1
 * examples A and B, §10): order totals and VAT, the cook extra per unit, the card, wallet
 * and points paid, the refunds of a customer cancel and of admin cancels at `cooking`
 * (all, and part), the points given back and earned, the job and the kitchen load, and the
 * admin timeline showing each money line once. A delivery fee of 1,500 and the default
 * loyalty rules, as the examples assume. Writes the `kitchens`, `wallet`, `loyalty` and
 * `cancellation` flags and other settings, so it runs in the serial phase.
 */
describe('Cooking money (e2e)', () => {
  let journey: CookingJourney;
  let admin: TestUser;
  let zone: TestZone;
  let kitchen: TestKitchen;
  let mandi: string;
  let kabsa: string;
  let mandiProduct: string;
  let kabsaProduct: string;

  beforeAll(async () => {
    journey = await CookingJourney.start(20);
    admin = journey.admin;
    await journey.settings({ deliveryFeeHalalas: 1_500 });
    await journey.setFlags({ wallet: true, loyalty: true });
    mandi = await journey.dish(4, 9_000);
    kabsa = await journey.dish(6, 3_000);
    zone = await journey.zone();
    kitchen = await journey.kitchen({
      at: zone.inside,
      capacity: 100,
      zoneIds: [zone.id],
      dishIds: [mandi, kabsa],
    });
    mandiProduct = await journey.cookedProduct(mandi, 18_000);
    kabsaProduct = await journey.cookOptionProduct(kabsa, 12_500, 6_000);
  });

  afterAll(async () => {
    if (journey !== undefined) await journey.close();
  });

  const http = () => journey.http;
  const as = (user: TestUser) => journey.bearer(user);
  const adminOrder = async (id: string): Promise<OrderBody> =>
    (
      await http()
        .get(`/v1/admin/orders/${id}`)
        .set(...as(admin))
        .expect(200)
    ).body as OrderBody;
  const amountsOf = (body: OrderBody, kind: string) =>
    body.timeline
      .filter((entry) => entry.kind === kind)
      .map((entry) => entry.amountHalalas)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
  const refundsOf = (body: OrderBody) =>
    body.refunds
      .map((refund) => [refund.destination, refund.amountHalalas])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  const walletOf = async (customer: TestUser): Promise<number> =>
    (
      (
        await http()
          .get('/v1/customer/wallet')
          .set(...as(customer))
          .expect(200)
      ).body as { balanceHalalas: number }
    ).balanceHalalas;
  const pointsOf = async (customer: TestUser): Promise<number> =>
    (
      (
        await http()
          .get('/v1/customer/points')
          .set(...as(customer))
          .expect(200)
      ).body as { balancePoints: number }
    ).balancePoints;

  /** Loyalty's feed, as its job runs it, over this order only. */
  function runPointsFeed(orderId: string) {
    const store = journey.app.get(OutboxStore);
    const ours = {
      // This order's rows only, however many older ones other suites left pending (the store
      // reads the oldest 100).
      pending: () =>
        journey.prisma.outboxEvent.findMany({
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
      journey.app.get(ApplyOrderPointsUseCase),
    ).execute();
  }

  /** Example A's order: «مندي لحم — صحن» 18,000 × 2 by card, captured. */
  async function exampleA(label: string) {
    const placed = await journey.place({
      label,
      productId: mandiProduct,
      quantity: 2,
      at: zone.inside,
      body: { paymentMethod: 'card' },
    });
    expect(placed.order).toMatchObject({
      status: 'pending_payment',
      subtotalHalalas: 36_000,
      deliveryFeeHalalas: 1_500,
      totalHalalas: 37_500,
      vatHalalas: 4_891,
      items: [{ quantity: 2, unitPriceHalalas: 18_000, totalHalalas: 36_000 }],
    });
    expect(placed.payment?.amountHalalas).toBe(37_500);
    expect(await journey.job(placed.order.id)).toBeNull();
    await journey.capture(placed.payment?.id ?? '');
    return placed;
  }

  /** Example B's order: 12,500 + كبسة 6,000 × 4, 2,000 points, 10,000 wallet, the rest by card. */
  async function exampleB(label: string): Promise<PlacedCookingOrder> {
    const placed = await journey.place({
      label,
      productId: kabsaProduct,
      quantity: 4,
      cookDishId: kabsa,
      at: zone.inside,
      credit: { walletHalalas: 10_000, points: 2_000 },
      body: {
        paymentMethod: 'card',
        walletAmountHalalas: 10_000,
        pointsToRedeem: 2_000,
      },
    });
    expect(placed.order).toMatchObject({
      status: 'pending_payment',
      orderType: 'cooked',
      subtotalHalalas: 74_000,
      pointsDiscountHalalas: 2_000,
      deliveryFeeHalalas: 1_500,
      totalHalalas: 73_500,
      vatHalalas: 9_587,
      // The cook extra is per unit: 12,500 + 6,000 a unit, × 4 (24,000 of it cooking).
      items: [
        {
          quantity: 4,
          unitPriceHalalas: 18_500,
          totalHalalas: 74_000,
          cook: { id: kabsa },
        },
      ],
      payment: { walletHalalas: 10_000 },
    });
    expect(placed.payment?.amountHalalas).toBe(63_500);
    expect(await walletOf(placed.customer)).toBe(0);
    expect(await pointsOf(placed.customer)).toBe(0);
    await journey.capture(placed.payment?.id ?? '');
    return placed;
  }

  /** Moves a confirmed order's job to `cooking`: preparing, meat sent, received and started. */
  async function toCooking(orderId: string, jobId: string, cook: TestUser) {
    await http()
      .post(`/v1/admin/orders/${orderId}/start-preparing`)
      .set(...as(admin))
      .send({})
      .expect(200);
    await http()
      .post(`/v1/admin/cooking-jobs/${jobId}/meat-sent`)
      .set(...as(admin))
      .send(DRIVER)
      .expect(200);
    await http()
      .post(`/v1/kitchen/jobs/${jobId}/received`)
      .set(...as(cook))
      .expect(200);
    await http()
      .post(`/v1/kitchen/jobs/${jobId}/cooking`)
      .set(...as(cook))
      .expect(200);
  }

  it('assumes the default loyalty rules of the examples', async () => {
    const customer = await journey.customer('money-rules');
    const res = await http()
      .get('/v1/customer/points')
      .set(...as(customer))
      .expect(200);
    expect(res.body).toMatchObject({
      pointsPerRiyal: 1,
      halalasPerPoint: 1,
      minimumRedeemPoints: 500,
      maxRedeemPercent: 50,
    });
  });

  describe('example A: a cooked dish, card', () => {
    it('captures 37,500, books 2 dishes, and a customer cancel at confirmed refunds 37,500 to the card', async () => {
      const placed = await exampleA('money-a-cancel');
      const orderId = placed.order.id;
      const date = placed.order.fulfilmentDate;
      const confirmed = await adminOrder(orderId);
      expect(confirmed.status).toBe('confirmed');
      expect(amountsOf(confirmed, 'payment_captured')).toEqual([37_500]);
      const job = await journey.job(orderId);
      expect(job).toMatchObject({
        status: 'assigned',
        kitchenId: kitchen.id,
        quantity: 2,
        items: [
          expect.objectContaining({
            dishId: mandi,
            quantity: 2,
            servings: 8,
            dishCostHalalas: 18_000,
          }),
        ],
      });
      const loadBefore = await journey.load(kitchen.id, date);

      const cancelled = await http()
        .post(`/v1/customer/orders/${orderId}/cancel`)
        .set(...as(placed.customer))
        .set('Idempotency-Key', randomUUID())
        .send({ reason: 'changed_mind', refundTo: 'card' })
        .expect(200);

      const body = cancelled.body as OrderBody;
      expect(body.status).toBe('cancelled');
      expect(refundsOf(body)).toEqual([['original', 37_500]]);
      expect(body.cookingJob?.job).toBeNull();
      expect((await journey.job(orderId))?.status).toBe('cancelled');
      expect(await journey.load(kitchen.id, date)).toBe(loadBefore - 2);
      await journey.app.get(SendCardRefundsUseCase).execute(50);
      const after = await adminOrder(orderId);
      expect(refundsOf(after)).toEqual([['original', 37_500]]);
      expect(amountsOf(after, 'payment_captured')).toEqual([37_500]);
      expect(amountsOf(after, 'refund_created')).toEqual([37_500]);
      expect(after.cookingJob?.job?.status).toBe('cancelled');
    });

    it('earns 360 points once delivered', async () => {
      const placed = await exampleA('money-a-delivered');
      const orderId = placed.order.id;
      const jobId = await journey.jobId(orderId);
      const cook = await journey.kitchenUser(kitchen.id);
      await toCooking(orderId, jobId, cook);
      await http()
        .post(`/v1/kitchen/jobs/${jobId}/ready`)
        .set(...as(cook))
        .expect(200);
      const shipment = await journey.prisma.shipment.findFirstOrThrow({
        where: { orderId, active: true },
      });
      // Card paid in full: the courier collects nothing.
      expect(shipment.codAmountHalalas).toBe(0n);
      await http()
        .post(`/v1/admin/shipments/${shipment.id}/assign`)
        .set(...as(admin))
        .send({ courierName: 'أبو فهد', courierPhone: '+966500000003' })
        .expect(200);
      for (const status of ['picked_up', 'in_transit', 'delivered']) {
        await http()
          .post(`/v1/admin/shipments/${shipment.id}/status`)
          .set(...as(admin))
          .send({ status })
          .expect(200);
      }
      expect((await adminOrder(orderId)).status).toBe('delivered');

      await runPointsFeed(orderId);
      await runPointsFeed(orderId);

      expect(await pointsOf(placed.customer)).toBe(360);
    });
  });

  describe('example B: cook it for me ×4, points + wallet + card', () => {
    let cook: TestUser;

    beforeAll(async () => {
      cook = await journey.kitchenUser(kitchen.id);
    });

    it('an admin cancel at cooking to the card gives the card 63,500, the wallet 10,000 and the points back', async () => {
      const placed = await exampleB('money-b-all');
      const orderId = placed.order.id;
      const date = placed.order.fulfilmentDate;
      const confirmed = await adminOrder(orderId);
      expect(confirmed.status).toBe('confirmed');
      expect(amountsOf(confirmed, 'payment_captured')).toEqual([63_500]);
      expect(amountsOf(confirmed, 'wallet_paid')).toEqual([10_000]);
      const jobId = await journey.jobId(orderId);
      expect(await journey.job(orderId)).toMatchObject({
        quantity: 4,
        items: [
          expect.objectContaining({
            dishId: kabsa,
            quantity: 4,
            servings: 24,
            dishCostHalalas: 12_000,
          }),
        ],
      });
      await toCooking(orderId, jobId, cook);
      const loadBefore = await journey.load(kitchen.id, date);

      const cancelled = await http()
        .post(`/v1/admin/orders/${orderId}/cancel`)
        .set(...as(admin))
        .send({ reason: 'تعذّر الطبخ', refundTo: 'card' })
        .expect(200);

      const body = cancelled.body as OrderBody;
      expect(body.status).toBe('cancelled');
      expect(refundsOf(body)).toEqual([
        ['original', 63_500],
        ['wallet', 10_000],
      ]);
      expect(body.cookingJob?.job?.status).toBe('cancelled');
      expect(await walletOf(placed.customer)).toBe(10_000);
      await runPointsFeed(orderId);
      await runPointsFeed(orderId);
      expect(await pointsOf(placed.customer)).toBe(2_000);
      const job = await journey.job(orderId);
      expect(job?.status).toBe('cancelled');
      // The dish cost stays for reports.
      expect(job?.items[0]?.dishCostHalalas).toBe(12_000);
      expect(await journey.load(kitchen.id, date)).toBe(loadBefore - 4);

      await journey.app.get(SendCardRefundsUseCase).execute(50);
      const after = await adminOrder(orderId);
      expect(refundsOf(after)).toEqual([
        ['original', 63_500],
        ['wallet', 10_000],
      ]);
      expect(amountsOf(after, 'refund_created')).toEqual([10_000, 63_500]);
      expect(amountsOf(after, 'payment_captured')).toEqual([63_500]);
      expect(amountsOf(after, 'wallet_paid')).toEqual([10_000]);
    });

    it('an admin cancel at cooking of 50,000 to the card gives the card 50,000 and the wallet nothing', async () => {
      const placed = await exampleB('money-b-part');
      const orderId = placed.order.id;
      await toCooking(orderId, await journey.jobId(orderId), cook);

      const cancelled = await http()
        .post(`/v1/admin/orders/${orderId}/cancel`)
        .set(...as(admin))
        .send({ reason: 'تعذّر الطبخ', refundTo: 'card', refundHalalas: 50_000 })
        .expect(200);

      expect(refundsOf(cancelled.body as OrderBody)).toEqual([
        ['original', 50_000],
      ]);
      expect(await walletOf(placed.customer)).toBe(0);
      expect((await journey.job(orderId))?.status).toBe('cancelled');
      await journey.app.get(SendCardRefundsUseCase).execute(50);
      const after = await adminOrder(orderId);
      expect(refundsOf(after)).toEqual([['original', 50_000]]);
      expect(amountsOf(after, 'refund_created')).toEqual([50_000]);
      expect(amountsOf(after, 'payment_captured')).toEqual([63_500]);
      expect(amountsOf(after, 'wallet_paid')).toEqual([10_000]);
    });
  });
});
