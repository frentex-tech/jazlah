import { randomUUID } from 'node:crypto';
import { getQueueToken } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { CookingJourney } from './support/cooking-journey';
import type { TestUser } from './support/vendor-journey';

const LEAD_DAYS = 3;

/**
 * An occasion order with a cooked line gets its cooking job (OCC-17b, contract
 * kitchens.md §3.1, §5.7, §5.8; occasions.md §6.6): paid in full, the order is confirmed
 * as an ordinary one and its job made and auto-assigned in that move; the admin's and the
 * kitchen's job answer `occasionTypeName` as the occasion type's `{ar, en}`. Writes the
 * `kitchens` and `occasions` flags, the operations and occasion settings and one day's
 * occasion booking (all restored), so it runs in the serial phase.
 */
describe('Cooking jobs of occasion orders (e2e)', () => {
  let journey: CookingJourney;
  let admin: TestUser;
  let customer: TestUser;
  let savedOccasionSettings: Prisma.OccasionSettingsUpdateInput;
  let eventDay: string;
  let savedDayBooking: { carcasses: number } | null = null;

  beforeAll(async () => {
    journey = await CookingJourney.start(22);
    admin = journey.admin;
    const prisma = journey.prisma;
    const row = await prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    // `close` restores the cut-offs, the horizon and the closed days.
    await journey.settings({
      cutoffs: {
        ...(row.cutoffs as Record<string, Prisma.InputJsonValue>),
        occasion: { time: null, leadDays: LEAD_DAYS },
      },
      bookingHorizonDays: 30,
      closedDays: [],
    });
    await journey.setFlags({ occasions: true });
    const saved = await prisma.occasionSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    savedOccasionSettings = {
      depositPct: saved.depositPct,
      reviewThresholdCarcasses: saved.reviewThresholdCarcasses,
      reviewThresholdHalalas: saved.reviewThresholdHalalas,
      balanceDueDaysBefore: saved.balanceDueDaysBefore,
      quoteValidityHours: saved.quoteValidityHours,
      carcassesPerDay: saved.carcassesPerDay,
      arrivalWindows: saved.arrivalWindows ?? [],
      productIds: saved.productIds,
    };
    eventDay = RiyadhCalendar.addDays(
      RiyadhCalendar.dateOf(new Date()),
      LEAD_DAYS + 7,
    );
    savedDayBooking = await prisma.occasionDayBooking.findUnique({
      where: { date: new Date(`${eventDay}T00:00:00.000Z`) },
      select: { carcasses: true },
    });
    customer = await journey.customer('cooking-occasion');
  });

  afterAll(async () => {
    if (journey === undefined) return;
    const prisma = journey.prisma;
    try {
      if (customer !== undefined) {
        const requests = await prisma.occasionRequest.findMany({
          where: { userId: customer.userId },
          select: { id: true, orderId: true },
        });
        const requestIds = requests.map(({ id }) => id);
        const orderIds = requests.flatMap(({ orderId }) =>
          orderId === null ? [] : [orderId],
        );
        await prisma.outboxEvent.deleteMany({
          where: {
            topic: 'notifications.transactional',
            payload: { path: ['userId'], equals: customer.userId },
          },
        });
        await prisma.idempotencyKey.deleteMany({
          where: {
            OR: [
              { key: { startsWith: `${customer.userId}:` } },
              ...orderIds.map((id) => ({ key: { contains: id } })),
            ],
          },
        });
        await prisma.auditLog.deleteMany({
          where: { entityId: { in: requestIds } },
        });
        // The request and its order point at each other; `close` deletes the orders.
        await prisma.occasionRequest.updateMany({
          where: { id: { in: requestIds } },
          data: { orderId: null },
        });
        await prisma.order.updateMany({
          where: { id: { in: orderIds } },
          data: { occasionRequestId: null },
        });
        await prisma.occasionRequest.deleteMany({
          where: { id: { in: requestIds } },
        });
      }
      await prisma.auditLog.deleteMany({
        where: { action: { startsWith: 'occasions.' }, actorId: admin.userId },
      });
      const day = new Date(`${eventDay}T00:00:00.000Z`);
      if (savedDayBooking === null)
        await prisma.occasionDayBooking.deleteMany({ where: { date: day } });
      else
        await prisma.occasionDayBooking.update({
          where: { date: day },
          data: { carcasses: savedDayBooking.carcasses },
        });
      if (savedOccasionSettings !== undefined)
        await prisma.occasionSettings.update({
          where: { singleton: true },
          data: savedOccasionSettings,
        });
      await journey.app
        .get<Queue>(getQueueToken(QUEUE_NAMES.occasionOrderEvents))
        .obliterate({ force: true });
    } finally {
      await journey.close();
    }
  });

  /** A cook option product offered for occasions, its size and dish, the type and an address. */
  async function occasionSetUp(reviewThresholdCarcasses = 5) {
    const http = () => journey.http;
    const as = (user: TestUser) => journey.bearer(user);
    const zone = await journey.zone();
    const dishId = await journey.dish(8, 3_000);
    const kitchen = await journey.kitchen({
      at: zone.inside,
      capacity: 50,
      zoneIds: [zone.id],
      dishIds: [dishId],
    });
    const productId = await journey.cookOptionProduct(dishId, 90_000, 6_000);
    const sizeId = (
      (await http().get(`/v1/public/products/${productId}`).expect(200))
        .body as { sizes: { id: string }[] }
    ).sizes[0]?.id;
    if (sizeId === undefined) throw new Error('Missing size');
    await http()
      .put('/v1/admin/occasions/settings')
      .set(...as(admin))
      .send({
        depositPct: 30,
        reviewThresholdCarcasses,
        reviewThresholdHalalas: 10_000_000,
        balanceDueDaysBefore: 1,
        quoteValidityHours: 48,
        carcassesPerDay: 20,
        arrivalWindows: [{ start: '12:00', end: '14:00' }],
        productIds: [productId],
      })
      .expect(200);
    const type = await journey.prisma.occasionType.findUniqueOrThrow({
      where: { code: 'aqiqah' },
      select: { nameAr: true, nameEn: true },
    });
    const addressId = (
      (
        await http()
          .post('/v1/customer/addresses')
          .set(...as(customer))
          .send({ label: 'البيت', location: zone.inside, city: 'الرياض' })
          .expect(201)
      ).body as { id: string }
    ).id;
    const typeId = (
      await journey.prisma.occasionType.findUniqueOrThrow({
        where: { code: 'aqiqah' },
        select: { id: true },
      })
    ).id;

    return {
      http,
      as,
      dishId,
      kitchen,
      productId,
      sizeId,
      type,
      addressId,
      typeId,
    };
  }

  it('OCC-17b: confirms a paid occasion order with a cooked line into an assigned job naming the occasion type to the admin and the kitchen', async () => {
    const {
      http,
      as,
      dishId,
      kitchen,
      productId,
      sizeId,
      type,
      addressId,
      typeId,
    } = await occasionSetUp();
    const created = await http()
      .post('/v1/customer/occasions')
      .set(...as(customer))
      .set('Idempotency-Key', randomUUID())
      .send({
        typeId,
        hostName: 'أبو خالد',
        guestCount: 40,
        eventDate: eventDay,
        window: { start: '12:00', end: '14:00' },
        fulfilment: 'delivery',
        addressId,
        locationNote: null,
        lines: [
          {
            productId,
            sizeId,
            quantity: 2,
            cuttingStyleId: journey.options.cuttingStyleId,
            cookDishId: dishId,
          },
        ],
      })
      .expect(201);
    const requestId = (created.body as { id: string }).id;
    await http()
      .post(`/v1/customer/occasions/${requestId}/accept-quote`)
      .set(...as(customer))
      .expect(200);
    const paid = await http()
      .post(`/v1/customer/occasions/${requestId}/pay`)
      .set(...as(customer))
      .set('Idempotency-Key', randomUUID())
      .send({ part: 'full', method: 'mada' })
      .expect(200);
    const { orderId } = await journey.prisma.occasionRequest.findUniqueOrThrow({
      where: { id: requestId },
      select: { orderId: true },
    });
    if (orderId === null) throw new Error('Missing order');
    // Not confirmed yet: no job.
    expect(await journey.job(orderId)).toBeNull();

    await journey.capture(
      (paid.body as { payment: { id: string } }).payment.id,
    );

    const order = await journey.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { status: true, orderType: true },
    });
    expect(order).toEqual({ status: 'confirmed', orderType: 'occasion' });
    const job = await journey.job(orderId);
    expect(job).toMatchObject({
      status: 'assigned',
      kitchenId: kitchen.id,
      quantity: 2,
    });
    const jobId = job!.id;
    const occasionTypeName = { ar: type.nameAr, en: type.nameEn };
    const adminView = await http()
      .get(`/v1/admin/cooking-jobs/${jobId}`)
      .set(...as(admin))
      .expect(200);
    expect(adminView.body).toMatchObject({
      id: jobId,
      orderId,
      orderType: 'occasion',
      kitchen: { id: kitchen.id },
      occasionTypeName,
    });
    const kitchenUser = await journey.kitchenUser(kitchen.id);
    const kitchenView = await http()
      .get(`/v1/kitchen/jobs/${jobId}`)
      .set(...as(kitchenUser))
      .expect(200);
    expect(kitchenView.body).toMatchObject({ id: jobId, occasionTypeName });
  });

  it('K-2: refuses a request mixing cooked and raw lines at estimate and POST, and a stored one at quote and request-change', async () => {
    const { http, as, dishId, productId, sizeId, addressId, typeId } =
      await occasionSetUp(1);
    const line = {
      productId,
      sizeId,
      quantity: 1,
      cuttingStyleId: journey.options.cuttingStyleId,
    };
    const body = (cookDishIds: (string | null)[]) => ({
      typeId,
      hostName: 'أبو خالد',
      guestCount: 40,
      eventDate: eventDay,
      window: { start: '12:00', end: '14:00' },
      fulfilment: 'delivery',
      addressId,
      locationNote: null,
      lines: cookDishIds.map((cookDishId) => ({ ...line, cookDishId })),
    });
    const mixed = { code: 'OCCASION_COOKING_MIXED', details: { lineIndex: 1 } };
    for (const lines of [
      [dishId, null],
      [null, dishId],
    ]) {
      const estimate = await http()
        .post('/v1/customer/occasions/estimate')
        .set(...as(customer))
        .send(body(lines))
        .expect(409);
      expect(estimate.body).toMatchObject(mixed);
      const posted = await http()
        .post('/v1/customer/occasions')
        .set(...as(customer))
        .set('Idempotency-Key', randomUUID())
        .send(body(lines))
        .expect(409);
      expect(posted.body).toMatchObject(mixed);
    }

    // A request stored before the rule: both cooked here, the second made raw in the table.
    const created = await http()
      .post('/v1/customer/occasions')
      .set(...as(customer))
      .set('Idempotency-Key', randomUUID())
      .send(body([dishId, dishId]))
      .expect(201);
    const requestId = (created.body as { id: string; status: string }).id;
    expect((created.body as { status: string }).status).toBe('needs_quote');
    const second = { requestId_position: { requestId, position: 1 } };
    const setSecond = (cookDishId: string | null) =>
      journey.prisma.occasionRequestLine.update({
        where: second,
        data: { cookDishId },
      });
    const quote = () =>
      http()
        .post(`/v1/admin/occasions/${requestId}/quote`)
        .set(...as(admin))
        .send({
          carcassUnitHalalas: 90_000,
          servicesHalalas: 0,
          deliveryHalalas: 0,
          note: 'شامل الذبح',
        });
    await setSecond(null);
    const refusedQuote = await quote().expect(409);
    expect(refusedQuote.body).toMatchObject(mixed);
    await setSecond(dishId);
    await quote().expect(200);
    await setSecond(null);
    const refusedChange = await http()
      .post(`/v1/customer/occasions/${requestId}/request-change`)
      .set(...as(customer))
      .send({ note: 'نبيها 3' })
      .expect(409);
    expect(refusedChange.body).toMatchObject(mixed);
    const stored = await journey.prisma.occasionRequest.findUniqueOrThrow({
      where: { id: requestId },
      select: { status: true },
    });
    expect(stored.status).toBe('quoted');
  });
});
