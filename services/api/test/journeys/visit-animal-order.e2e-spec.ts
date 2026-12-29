// First: the app's module graph loads before the use cases imported below (import cycle).
import { CookingJourney } from '../support/cooking-journey';
import { randomUUID } from 'node:crypto';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { Money } from '@common/money/money';
import { VAT_IN_GROSS } from '@common/money/vat.constants';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { OutboxStore } from '@infra/database/outbox-store';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { AccrueOrderSaleUseCase } from '@modules/finance/application/accrue-order-sale.use-case';
import { AccrueVisitEarningUseCase } from '@modules/finance/application/accrue-visit-earning.use-case';
import { ProcessFinanceFeedUseCase } from '@modules/finance/application/process-finance-feed.use-case';
import { ReverseOrderRefundUseCase } from '@modules/finance/application/reverse-order-refund.use-case';
import { saleOf } from '@modules/finance/domain/sale-of';
import { OutboxFinanceFeed } from '@modules/finance/infrastructure/outbox-finance-feed';
import { CompleteVisitBookingsUseCase } from '@modules/visits/application/complete-visit-bookings.use-case';
import { ExpireAnimalDepositsUseCase } from '@modules/visits/application/expire-animal-deposits.use-case';
import { ExpireVisitPaymentsUseCase } from '@modules/visits/application/expire-visit-payments.use-case';
import { FollowAnimalOrderUseCase } from '@modules/visits/application/follow-animal-order.use-case';
import type { TestUser } from '../support/vendor-journey';

type Payment = { id: string; status: string; amountHalalas: number };
type Booking = {
  id: string;
  status: string;
  feeHalalas: number;
  feeCreditAvailable: boolean;
  feeCreditHalalas: number;
  paidWith: string | null;
  refundHalalas?: number;
  payment: Payment | null;
};
type Animal = {
  id: string;
  status: string;
  bookingId: string;
  agreedPriceHalalas: number;
  depositHalalas: number;
  visitFeeCreditHalalas: number;
  remainingBeforeFeesHalalas: number;
  depositDueAt: string | null;
  depositPaidWith: string | null;
  paymentPending?: boolean;
  allowedActions?: string[];
  order: { id: string; status: string } | null;
};
type Quote = {
  agreedPriceHalalas: number;
  packagingHalalas: number;
  deliveryFeeHalalas: number;
  depositHalalas: number;
  visitFeeCreditHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  isAvailable: boolean;
};
type Order = {
  id: string;
  status: string;
  orderType: string;
  source: string;
  reservedAnimalId: string | null;
  subtotalHalalas: number;
  deliveryFeeHalalas: number;
  depositHalalas: number;
  visitFeeCreditHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  items: { quantity: number; unitPriceHalalas: number }[];
};
type Scheduled = { order: Order; payment: Payment | null };
/** The store selling in a case: Jazlah's (no ledger, finance skips it) or a vendor's. */
type Seller = {
  vendorId: string;
  user: TestUser;
  productId: string;
  sizeId: string;
};

/** D0, a Wednesday in Riyadh (the plan's frozen time); the visit is D0 16:00–18:00. */
const D0 = '2027-03-10';
const riyadh = (date: string, time: string) =>
  new Date(`${date}T${time}:00+03:00`);
/**
 * The plan's baseline: Sat–Thu 09:00–11:00 and 16:00–18:00, Fri none; 20 visitors each, not
 * the plan's 10: the ledger cases book one store's D0 16:00 more than 10 times.
 */
const DAY_SLOTS = [
  { start: '09:00', end: '11:00', capacity: 20 },
  { start: '16:00', end: '18:00', capacity: 20 },
];
const DEFAULT_SLOTS = {
  sat: DAY_SLOTS,
  sun: DAY_SLOTS,
  mon: DAY_SLOTS,
  tue: DAY_SLOTS,
  wed: DAY_SLOTS,
  thu: DAY_SLOTS,
  fri: [],
};

/** The money of the journey, halalas (packaging trays 0 and delivery 0, so total = agreed − deposit − credit). */
const FEE = 5_000;
const AGREED = 150_000;
const DEPOSIT = 30_000;
const CREDIT = 5_000;
const TOTAL_WITH_CREDIT = AGREED - DEPOSIT - CREDIT; // 115 000
const TOTAL_NO_CREDIT = AGREED - DEPOSIT; // 120 000
/** SCH-05: a second animal from the same booking. */
const AGREED_2 = 100_000;
const DEPOSIT_2 = 20_000;

const vatOf = (halalas: number) =>
  Money.of(halalas).multiplyByFraction(
    VAT_IN_GROSS.numerator,
    VAT_IN_GROSS.denominator,
  ).halalas;

/**
 * The Part 5 journey (#170 VIS-API-3 AC2, test plan docs/qa/visits-test-plan.md FIN-08
 * and SCH-11; contracts docs/contracts/v11-part5/visits.md and animals.md): book a farm
 * visit → pay the fee (card, fake provider) → the vendor checks the visitors in → the
 * vendor registers an animal → the customer pays the deposit → schedules the slaughter
 * (a carcass order, `source` animal) → the order total is agreed − deposit − credit.
 * Black-box through HTTP on a fixed clock; Jazlah's store is the visit vendor, its
 * product delivered with trays at 0 and a delivery fee of 0, so no packaging or delivery
 * comes on top. The visit settings, the vendor's visit fields, the flags and the day
 * capacities are written before the suite and put back after it: serial settings phase.
 * The ledger cases (#170) sell through a vendor's store: finance skips Jazlah's own.
 */
describe('Visit → animal → order journey (e2e)', () => {
  const clock = new FixedClock(riyadh(D0, '09:00'));
  let journey: CookingJourney;
  let seller: Seller;
  /** The vendor store of the ledger cases. */
  let ledgerVendorId: string | undefined;
  let addressPoint: { latitude: number; longitude: number };
  let savedVendor: Prisma.VendorUpdateInput | undefined;
  let savedVisitSettings: Prisma.VisitSettingsUpdateInput | undefined;
  let savedCapacities: { id: string; carcassesBooked: number }[] = [];
  const customerIds: string[] = [];

  const http = () => journey.http;
  const as = (user: TestUser) => journey.bearer(user);
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;

  beforeAll(async () => {
    journey = await CookingJourney.start(23, clock);
    await journey.catalog.markWholeAnimal(
      journey.admin,
      journey.options.categoryId,
    );
    const { prisma, platformVendorId } = journey;
    await journey.setFlags({ visits: true, wallet: true });
    const vendor = await prisma.vendor.findUniqueOrThrow({
      where: { id: platformVendorId },
    });
    savedVendor = {
      visitsEnabled: vendor.visitsEnabled,
      visitFeeHalalas: vendor.visitFeeHalalas,
      feeCreditAvailable: vendor.feeCreditAvailable,
      farmLatitude: vendor.farmLatitude,
      farmLongitude: vendor.farmLongitude,
      farmAddress: vendor.farmAddress,
    };
    const settings = await prisma.visitSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    savedVisitSettings = {
      defaultSlots: settings.defaultSlots as Prisma.InputJsonValue,
      maxVisitorsPerBooking: settings.maxVisitorsPerBooking,
      bookingHorizonDays: settings.bookingHorizonDays,
      minLeadMinutes: settings.minLeadMinutes,
      depositPayHours: settings.depositPayHours,
    };
    await prisma.visitSettings.update({
      where: { singleton: true },
      data: {
        defaultSlots: DEFAULT_SLOTS,
        maxVisitorsPerBooking: 10,
        bookingHorizonDays: 30,
        minLeadMinutes: 60,
        depositPayHours: 48,
      },
    });
    savedCapacities = await prisma.dayCapacity.findMany({
      where: { vendorId: platformVendorId },
      select: { id: true, carcassesBooked: true },
    });
    seller = {
      vendorId: platformVendorId,
      user: await journey.platformVendorUser(),
      productId: await journey.product(AGREED),
      sizeId: '',
    };
    addressPoint = (await journey.zone()).inside;
    await visitVendor(true);
    seller.sizeId = await sizeOf(seller);
  });

  beforeEach(() => clock.set(riyadh(D0, '09:00')));

  afterAll(async () => {
    if (journey === undefined) return;
    let failure: Error | undefined;
    try {
      await cleanUp();
    } catch (error) {
      failure = error instanceof Error ? error : new Error(String(error));
    }
    // The clean-up's own error first: close then fails on what it left behind.
    try {
      await journey.close();
    } catch (error) {
      failure ??= error instanceof Error ? error : new Error(String(error));
    }
    if (failure !== undefined) throw failure;
  });

  // ------------------------------------------------------------------ setup

  /** The register form's list (animals.md §4.1) names the product and its size. */
  async function sizeOf({ user, productId }: Seller): Promise<string> {
    const products = await http()
      .get('/v1/vendor/animals/products')
      .set(...as(user))
      .expect(200);
    const item = (
      products.body as { items: { id: string; sizes: { id: string }[] }[] }
    ).items.find((product) => product.id === productId);
    expect(item?.sizes.length).toBeGreaterThan(0);
    return item?.sizes[0]?.id ?? '';
  }

  /** The seller offering visits (visits.md §3.5): fee 5 000, credit on or off, a farm. */
  function visitVendor(feeCreditAvailable: boolean) {
    return journey.prisma.vendor.update({
      where: { id: seller.vendorId },
      data: {
        visitsEnabled: true,
        visitFeeHalalas: FEE,
        feeCreditAvailable,
        farmLatitude: 24.7136,
        farmLongitude: 46.6753,
        farmAddress: 'مزرعة الرحلة، طريق الثمامة، الرياض',
      },
    });
  }

  async function customer(label: string): Promise<TestUser> {
    const user = await journey.customer(label);
    customerIds.push(user.userId);
    return user;
  }

  async function addressOf(user: TestUser): Promise<string> {
    const res = await http()
      .post('/v1/customer/addresses')
      .set(...as(user))
      .send({ label: 'البيت', location: addressPoint, city: 'الرياض' })
      .expect(201);
    return (res.body as { id: string }).id;
  }

  /** Sends the fake provider's `captured` webhook; returns a replay of the same event. */
  async function capture(paymentId: string) {
    const callback = journey.fake.resolve(paymentId, 'captured');
    if (callback === null) throw new Error('Missing fake session');
    const send = () =>
      http()
        .post('/v1/webhooks/payments/fake')
        .set('Content-Type', 'application/json')
        .set(
          'x-fake-payment-signature',
          callback.headers['x-fake-payment-signature'],
        )
        .send(callback.rawBody.toString('utf8'))
        .expect(200);
    await send();
    return send;
  }

  // ---------------------------------------------------------- journey steps

  /** VBK-01 (visits.md §5.2): the customer books `date` 16:00 by card (`pending_payment`). */
  async function pendingVisit(
    user: TestUser,
    visitors: number,
    date = D0,
  ): Promise<Booking> {
    const booked = await http()
      .post('/v1/customer/visits')
      .set(...as(user))
      .set('Idempotency-Key', randomUUID())
      .send({
        vendorId: seller.vendorId,
        date,
        start: '16:00',
        visitors,
        method: 'card',
        channel: 'app',
        locale: 'ar',
      })
      .expect(201);
    const pending = booked.body as Booking;
    expect(pending).toMatchObject({
      status: 'pending_payment',
      feeHalalas: FEE,
    });
    expect(pending.payment).toMatchObject({ amountHalalas: FEE });
    return pending;
  }

  /** VBK-02: the fee is captured (`booked`). */
  async function bookedVisit(
    user: TestUser,
    visitors: number,
    date = D0,
  ): Promise<Booking> {
    const pending = await pendingVisit(user, visitors, date);
    await capture(pending.payment?.id ?? '');
    const paid = await http()
      .get(`/v1/customer/visits/${pending.id}`)
      .set(...as(user))
      .expect(200);
    expect(paid.body).toMatchObject({
      status: 'booked',
      paidWith: 'card',
      feeCreditHalalas: 0,
    });
    return paid.body as Booking;
  }

  /**
   * VBK-01 → VBK-02 → VVN-01 (visits.md §5.2, §5.3): booked and paid as above, and at
   * 16:05 the vendor checks them in (`checked_in`). D5: registration accepts `checked_in`
   * and `completed` alike; the completion job (00:00 after the day) is not run here.
   */
  async function checkedInVisit(
    user: TestUser,
    visitors = 2,
  ): Promise<Booking> {
    const pending = await bookedVisit(user, visitors);
    clock.set(riyadh(D0, '16:05'));
    const checkedIn = await http()
      .post(`/v1/vendor/visits/${pending.id}/check-in`)
      .set(...as(seller.user))
      .expect(200);
    expect(checkedIn.body).toMatchObject({
      status: 'checked_in',
      feePaid: true,
    });
    const read = await http()
      .get(`/v1/customer/visits/${pending.id}`)
      .set(...as(user))
      .expect(200);
    return read.body as Booking;
  }

  /** ANM-01 (animals.md §4.1): the vendor registers the animal; the answer is the next GET. */
  async function register(
    bookingId: string,
    tag: string,
    agreed: number,
    deposit: number,
  ): Promise<Animal> {
    clock.set(riyadh(D0, '16:30'));
    const res = await http()
      .post(`/v1/vendor/visits/${bookingId}/animals`)
      .set(...as(seller.user))
      .send({
        productId: seller.productId,
        sizeId: seller.sizeId,
        tagNumber: `${tag}-${journey.run}`,
        agreedPriceHalalas: agreed,
        depositHalalas: deposit,
      })
      .expect(201);
    const animal = res.body as Animal;
    expect(animal).toMatchObject({
      status: 'reserved',
      bookingId,
      agreedPriceHalalas: agreed,
      depositHalalas: deposit,
      depositDueAt: new Date(
        riyadh(D0, '16:30').getTime() + 48 * 3_600_000,
      ).toISOString(),
    });
    const read = await http()
      .get(`/v1/vendor/animals/${animal.id}`)
      .set(...as(seller.user))
      .expect(200);
    expect(read.body).toEqual(animal);
    return animal;
  }

  /** ANM-05 / ANM-06: the deposit by card, captured, and the webhook replayed once. */
  async function payDeposit(user: TestUser, animal: Animal): Promise<Animal> {
    clock.set(riyadh(D0, '16:40'));
    const res = await http()
      .post(`/v1/customer/animals/${animal.id}/pay-deposit`)
      .set(...as(user))
      .set('Idempotency-Key', randomUUID())
      .send({ method: 'card', channel: 'app', locale: 'ar' })
      .expect(200);
    const body = res.body as { animal: Animal; payment: Payment };
    expect(body.animal).toMatchObject({
      status: 'reserved',
      paymentPending: true,
    });
    expect(body.payment).toMatchObject({
      status: 'initiated',
      amountHalalas: animal.depositHalalas,
    });
    const replay = await capture(body.payment.id);
    await replay();
    const read = await http()
      .get(`/v1/customer/animals/${animal.id}`)
      .set(...as(user))
      .expect(200);
    const paid = read.body as Animal;
    expect(paid).toMatchObject({
      status: 'deposit_paid',
      depositPaidWith: 'card',
      paymentPending: false,
    });
    expect(paid.allowedActions).toContain('schedule');
    expect(
      await journey.prisma.payment.count({
        where: { reservedAnimalId: animal.id, status: 'captured' },
      }),
    ).toBe(1);
    return paid;
  }

  /** The schedule body on the engine's first open carcass day, delivered, trays, no extras. */
  async function choice(user: TestUser, animalId: string) {
    const addressId = await addressOf(user);
    const days = await http()
      .get(
        `/v1/customer/animals/${animalId}/days?method=delivery&deliveryAddressId=${addressId}`,
      )
      .set(...as(user))
      .expect(200);
    const day = (
      days.body as { items: { date: string; isAvailable: boolean }[] }
    ).items.find((item) => item.isAvailable);
    expect(day).toBeDefined();
    const options = await http()
      .get(`/v1/customer/animals/${animalId}/options`)
      .set(...as(user))
      .expect(200);
    const { cuttingStyles, packagings } = options.body as {
      cuttingStyles: { id: string }[];
      packagings: { packaging: string; priceHalalas: number }[];
    };
    expect(packagings).toContainEqual(
      expect.objectContaining({ packaging: 'trays', priceHalalas: 0 }),
    );
    return {
      fulfilment: { method: 'delivery', addressId, date: day?.date ?? '' },
      cuttingStyleId: cuttingStyles[0]?.id ?? null,
      packaging: 'trays',
      exclusionItemIds: [],
      notes: null,
    };
  }

  function schedule(
    user: TestUser,
    animalId: string,
    body: Record<string, unknown>,
    key: string,
  ) {
    return http()
      .post(`/v1/customer/animals/${animalId}/schedule`)
      .set(...as(user))
      .set('Idempotency-Key', key)
      .send({ ...body, paymentMethod: 'card', channel: 'app', locale: 'ar' });
  }

  /**
   * SCH-01: the quote, then the schedule; the order is a carcass order of the animal,
   * `source` animal, total = agreed − deposit − credit, VAT on the whole sale (D4).
   */
  async function scheduled(
    user: TestUser,
    animal: Animal,
    credit: number,
    total: number,
  ): Promise<Scheduled> {
    clock.set(riyadh(D0, '17:00'));
    const body = await choice(user, animal.id);
    const quote = await http()
      .post(`/v1/customer/animals/${animal.id}/quote`)
      .set(...as(user))
      .send(body)
      .expect(200);
    const sale = animal.agreedPriceHalalas;
    expect(quote.body as Quote).toMatchObject({
      agreedPriceHalalas: sale,
      packagingHalalas: 0,
      deliveryFeeHalalas: 0,
      depositHalalas: animal.depositHalalas,
      visitFeeCreditHalalas: credit,
      totalHalalas: total,
      vatHalalas: vatOf(sale),
      isAvailable: true,
    });
    const res = await schedule(user, animal.id, body, randomUUID()).expect(201);
    const placed = res.body as Scheduled;
    expect(placed.order).toMatchObject({
      status: 'pending_payment',
      orderType: 'carcass',
      source: 'animal',
      reservedAnimalId: animal.id,
      subtotalHalalas: sale,
      deliveryFeeHalalas: 0,
      depositHalalas: animal.depositHalalas,
      visitFeeCreditHalalas: credit,
      totalHalalas: total,
      vatHalalas: vatOf(sale),
      items: [expect.objectContaining({ quantity: 1, unitPriceHalalas: sale })],
    });
    expect(placed.payment).toMatchObject({
      status: 'initiated',
      amountHalalas: total,
    });
    // B7: the order GET carries the same fields.
    const order = await http()
      .get(`/v1/customer/orders/${placed.order.id}`)
      .set(...as(user))
      .expect(200);
    expect(order.body).toMatchObject({
      source: 'animal',
      reservedAnimalId: animal.id,
      depositHalalas: animal.depositHalalas,
      visitFeeCreditHalalas: credit,
      totalHalalas: total,
    });
    const read = await http()
      .get(`/v1/customer/animals/${animal.id}`)
      .set(...as(user))
      .expect(200);
    expect(read.body).toMatchObject({
      status: 'scheduled',
      order: { id: placed.order.id },
      allowedActions: [],
    });
    return placed;
  }

  /** SCH-02: the rest is paid through the normal order payment; the order is confirmed. */
  async function payOrder(user: TestUser, placed: Scheduled) {
    await capture(placed.payment?.id ?? '');
    const order = await http()
      .get(`/v1/customer/orders/${placed.order.id}`)
      .set(...as(user))
      .expect(200);
    expect(order.body).toMatchObject({
      status: 'confirmed',
      totalHalalas: placed.order.totalHalalas,
    });
  }

  // ------------------------------------------------------------------ cases

  it(`FIN-08 / SCH-11 credit on: book → pay the fee ${FEE} → check in → register (agreed ${AGREED}, deposit ${DEPOSIT}) → deposit → schedule → order total ${TOTAL_WITH_CREDIT}`, async () => {
    await visitVendor(true);
    const user = await customer('visit-credit');
    const booking = await checkedInVisit(user);
    expect(booking).toMatchObject({
      feeCreditAvailable: true,
      feeCreditHalalas: CREDIT,
    });
    const animal = await register(booking.id, 'CR', AGREED, DEPOSIT);
    expect(animal).toMatchObject({
      visitFeeCreditHalalas: CREDIT,
      remainingBeforeFeesHalalas: TOTAL_WITH_CREDIT,
    });
    const paid = await payDeposit(user, animal);
    const placed = await scheduled(user, paid, CREDIT, TOTAL_WITH_CREDIT);
    await payOrder(user, placed);
  });

  it(`SCH-03 credit off: the same journey with feeCreditAvailable false → credit 0, order total ${TOTAL_NO_CREDIT}`, async () => {
    await visitVendor(false);
    const user = await customer('visit-no-credit');
    const booking = await checkedInVisit(user);
    expect(booking).toMatchObject({
      feeCreditAvailable: false,
      feeCreditHalalas: 0,
    });
    const animal = await register(booking.id, 'NC', AGREED, DEPOSIT);
    expect(animal).toMatchObject({
      visitFeeCreditHalalas: 0,
      remainingBeforeFeesHalalas: TOTAL_NO_CREDIT,
    });
    const paid = await payDeposit(user, animal);
    const placed = await scheduled(user, paid, 0, TOTAL_NO_CREDIT);
    await payOrder(user, placed);
  });

  it('SCH-07 / SCH-05 the credit is applied once: a replayed schedule answers the same order, another key is refused, a second animal from the booking gets no credit', async () => {
    await visitVendor(true);
    const user = await customer('visit-once');
    const booking = await checkedInVisit(user);
    const first = await register(booking.id, 'O1', AGREED, DEPOSIT);
    const second = await register(booking.id, 'O2', AGREED_2, DEPOSIT_2);
    expect(first.visitFeeCreditHalalas).toBe(CREDIT);
    expect(second.visitFeeCreditHalalas).toBe(0);
    await payDeposit(user, first);
    await payDeposit(user, second);

    clock.set(riyadh(D0, '17:00'));
    const body = await choice(user, first.id);
    const key = randomUUID();
    const placed = (await schedule(user, first.id, body, key).expect(201))
      .body as Scheduled;
    const replay = (await schedule(user, first.id, body, key).expect(201))
      .body as Scheduled;
    expect(replay.order.id).toBe(placed.order.id);
    const again = await schedule(user, first.id, body, randomUUID()).expect(
      409,
    );
    expect(codeOf(again.body)).toBe('ANIMAL_STATUS_CONFLICT');
    expect(placed.order).toMatchObject({
      visitFeeCreditHalalas: CREDIT,
      totalHalalas: TOTAL_WITH_CREDIT,
    });

    const other = await scheduled(user, second, 0, AGREED_2 - DEPOSIT_2);
    expect(other.order.totalHalalas).toBe(80_000);

    // One order for the first animal; the booking's fee credited once across its orders.
    const orders = await journey.prisma.order.findMany({
      where: { reservedAnimalId: { in: [first.id, second.id] } },
      select: { reservedAnimalId: true, visitFeeCreditHalalas: true },
    });
    expect(
      orders.filter((order) => order.reservedAnimalId === first.id),
    ).toHaveLength(1);
    expect(
      orders.reduce((sum, order) => sum + order.visitFeeCreditHalalas, 0),
    ).toBe(CREDIT);
  });

  /**
   * The finance rows (FIN-01…08; visits.md §4.4 "Ledger entries", the manager's decision of
   * 2026-12-29, which replaces the plan and animals.md §11 where they differ): every
   * earning is a `sale` with its own reference, written once, at the vendor's rate on the
   * VAT-inclusive amount. Finance skips Jazlah's own store, so these cases sell through a
   * vendor's store; visits and orders write the outbox, the feed below records it.
   */
  describe('ledger (#170)', () => {
    let rate: number;
    /** Jazlah's store, the journey's seller before the ledger cases. */
    let platformSeller: Seller;
    const D1 = RiyadhCalendar.addDays(D0, 1);
    const D3 = RiyadhCalendar.addDays(D0, 3); // a Saturday: more than 24 h ahead
    const DAY_MS = 24 * 3_600_000;

    beforeAll(async () => {
      const { vendorId, owner } =
        await journey.vendors.approvedVendor('visit-ledger');
      const productId = await journey.catalog.published(
        owner,
        journey.admin,
        journey.options,
        {
          sizes: [{ approxWeightGrams: 2_000, priceHalalas: AGREED }],
          cuttings: [
            {
              cuttingStyleId: journey.options.cuttingStyleId,
              extraPriceHalalas: 0,
            },
          ],
          packagings: [{ packaging: 'trays', extraPriceHalalas: 0 }],
          fulfilment: 'delivery',
        },
      );
      ledgerVendorId = vendorId;
      platformSeller = seller;
      seller = { vendorId, user: owner, productId, sizeId: '' };
      await visitVendor(true);
      seller.sizeId = await sizeOf(seller);
      rate = (
        await journey.prisma.vendor.findUniqueOrThrow({
          where: { id: vendorId },
        })
      ).commissionBasisPoints;
      await journey.setFlags({ finance: true });
    });

    /** The finance feed, as its job runs it, over this store's entries only; twice, to show each is recorded once. */
    async function runFeed() {
      const { app, prisma } = journey;
      const orders = await prisma.order.findMany({
        where: { vendorId: seller.vendorId },
        select: { id: true },
      });
      const store = app.get(OutboxStore);
      const own = {
        pending: (topic: string) =>
          prisma.outboxEvent.findMany({
            where: {
              topic,
              processedAt: null,
              OR: [
                { payload: { path: ['vendorId'], equals: seller.vendorId } },
                ...orders.map(({ id }) => ({
                  payload: { path: ['orderId'], equals: id },
                })),
              ],
            },
            orderBy: { createdAt: 'asc' },
          }),
        complete: (id: string) => store.complete(id),
      } as unknown as OutboxStore;
      for (let run = 0; run < 2; run += 1)
        await new ProcessFinanceFeedUseCase(
          new OutboxFinanceFeed(own),
          app.get(AccrueOrderSaleUseCase),
          app.get(ReverseOrderRefundUseCase),
          app.get(AccrueVisitEarningUseCase),
          app.get(TransactionRunner),
        ).execute();
    }

    /** The completion job (00:00 Riyadh) at `at`. */
    function completeAt(at: Date) {
      clock.set(at);
      return journey.app.get(CompleteVisitBookingsUseCase).execute();
    }

    /** The store's entries of these causes, sorted by type then id. */
    async function ledger(...referenceIds: string[]) {
      const rows = await journey.prisma.vendorLedgerEntry.findMany({
        where: { referenceId: { in: referenceIds } },
      });
      return rows
        .map((row) => ({
          kind: row.kind,
          referenceType: row.referenceType,
          referenceId: row.referenceId,
          orderId: row.orderId,
          sales: Number(row.salesHalalas),
          commission: Number(row.commissionHalalas),
          net: Number(row.netHalalas),
        }))
        .sort(
          (a, b) =>
            a.referenceType.localeCompare(b.referenceType) ||
            a.referenceId.localeCompare(b.referenceId),
        );
    }

    /** What finance records for `gross` (VAT included) at the store's rate, by the domain's own `saleOf`. */
    function entry(
      referenceType: string,
      referenceId: string,
      gross: number,
      orderId: string | null = null,
    ) {
      const { sales, commission } = saleOf(Money.of(gross), rate);
      return {
        kind: 'sale',
        referenceType,
        referenceId,
        orderId,
        sales: sales.halalas,
        commission: commission.halalas,
        net: sales.add(commission).halalas,
      };
    }

    function feeCreditOf(user: TestUser, bookingId: string) {
      return http()
        .get(`/v1/customer/visits/${bookingId}`)
        .set(...as(user))
        .expect(200)
        .then((res) => (res.body as Booking).feeCreditHalalas);
    }

    function vendorVisitAction(
      bookingId: string,
      action: 'no-show' | 'cancel',
    ) {
      return http()
        .post(`/v1/vendor/visits/${bookingId}/${action}`)
        .set(...as(seller.user))
        .send(action === 'cancel' ? { reason: 'المزرعة مغلقة لظرف طارئ' } : {});
    }

    function customerCancelVisit(user: TestUser, bookingId: string) {
      return http()
        .post(`/v1/customer/visits/${bookingId}/cancel`)
        .set(...as(user))
        .send({})
        .expect(200)
        .then((res) => res.body as Booking);
    }

    async function cancelAnimal(
      by: 'customer' | 'vendor',
      user: TestUser,
      animalId: string,
    ) {
      const res = await http()
        .post(`/v1/${by}/animals/${animalId}/cancel`)
        .set(...as(by === 'vendor' ? seller.user : user))
        .send(by === 'vendor' ? { note: 'الحيوان مرض' } : {})
        .expect(200);
      expect(res.body).toMatchObject({
        status: 'cancelled',
        cancelReason: `${by}_cancelled`,
      });
    }

    /** The vendor hands the order over: preparing (slaughtered now) → … → delivered. */
    async function deliver(orderId: string) {
      for (const to of [
        'preparing',
        'ready',
        'picked_up',
        'out_for_delivery',
        'delivered',
      ])
        await http()
          .post(`/v1/vendor/orders/${orderId}/transition`)
          .set(...as(seller.user))
          .send(
            to === 'preparing'
              ? { to, slaughteredAt: clock.now().toISOString() }
              : { to },
          )
          .expect(200);
    }

    /**
     * FIN-07: the store's balance (vendor earnings and its account) is the sum of its
     * entries; the range's sales and commission are theirs, and "orders" (vendor
     * earnings and the admin sales report) counts only the entries with an order.
     */
    async function reportsMatchLedger() {
      const { prisma } = journey;
      const rows = await prisma.vendorLedgerEntry.findMany({
        where: { account: { vendorId: seller.vendorId } },
      });
      const sum = (pick: (row: (typeof rows)[number]) => bigint) =>
        rows.reduce((total, row) => total + Number(pick(row)), 0);
      const withOrder = rows.filter((row) => row.orderId !== null).length;
      // The entries are stamped by the database's clock, not the app's fixed one.
      const today = RiyadhCalendar.dateOf(new Date());
      const range = {
        from: RiyadhCalendar.addDays(today, -1),
        to: RiyadhCalendar.addDays(today, 1),
      };
      const earnings = await http()
        .get('/v1/vendor/earnings')
        .query(range)
        .set(...as(seller.user))
        .expect(200);
      expect(earnings.body).toMatchObject({
        balanceHalalas: sum((row) => row.netHalalas),
        current: {
          salesHalalas: sum((row) => row.salesHalalas),
          completedOrders: withOrder,
        },
      });
      const account = await prisma.vendorAccount.findUniqueOrThrow({
        where: { vendorId: seller.vendorId },
      });
      expect(Number(account.balanceHalalas)).toBe(sum((row) => row.netHalalas));
      const report = await http()
        .get('/v1/admin/reports/sales')
        .query({ ...range, groupBy: 'vendor' })
        .set(...as(journey.admin))
        .expect(200);
      expect(
        (report.body as { rows: { key: string }[] }).rows.find(
          (row) => row.key === seller.vendorId,
        ),
      ).toMatchObject({
        orders: withOrder,
        salesHalalas: sum((row) => row.salesHalalas),
        commissionHalalas: -sum((row) => row.commissionHalalas),
      });
    }

    const VAT_FIELDS = [
      'orders',
      'visitEarnings',
      'visitTotalHalalas',
      'visitVatHalalas',
      'totalHalalas',
      'vatHalalas',
      'refundedHalalas',
      'refundedVatHalalas',
      'netVatHalalas',
    ] as const;
    type VatTotals = Record<(typeof VAT_FIELDS)[number], number>;
    type VatReport = VatTotals & { rows: (VatTotals & { date: string })[] };
    type Earning = {
      referenceType: string;
      referenceId: string;
      vendorId: string;
      grossHalalas: string;
    };

    function vatReport(range: { from: string; to: string }) {
      return http()
        .get('/v1/admin/reports/vat')
        .query(range)
        .set(...as(journey.admin))
        .expect(200)
        .then((res) => res.body as VatReport);
    }

    /** The `finance.visit-earnings` rows written in the range's Riyadh days, whoever's. */
    function earningRows({ from, to }: { from: string; to: string }) {
      return journey.prisma.outboxEvent.findMany({
        where: {
          topic: 'finance.visit-earnings',
          createdAt: {
            gte: RiyadhCalendar.startOf(from),
            lt: RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1)),
          },
        },
      });
    }

    /** The VAT report's totals over `ranges`, added up. */
    async function vatTotals(ranges: { from: string; to: string }[]) {
      const reports = await Promise.all(ranges.map(vatReport));
      return Object.fromEntries(
        VAT_FIELDS.map((field) => [
          field,
          reports.reduce((sum, report) => sum + report[field], 0),
        ]),
      ) as VatTotals;
    }

    /**
     * #1055: the admin VAT report from now until `change()`. The report is global, so it
     * reads it before and after and checks the difference, over the days around D0 (the
     * orders' history is stamped by the app's fixed clock) and around today (the outbox
     * rows by the database's clock): every visit earning written meanwhile (the completion
     * job also completes other cases' bookings) counted once at its own VAT (gross ×
     * 15/115, half up), the net VAT = VAT − refunds' VAT. `change()` gives the difference,
     * the orders' part apart, and the earnings of `ids`, sorted.
     */
    async function vatWatch() {
      const around = (date: string) => ({
        from: RiyadhCalendar.addDays(date, -1),
        to: RiyadhCalendar.addDays(date, 1),
      });
      const ranges = [around(D0), around(RiyadhCalendar.dateOf(new Date()))];
      const rows = async () =>
        (await Promise.all(ranges.map(earningRows))).flat();
      const before = await vatTotals(ranges);
      const seen = new Set((await rows()).map(({ id }) => id));
      return {
        async change(...ids: string[]) {
          const after = await vatTotals(ranges);
          const written = (await rows())
            .filter(({ id }) => !seen.has(id))
            .map(({ payload }) => payload as Earning);
          const delta = Object.fromEntries(
            VAT_FIELDS.map((field) => [field, after[field] - before[field]]),
          ) as VatTotals;
          const gross = written.map((row) => Number(row.grossHalalas));
          expect({
            visitEarnings: delta.visitEarnings,
            visitTotalHalalas: delta.visitTotalHalalas,
            visitVatHalalas: delta.visitVatHalalas,
            netVatHalalas: delta.netVatHalalas,
          }).toEqual({
            visitEarnings: written.length,
            visitTotalHalalas: gross.reduce((sum, g) => sum + g, 0),
            visitVatHalalas: gross.reduce((sum, g) => sum + vatOf(g), 0),
            netVatHalalas: delta.vatHalalas - delta.refundedVatHalalas,
          });
          return {
            orders: delta.orders,
            ordersTotalHalalas: delta.totalHalalas - delta.visitTotalHalalas,
            ordersVatHalalas: delta.vatHalalas - delta.visitVatHalalas,
            refundedHalalas: delta.refundedHalalas,
            earnings: written
              .filter((row) => ids.includes(row.referenceId))
              .map(
                ({ referenceType, referenceId, vendorId, grossHalalas }) => ({
                  referenceType,
                  referenceId,
                  vendorId,
                  grossHalalas: Number(grossHalalas),
                }),
              )
              .sort(
                (a, b) =>
                  a.referenceType.localeCompare(b.referenceType) ||
                  a.referenceId.localeCompare(b.referenceId),
              ),
          };
        },
      };
    }

    /** A visit earning as the VAT watch gives it, of the case's store. */
    function earned(referenceType: string, referenceId: string, gross: number) {
      return {
        referenceType,
        referenceId,
        vendorId: seller.vendorId,
        grossHalalas: gross,
      };
    }

    /** No order handed over, nothing refunded of one: the VAT watch's orders part. */
    const NO_ORDER = {
      orders: 0,
      ordersTotalHalalas: 0,
      ordersVatHalalas: 0,
      refundedHalalas: 0,
    };

    it(`FIN-03 / FIN-05 / FIN-08 credit on: one entry, the order's sale on its full subtotal ${AGREED} at delivery; nothing for the fee or the deposit, even after the credit's 7 days; the store earns (fee − credit) + subtotal = what the customer paid`, async () => {
      await visitVendor(true);
      const vat = await vatWatch();
      const user = await customer('ledger-credit');
      const booking = await checkedInVisit(user, 1);
      const animal = await register(booking.id, 'LC', AGREED, DEPOSIT);
      expect(animal.visitFeeCreditHalalas).toBe(CREDIT);
      const placed = await scheduled(
        user,
        await payDeposit(user, animal),
        CREDIT,
        TOTAL_WITH_CREDIT,
      );
      await payOrder(user, placed);
      const orderId = placed.order.id;
      await runFeed();
      expect(await ledger(booking.id, animal.id, orderId)).toEqual([]);

      await deliver(orderId);
      await completeAt(riyadh(D1, '00:30'));
      await completeAt(new Date(riyadh(D1, '00:30').getTime() + 8 * DAY_MS));
      await runFeed();
      expect(await ledger(booking.id, animal.id, orderId)).toEqual([
        entry('order-sale', orderId, AGREED, orderId),
      ]);

      // The equation: fee, deposit and the order's rest captured; earned (fee − c) + subtotal.
      const paid = await journey.prisma.payment.aggregate({
        where: {
          status: 'captured',
          OR: [
            { visitBookingId: booking.id },
            { reservedAnimalId: animal.id },
            { orderId },
          ],
        },
        _sum: { amountHalalas: true },
      });
      const paidHalalas = Number(paid._sum.amountHalalas);
      expect(paidHalalas).toBe(FEE + DEPOSIT + TOTAL_WITH_CREDIT);
      expect(FEE - CREDIT + placed.order.subtotalHalalas).toBe(paidHalalas);
      const entries = await ledger(booking.id, animal.id, orderId);
      const recorded = saleOf(Money.of(paidHalalas), rate);
      expect(entries.reduce((total, row) => total + row.sales, 0)).toBe(
        recorded.sales.halalas,
      );
      expect(entries.reduce((total, row) => total + row.commission, 0)).toBe(
        recorded.commission.halalas,
      );
      await reportsMatchLedger();
      // #1055: the order's VAT covers its full subtotal (deposit and credit in it), the
      // fee − c of 0 writes no earning: each halala the customer paid is taxed once.
      expect(await vat.change(booking.id, animal.id, orderId)).toEqual({
        orders: 1,
        ordersTotalHalalas: TOTAL_WITH_CREDIT,
        ordersVatHalalas: vatOf(AGREED),
        refundedHalalas: 0,
        earnings: [],
      });
    });

    it(`H1 a credited animal's order cancelled by an admin after slaughter: the credit ${CREDIT} and the paid deposit ${DEPOSIT} are earned (fee − c is 0 here), no order sale`, async () => {
      await visitVendor(true);
      const vat = await vatWatch();
      const user = await customer('ledger-after-slaughter');
      const booking = await checkedInVisit(user, 1);
      const animal = await register(booking.id, 'LS', AGREED, DEPOSIT);
      const placed = await scheduled(
        user,
        await payDeposit(user, animal),
        CREDIT,
        TOTAL_WITH_CREDIT,
      );
      await payOrder(user, placed);
      const orderId = placed.order.id;
      await http()
        .post(`/v1/vendor/orders/${orderId}/transition`)
        .set(...as(seller.user))
        .send({ to: 'preparing', slaughteredAt: clock.now().toISOString() })
        .expect(200);
      await http()
        .post(`/v1/admin/orders/${orderId}/cancel`)
        .set(...as(journey.admin))
        .send({ reason: 'تعذر التوصيل بعد الذبح', refundTo: 'wallet' })
        .expect(200);
      // The order-events job's body (no worker in this suite), each change once.
      const follow = journey.app.get(FollowAnimalOrderUseCase);
      await follow.execute({ orderId, to: 'preparing' });
      await follow.execute({ orderId, to: 'cancelled' });
      await follow.execute({ orderId, to: 'cancelled' });
      await runFeed();
      expect(await ledger(booking.id, animal.id, orderId)).toEqual([
        entry('animal-deposit', animal.id, DEPOSIT),
        entry('visit-fee-credit', animal.id, CREDIT),
      ]);
      // #1055: the order was never handed over (nor is its refund counted); E2 and E3 are.
      expect(await vat.change(booking.id, animal.id, orderId)).toEqual({
        ...NO_ORDER,
        earnings: [
          earned('animal-deposit', animal.id, DEPOSIT),
          earned('visit-fee-credit', animal.id, CREDIT),
        ],
      });
    });

    it(`H1 / #1055 a credited animal's order returned after a failed delivery: the credit ${CREDIT} and the deposit ${DEPOSIT} are earned and in the VAT report, the order is not (never handed over)`, async () => {
      await visitVendor(true);
      const vat = await vatWatch();
      const user = await customer('ledger-returned');
      const booking = await checkedInVisit(user, 1);
      const animal = await register(booking.id, 'LR', AGREED, DEPOSIT);
      const placed = await scheduled(
        user,
        await payDeposit(user, animal),
        CREDIT,
        TOTAL_WITH_CREDIT,
      );
      await payOrder(user, placed);
      const orderId = placed.order.id;
      for (const to of [
        'preparing',
        'ready',
        'picked_up',
        'out_for_delivery',
        'delivery_failed',
      ])
        await http()
          .post(`/v1/vendor/orders/${orderId}/transition`)
          .set(...as(seller.user))
          .send(
            to === 'preparing'
              ? { to, slaughteredAt: clock.now().toISOString() }
              : { to },
          )
          .expect(200);
      // A returned order comes only from delivery_failed, by an admin.
      await http()
        .post(`/v1/admin/orders/${orderId}/transition`)
        .set(...as(journey.admin))
        .send({ to: 'returned' })
        .expect(200);
      const follow = journey.app.get(FollowAnimalOrderUseCase);
      await follow.execute({ orderId, to: 'preparing' });
      await follow.execute({ orderId, to: 'returned' });
      await follow.execute({ orderId, to: 'returned' });
      await runFeed();
      expect(await ledger(booking.id, animal.id, orderId)).toEqual([
        entry('animal-deposit', animal.id, DEPOSIT),
        entry('visit-fee-credit', animal.id, CREDIT),
      ]);
      expect(await vat.change(booking.id, animal.id, orderId)).toEqual({
        ...NO_ORDER,
        earnings: [
          earned('animal-deposit', animal.id, DEPOSIT),
          earned('visit-fee-credit', animal.id, CREDIT),
        ],
      });
    });

    it(`FIN-01 credit off: the fee ${FEE} is earned when the booking becomes completed, once`, async () => {
      await visitVendor(false);
      const vat = await vatWatch();
      const user = await customer('ledger-no-credit');
      const booking = await checkedInVisit(user, 1);
      await runFeed();
      expect(await ledger(booking.id)).toEqual([]);
      await completeAt(riyadh(D1, '00:30'));
      await completeAt(riyadh(D1, '01:30'));
      await runFeed();
      expect(await ledger(booking.id)).toEqual([
        entry('visit-fee', booking.id, FEE),
      ]);
      // #1055 E1: in the VAT report once, VAT 5 000 × 15/115 = 652.17 → 652.
      expect(vatOf(FEE)).toBe(652);
      expect(await vat.change(booking.id)).toEqual({
        ...NO_ORDER,
        earnings: [earned('visit-fee', booking.id, FEE)],
      });
    });

    it(`#1055 Jazlah's own store: its visit fee ${FEE} is in the VAT report (output VAT is Jazlah's too), with no ledger entry`, async () => {
      const ledgerSeller = seller;
      seller = platformSeller;
      try {
        await visitVendor(false);
        const vat = await vatWatch();
        const user = await customer('vat-platform');
        const booking = await checkedInVisit(user, 1);
        await completeAt(riyadh(D1, '00:30'));
        await runFeed();
        expect(await ledger(booking.id)).toEqual([]);
        expect(await vat.change(booking.id)).toEqual({
          ...NO_ORDER,
          earnings: [earned('visit-fee', booking.id, FEE)],
        });
      } finally {
        seller = ledgerSeller;
      }
    });

    it(`FIN-01 credit on, no animal: the credit is 0 from completedAt + 7 days and the job earns the fee ${FEE} then, once`, async () => {
      await visitVendor(true);
      const user = await customer('ledger-lapse');
      const booking = await checkedInVisit(user, 1);
      const completedAt = riyadh(D1, '00:30');
      await completeAt(completedAt);
      const lapse = completedAt.getTime() + 7 * DAY_MS;
      await completeAt(new Date(lapse - 60_000));
      expect(await feeCreditOf(user, booking.id)).toBe(FEE);
      await runFeed();
      expect(await ledger(booking.id)).toEqual([]);

      await completeAt(new Date(lapse));
      expect(await feeCreditOf(user, booking.id)).toBe(0);
      await completeAt(new Date(lapse + 3_600_000));
      await runFeed();
      expect(await ledger(booking.id)).toEqual([
        entry('visit-fee', booking.id, FEE),
      ]);
    });

    it('FIN-01 / FIN-04 / FIN-06 a credit capped below the fee: fee − c at registration; the customer cancels after paying → c (credit lapses) and the forfeited deposit; the credit is not given again; a vendor cancel of a paid animal earns nothing', async () => {
      await visitVendor(true);
      const vat = await vatWatch();
      const user = await customer('ledger-capped');
      const booking = await checkedInVisit(user, 1);
      // A1: credit ≤ agreed − deposit.
      const agreed = DEPOSIT + 2_000;
      const first = await register(booking.id, 'LP1', agreed, DEPOSIT);
      expect(first.visitFeeCreditHalalas).toBe(2_000);
      await runFeed();
      expect(await ledger(booking.id, first.id)).toEqual([
        entry('visit-fee', booking.id, FEE - 2_000),
      ]);

      await payDeposit(user, first);
      await cancelAnimal('customer', user, first.id);
      const second = await register(booking.id, 'LP2', AGREED_2, DEPOSIT_2);
      expect(second.visitFeeCreditHalalas).toBe(0);
      await payDeposit(user, second);
      await cancelAnimal('vendor', user, second.id);
      await completeAt(riyadh(D1, '00:30'));
      await completeAt(new Date(riyadh(D1, '00:30').getTime() + 8 * DAY_MS));
      await runFeed();
      expect(await ledger(booking.id, first.id, second.id)).toEqual([
        entry('animal-deposit', first.id, DEPOSIT),
        entry('visit-fee', booking.id, FEE - 2_000),
        entry('visit-fee-credit', first.id, 2_000),
      ]);
      await reportsMatchLedger();
      // #1055 E3 (forfeited at the customer's cancel), E1 fee − c and the lapsed c; the vendor's cancel nothing.
      expect(await vat.change(booking.id, first.id, second.id)).toEqual({
        ...NO_ORDER,
        earnings: [
          earned('animal-deposit', first.id, DEPOSIT),
          earned('visit-fee', booking.id, FEE - 2_000),
          earned('visit-fee-credit', first.id, 2_000),
        ],
      });
    });

    it(`#1055 a capped credit taken into a delivered order: fee − c once in the VAT report, the order's VAT on its full subtotal, nothing else`, async () => {
      await visitVendor(true);
      const vat = await vatWatch();
      const user = await customer('vat-capped-order');
      const booking = await checkedInVisit(user, 1);
      const agreed = DEPOSIT + 2_000;
      const animal = await register(booking.id, 'VC', agreed, DEPOSIT);
      expect(animal.visitFeeCreditHalalas).toBe(2_000);
      await payDeposit(user, animal);
      // agreed − deposit − c is 0: nothing to pay, the order is new. Cash on delivery, the
      // only method the vendor may confirm from new: a card order of 0 can't leave new.
      clock.set(riyadh(D0, '17:00'));
      const placed = (
        await http()
          .post(`/v1/customer/animals/${animal.id}/schedule`)
          .set(...as(user))
          .set('Idempotency-Key', randomUUID())
          .send({
            ...(await choice(user, animal.id)),
            paymentMethod: 'cod',
            channel: 'app',
            locale: 'ar',
          })
          .expect(201)
      ).body as Scheduled;
      expect(placed.order).toMatchObject({
        status: 'new',
        subtotalHalalas: agreed,
        visitFeeCreditHalalas: 2_000,
        totalHalalas: 0,
        vatHalalas: vatOf(agreed),
      });
      const orderId = placed.order.id;
      await http()
        .post(`/v1/vendor/orders/${orderId}/transition`)
        .set(...as(seller.user))
        .send({ to: 'confirmed' })
        .expect(200);
      await deliver(orderId);
      await completeAt(riyadh(D1, '00:30'));
      await completeAt(new Date(riyadh(D1, '00:30').getTime() + 8 * DAY_MS));
      await runFeed();
      expect(await ledger(booking.id, animal.id, orderId)).toEqual([
        entry('order-sale', orderId, agreed, orderId),
        entry('visit-fee', booking.id, FEE - 2_000),
      ]);
      expect(await vat.change(booking.id, animal.id, orderId)).toEqual({
        orders: 1,
        ordersTotalHalalas: 0,
        ordersVatHalalas: vatOf(agreed),
        refundedHalalas: 0,
        earnings: [earned('visit-fee', booking.id, FEE - 2_000)],
      });
    });

    it('#1055 the Riyadh day of an earning: 20:59:59.999Z is that Riyadh day, 21:00:00Z the next, each entry its own VAT, in the report and its CSV', async () => {
      // A day no suite's clock or the database's reaches; rows written straight to the outbox, done.
      const day = '2031-02-11';
      const next = RiyadhCalendar.addDays(day, 1);
      const row = (key: string, createdAt: string, gross: number) => ({
        sourceKey: `vat-boundary:${journey.run}:${key}`,
        topic: 'finance.visit-earnings',
        payload: {
          referenceType: 'visit-fee',
          referenceId: randomUUID(),
          vendorId: seller.vendorId,
          grossHalalas: String(gross),
          reference: `VAT-${key}`,
        },
        createdAt: new Date(createdAt),
        processedAt: new Date(createdAt),
      });
      await journey.prisma.outboxEvent.createMany({
        data: [
          row('last', `${day}T20:59:59.999Z`, 4),
          row('first', `${day}T21:00:00.000Z`, 1_001),
          row('same', `${next}T20:59:59.999Z`, 1_001),
        ],
      });
      const range = { from: day, to: next };
      const zero = {
        orders: 0,
        refundedHalalas: 0,
        refundedVatHalalas: 0,
      };
      // 4 × 15/115 = 0.52 → 1; 1 001 × 15/115 = 130.57 → 131, per entry: 262 for the day.
      expect(await vatReport(range)).toEqual({
        rows: [
          {
            date: day,
            ...zero,
            visitEarnings: 1,
            visitTotalHalalas: 4,
            visitVatHalalas: 1,
            totalHalalas: 4,
            vatHalalas: 1,
            netVatHalalas: 1,
          },
          {
            date: next,
            ...zero,
            visitEarnings: 2,
            visitTotalHalalas: 2_002,
            visitVatHalalas: 262,
            totalHalalas: 2_002,
            vatHalalas: 262,
            netVatHalalas: 262,
          },
        ],
        ...zero,
        visitEarnings: 3,
        visitTotalHalalas: 2_006,
        visitVatHalalas: 263,
        totalHalalas: 2_006,
        vatHalalas: 263,
        netVatHalalas: 263,
      });
      const csv = await http()
        .get('/v1/admin/reports/vat/export')
        .query({ ...range, lang: 'en' })
        .set(...as(journey.admin))
        .expect(200);
      expect((csv.body as { content: string }).content.split('\r\n')).toEqual([
        '\uFEFFDay,Orders,Visit fees & deposits,Total incl. VAT (SAR),VAT (SAR),Of which visits & deposits incl. VAT (SAR),Of which visits & deposits VAT (SAR),Refunded incl. VAT (SAR),Refunds VAT (SAR),Net VAT (SAR)',
        `${day},0,1,0.04,0.01,0.04,0.01,0.00,0.00,0.01`,
        `${next},0,2,20.02,2.62,20.02,2.62,0.00,0.00,2.62`,
        'Total,0,3,20.06,2.63,20.06,2.63,0.00,0.00,2.63',
        '',
      ]);
    });

    it(`FIN-01 / FIN-06 a credited animal cancelled by the vendor (deposit paid, refunded) or by the deposit expiry: the credit ${CREDIT} is earned then, no deposit entry`, async () => {
      await visitVendor(true);
      const user = await customer('ledger-credit-lapse');
      const vendorBooking = await checkedInVisit(user, 1);
      const byVendor = await register(vendorBooking.id, 'LV', AGREED, DEPOSIT);
      await payDeposit(user, byVendor);
      await cancelAnimal('vendor', user, byVendor.id);
      // D9: one active booking per customer and slot; booked again from 09:00.
      const other = await customer('ledger-credit-lapse-2');
      clock.set(riyadh(D0, '09:00'));
      const expiryBooking = await checkedInVisit(other, 1);
      const expired = await register(expiryBooking.id, 'LX', AGREED, DEPOSIT);
      expect(expired.visitFeeCreditHalalas).toBe(CREDIT);
      clock.set(new Date(expired.depositDueAt ?? ''));
      await journey.app.get(ExpireAnimalDepositsUseCase).execute();
      const read = await http()
        .get(`/v1/customer/animals/${expired.id}`)
        .set(...as(other))
        .expect(200);
      expect(read.body).toMatchObject({
        status: 'cancelled',
        cancelReason: 'deposit_expired',
      });
      await runFeed();
      expect(
        await ledger(
          vendorBooking.id,
          byVendor.id,
          expiryBooking.id,
          expired.id,
        ),
      ).toEqual(
        [
          entry('visit-fee-credit', byVendor.id, CREDIT),
          entry('visit-fee-credit', expired.id, CREDIT),
        ].sort((a, b) => a.referenceId.localeCompare(b.referenceId)),
      );
    });

    it(`FIN-02 no_show with a paid fee: ${FEE} earned at the vendor's no-show or by the job; an earned fee can't be refunded (vendor cancel → 409), still one entry`, async () => {
      await visitVendor(false);
      const user = await customer('ledger-no-show');
      const marked = await bookedVisit(user, 1);
      const missed = await bookedVisit(await customer('ledger-no-show-2'), 1);
      clock.set(riyadh(D0, '16:00'));
      await vendorVisitAction(marked.id, 'no-show').expect(200);
      const refused = await vendorVisitAction(marked.id, 'cancel').expect(409);
      expect(codeOf(refused.body)).toBe('VISIT_ACTION_NOT_ALLOWED');
      await completeAt(riyadh(RiyadhCalendar.addDays(D0, 2), '00:30'));
      await runFeed();
      expect(await ledger(marked.id, missed.id)).toEqual(
        [
          entry('visit-fee', marked.id, FEE),
          entry('visit-fee', missed.id, FEE),
        ].sort((a, b) => a.referenceId.localeCompare(b.referenceId)),
      );
    });

    it(`FIN-02 / FIN-06 a customer cancel less than 24 h before earns the fee ${FEE}; refunded in full (customer ≥ 24 h, vendor cancel of a booked visit, a capture after expiry) earns nothing`, async () => {
      await visitVendor(false);
      const user = await customer('ledger-cancel');
      const late = await bookedVisit(user, 1);
      expect(await customerCancelVisit(user, late.id)).toMatchObject({
        status: 'cancelled',
        refundHalalas: 0,
      });
      const early = await bookedVisit(user, 1, D3);
      expect(await customerCancelVisit(user, early.id)).toMatchObject({
        status: 'cancelled',
        refundHalalas: FEE,
      });
      const byVendor = await bookedVisit(user, 1, D3);
      await vendorVisitAction(byVendor.id, 'cancel').expect(200);
      const held = await pendingVisit(user, 1, D3);
      clock.set(new Date(clock.now().getTime() + 16 * 60_000));
      await journey.app.get(ExpireVisitPaymentsUseCase).execute();
      await capture(held.payment?.id ?? '');
      const expired = await http()
        .get(`/v1/customer/visits/${held.id}`)
        .set(...as(user))
        .expect(200);
      expect(expired.body).toMatchObject({
        status: 'expired',
        refundHalalas: FEE,
      });
      await runFeed();
      expect(await ledger(late.id, early.id, byVendor.id, held.id)).toEqual([
        entry('visit-fee', late.id, FEE),
      ]);
    });
  });

  // ----------------------------------------------------------------- cleanup

  /** Deletes the run's bookings, animals, their payments and ledger, and puts back the settings. */
  async function cleanUp() {
    const { prisma, platformVendorId } = journey;
    const bookings = await prisma.visitBooking.findMany({
      where: { userId: { in: customerIds } },
      select: { id: true },
    });
    const bookingIds = bookings.map(({ id }) => id);
    const animals = await prisma.reservedAnimal.findMany({
      where: { userId: { in: customerIds } },
      select: { id: true },
    });
    const animalIds = animals.map(({ id }) => id);
    const ids = [...bookingIds, ...animalIds];
    for (const id of ids) {
      await prisma.$executeRaw`
        DELETE FROM "outbox_events" WHERE "payload"::text LIKE ${`%${id}%`}`;
    }
    await prisma.outboxEvent.deleteMany({
      where: { sourceKey: { startsWith: `vat-boundary:${journey.run}:` } },
    });
    await prisma.notification.deleteMany({
      where: {
        OR: [
          { visitBookingId: { in: bookingIds } },
          { reservedAnimalId: { in: animalIds } },
        ],
      },
    });
    await prisma.idempotencyKey.deleteMany({
      where: {
        OR: [
          ...customerIds.map((id) => ({ key: { startsWith: `${id}:` } })),
          ...ids.map((id) => ({ key: { contains: id } })),
        ],
      },
    });
    await prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } });
    // The animal orders go here (orders_animal_prepaid_check keeps their animal id).
    const orders = await prisma.order.findMany({
      where: { reservedAnimalId: { in: animalIds } },
      select: { id: true },
    });
    const orderIds = orders.map(({ id }) => id);
    const payment = {
      OR: [
        { visitBookingId: { in: bookingIds } },
        { reservedAnimalId: { in: animalIds } },
        { orderId: { in: orderIds } },
      ],
    };
    // The refunds' outbox entries name their payment.
    const payments = await prisma.payment.findMany({
      where: payment,
      select: { id: true },
    });
    for (const { id } of payments) {
      await prisma.$executeRaw`
        DELETE FROM "outbox_events" WHERE "payload"::text LIKE ${`%${id}%`}`;
    }
    await prisma.paymentLedgerEntry.deleteMany({ where: { payment } });
    // The ledgers are insert-only in the application; a test removes its own rows.
    await prisma.vendorLedgerEntry.deleteMany({
      where: {
        OR: [
          { orderId: { in: orderIds } },
          { referenceId: { in: ids } },
          ...(ledgerVendorId
            ? [{ account: { vendorId: ledgerVendorId } }]
            : []),
        ],
      },
    });
    if (ledgerVendorId !== undefined)
      await prisma.vendorAccount.deleteMany({
        where: { vendorId: ledgerVendorId },
      });
    await prisma.orderRefund.deleteMany({
      where: { orderId: { in: orderIds } },
    });
    await prisma.refund.deleteMany({ where: { payment } });
    await prisma.paymentEvent.deleteMany({ where: { payment } });
    await prisma.payment.deleteMany({ where: payment });
    await prisma.shipment.deleteMany({ where: { orderId: { in: orderIds } } });
    for (const id of orderIds) {
      await prisma.outboxEvent.deleteMany({
        where: { payload: { path: ['orderId'], equals: id } },
      });
    }
    await prisma.auditLog.deleteMany({ where: { entityId: { in: orderIds } } });
    // The animal and its orders point at each other; unlink before deleting.
    await prisma.reservedAnimalOrder.deleteMany({
      where: { animalId: { in: animalIds } },
    });
    await prisma.reservedAnimal.updateMany({
      where: { id: { in: animalIds } },
      data: { orderId: null },
    });
    // H1's admin cancel refunds to the wallet.
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: { in: customerIds } } },
    });
    await prisma.wallet.deleteMany({ where: { userId: { in: customerIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    await prisma.reservedAnimal.deleteMany({
      where: { id: { in: animalIds } },
    });
    await prisma.visitBooking.deleteMany({ where: { id: { in: bookingIds } } });
    await prisma.visitSlotLoad.deleteMany({
      where: {
        OR: [
          { vendorId: platformVendorId, date: new Date(`${D0}T00:00:00Z`) },
          ...(ledgerVendorId ? [{ vendorId: ledgerVendorId }] : []),
        ],
      },
    });
    if (ledgerVendorId !== undefined)
      await prisma.dayCapacity.deleteMany({
        where: { vendorId: ledgerVendorId },
      });
    if (savedVendor !== undefined)
      await prisma.vendor.update({
        where: { id: platformVendorId },
        data: savedVendor,
      });
    if (savedVisitSettings !== undefined)
      await prisma.visitSettings.update({
        where: { singleton: true },
        data: savedVisitSettings,
      });
    // `close` puts back orders booked; the carcasses (D8) are put back here.
    for (const row of savedCapacities)
      await prisma.dayCapacity.update({
        where: { id: row.id },
        data: { carcassesBooked: row.carcassesBooked },
      });
  }
});
