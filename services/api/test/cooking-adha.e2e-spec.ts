import { FixedClock } from '@common/time/fixed-clock.fake';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { InvalidatePublicCatalogUseCase } from '@modules/catalog';
import {
  CookingJourney,
  type TestKitchen,
  type TestZone,
} from './support/cooking-journey';
import type { TestUser } from './support/vendor-journey';

type Slot = { id: string; start: string; end: string; capacity: number };
type Season = { days: { date: string; slots: Slot[] }[] };
type AdminJob = {
  id: string;
  status: string;
  kitchen: { id: string } | null;
  dueAt: string;
};
type OrderBody = {
  id: string;
  status: string;
  orderType: string;
  fulfilmentDate: string;
  adha: { slotId: string; slotStart: string } | null;
  items: { id: string }[];
};

/** Riyadh 12:00 on 2027-05-10: the season's direct phase. */
const DIRECT = new Date('2027-05-10T09:00:00.000Z');
const EID = '2027-05-16';
const TASHREEQ_1 = '2027-05-17';
/** A season day without cooking (final QA F-1). */
const TASHREEQ_2 = '2027-05-18';
const PRICE = 165_000;
const COOK_EXTRA = 20_000;

/**
 * Rescheduling an Adha cooking order (KIT-API-2 with ADH-API-1, kitchens contract §3,
 * §4.2, §5.7; adha contract §4.4): Jazlah's Adha product with a cook option gets a cooking
 * job; `POST /v1/admin/cooking-jobs/:id/reschedule {date, slotId}` moves the slot, its
 * carcass booking, the job's dueAt and dueDate and the kitchen load together, refuses a
 * full slot (DAY_FULL) changing nothing, and asks for `slotId` exactly on Adha orders
 * (ADHA_SLOT_REQUIRED `missing` / `notAdhaCart`); the order route
 * `POST /v1/admin/orders/:id/reschedule` still moves a ready or failed delivery's slot,
 * leaving the job's dueAt and load alone. One season saved through the admin routes (the
 * existing one set aside and put back), the clock fixed in its direct phase. Writes the
 * `kitchens`, `adha` and `wallet` flags, the cut-offs and the booking horizon, so it runs
 * in the serial phase.
 */
describe('Cooking Adha reschedule (e2e)', () => {
  const clock = new FixedClock(DIRECT);
  let journey: CookingJourney;
  let admin: TestUser;
  let cook: TestUser;
  let zone: TestZone;
  let kitchen: TestKitchen;
  let dishId: string;
  let adhaProductId: string;
  let cookedProductId: string;
  let season: Season;

  beforeAll(async () => {
    journey = await CookingJourney.start(21, clock);
    admin = journey.admin;
    const row = await journey.prisma.operationsSettings.findFirstOrThrow({
      where: { singleton: true },
      select: { cutoffs: true },
    });
    await journey.settings({
      cutoffs: {
        ...(row.cutoffs as Record<string, Prisma.InputJsonValue>),
        adha: { time: null, leadDays: 0 },
      },
      bookingHorizonDays: 14,
      closedDays: [],
    });
    await journey.setFlags({ adha: true, wallet: true });
    dishId = await journey.dish(10, 10_000);
    zone = await journey.zone();
    kitchen = await journey.kitchen({
      at: zone.inside,
      capacity: 50,
      zoneIds: [zone.id],
      dishIds: [dishId],
    });
    cook = await journey.kitchenUser(kitchen.id);
    const cut = journey.options.cuttingStyleId;
    const day = (date: string, slots: object[], cookingAllowed = true) => ({
      date,
      methods: 'delivery',
      cookingAllowed,
      allowedCutIds: [cut],
      slots,
    });
    season = (await journey.adhaSeason({
      hijriYear: 1448,
      bookingOpensAt: '2027-04-25T21:00:00.000Z',
      earlyBookingEndsAt: '2027-05-05T20:59:59.000Z',
      lastBookingDate: '2027-05-15',
      eidDate: EID,
      cancelUntilHoursBefore: 48,
      days: [
        day(EID, [
          { start: '07:00', end: '09:00', capacity: 10 },
          { start: '10:00', end: '12:00', capacity: 10 },
          { start: '13:00', end: '15:00', capacity: 1 },
        ]),
        day(TASHREEQ_1, [{ start: '08:00', end: '12:00', capacity: 10 }]),
        day(
          TASHREEQ_2,
          [{ start: '08:00', end: '12:00', capacity: 10 }],
          false,
        ),
      ],
    })) as Season;
    adhaProductId = await journey.product(PRICE, {
      orderType: 'adha',
      packagings: [],
      exclusionItemIds: [],
    });
    await journey.http
      .put(`/v1/admin/products/${adhaProductId}/cooking`)
      .set(...journey.bearer(admin))
      .send({ cookOptions: [{ dishId, extraPriceHalalas: COOK_EXTRA }] })
      .expect(200);
    cookedProductId = await journey.cookedProduct(dishId, 18_000);
    await journey.app.get(InvalidatePublicCatalogUseCase).execute();
  });

  afterAll(async () => {
    if (journey !== undefined) await journey.close();
  });

  const http = () => journey.http;
  const as = (user: TestUser) => journey.bearer(user);
  const slotOf = (date: string, start: string): Slot => {
    const slot = season.days
      .find((one) => one.date === date)
      ?.slots.find((one) => one.start === start);
    if (slot === undefined) throw new Error(`No slot ${date} ${start}`);
    return slot;
  };
  /** A job due in a slot: its day at the slot's start, Riyadh time. */
  const dueAtOf = (date: string, start: string) =>
    new Date(`${date}T${start}:00+03:00`).toISOString();
  const adminJob = async (id: string): Promise<AdminJob> =>
    (
      await http()
        .get(`/v1/admin/cooking-jobs/${id}`)
        .set(...as(admin))
        .expect(200)
    ).body as AdminJob;
  const adminOrder = async (id: string): Promise<OrderBody> =>
    (
      await http()
        .get(`/v1/admin/orders/${id}`)
        .set(...as(admin))
        .expect(200)
    ).body as OrderBody;
  const reschedule = (jobId: string, body: object) =>
    http()
      .post(`/v1/admin/cooking-jobs/${jobId}/reschedule`)
      .set(...as(admin))
      .send(body);
  /** Carcasses Jazlah has booked in a slot. */
  const carcasses = async (slotId: string): Promise<number> =>
    (
      await journey.prisma.adhaSlotBooking.findUnique({
        where: {
          slotId_vendorId: { slotId, vendorId: journey.platformVendorId },
        },
      })
    )?.carcassesBooked ?? 0;
  const dueDateOf = async (orderId: string) =>
    (await journey.job(orderId))?.dueDate.toISOString().slice(0, 10);

  /** One Adha carcass cooked as the dish, delivered in the slot, paid from the wallet: confirmed. */
  async function adhaOrder(label: string, date: string, start: string) {
    const customer = await journey.customer(label, {
      walletHalalas: 10_000_000,
    });
    const product = await http()
      .get(`/v1/public/products/${adhaProductId}`)
      .expect(200);
    await http()
      .post('/v1/customer/cart/items')
      .set(...as(customer))
      .send({
        productId: adhaProductId,
        sizeId: (product.body as { sizes: { id: string }[] }).sizes[0]?.id,
        cuttingStyleId: journey.options.cuttingStyleId,
        packaging: null,
        exclusionItemIds: [],
        quantity: 1,
        cookDishId: dishId,
      })
      .expect(200);
    const address = await http()
      .post('/v1/customer/addresses')
      .set(...as(customer))
      .send({ label: 'البيت', location: zone.inside, city: 'الرياض' })
      .expect(201);
    await http()
      .patch('/v1/customer/cart/fulfilment')
      .set(...as(customer))
      .send({
        method: 'delivery',
        addressId: (address.body as { id: string }).id,
        date,
        slotId: slotOf(date, start).id,
      })
      .expect(200);
    const placed = await journey.checkout
      .place(customer, undefined, { paymentMethod: 'wallet' })
      .expect(201);
    const order = (placed.body as { order: OrderBody }).order;
    expect(order).toMatchObject({ status: 'confirmed', orderType: 'adha' });
    const jobId = await journey.jobId(order.id);
    expect(await adminJob(jobId)).toMatchObject({
      status: 'assigned',
      orderType: 'adha',
      kitchen: { id: kitchen.id },
      dueAt: dueAtOf(date, start),
    });
    return { customer, order, jobId };
  }

  /** Takes an assigned job's order to `ready` through the kitchen (D-4). */
  async function ready(orderId: string, jobId: string) {
    await http()
      .post(`/v1/admin/orders/${orderId}/start-preparing`)
      .set(...as(admin))
      // An Adha carcass needs its slaughter time, not after the suite's clock.
      .send({ slaughteredAt: '2027-05-10T08:00:00.000Z' })
      .expect(200);
    await http()
      .post(`/v1/admin/cooking-jobs/${jobId}/meat-sent`)
      .set(...as(admin))
      .send({ courierName: 'فهد', courierPhone: '0500000001' })
      .expect(200);
    for (const action of ['start', 'ready'])
      await http()
        .post(`/v1/kitchen/jobs/${jobId}/${action}`)
        .set(...as(cook))
        .expect(200);
    expect((await adminOrder(orderId)).status).toBe('ready');
  }

  describe('the job’s reschedule route with a slot (§5.7)', () => {
    it('moves to another slot the same day: the order’s slot, both bookings and the job’s dueAt, the load kept', async () => {
      const { order, jobId } = await adhaOrder('adha-same-day', EID, '07:00');
      const from = slotOf(EID, '07:00');
      const to = slotOf(EID, '10:00');
      const fromBefore = await carcasses(from.id);
      const toBefore = await carcasses(to.id);
      const load = await journey.load(kitchen.id, EID);

      const res = await reschedule(jobId, {
        date: EID,
        slotId: to.id,
      }).expect(200);

      expect(res.body).toEqual(await adminJob(jobId));
      expect(res.body).toMatchObject({
        status: 'assigned',
        kitchen: { id: kitchen.id },
        dueAt: dueAtOf(EID, '10:00'),
      });
      expect(await dueDateOf(order.id)).toBe(EID);
      expect(await adminOrder(order.id)).toMatchObject({
        fulfilmentDate: EID,
        adha: { slotId: to.id, slotStart: '10:00' },
      });
      expect(await carcasses(from.id)).toBe(fromBefore - 1);
      expect(await carcasses(to.id)).toBe(toBefore + 1);
      expect(await journey.load(kitchen.id, EID)).toBe(load);
    });

    it('moves to a slot on another day: the kitchen load moves with dueDate', async () => {
      const { order, jobId } = await adhaOrder('adha-other-day', EID, '07:00');
      const from = slotOf(EID, '07:00');
      const to = slotOf(TASHREEQ_1, '08:00');
      const fromBefore = await carcasses(from.id);
      const toBefore = await carcasses(to.id);
      const loadFrom = await journey.load(kitchen.id, EID);
      const loadTo = await journey.load(kitchen.id, TASHREEQ_1);

      const res = await reschedule(jobId, {
        date: TASHREEQ_1,
        slotId: to.id,
      }).expect(200);

      expect(res.body).toEqual(await adminJob(jobId));
      expect(res.body).toMatchObject({
        status: 'assigned',
        kitchen: { id: kitchen.id },
        dueAt: dueAtOf(TASHREEQ_1, '08:00'),
      });
      expect(await dueDateOf(order.id)).toBe(TASHREEQ_1);
      expect(await adminOrder(order.id)).toMatchObject({
        fulfilmentDate: TASHREEQ_1,
        adha: { slotId: to.id, slotStart: '08:00' },
      });
      expect(await carcasses(from.id)).toBe(fromBefore - 1);
      expect(await carcasses(to.id)).toBe(toBefore + 1);
      expect(await journey.load(kitchen.id, EID)).toBe(loadFrom - 1);
      expect(await journey.load(kitchen.id, TASHREEQ_1)).toBe(loadTo + 1);
    });

    it('lists the season days with their slots, and an available slot from it passes', async () => {
      const { order, jobId } = await adhaOrder('adha-days', EID, '07:00');
      const res = await http()
        .get(`/v1/admin/cooking-jobs/${jobId}/reschedule-days`)
        .set(...as(admin))
        .expect(200);
      const items = (
        res.body as {
          items: {
            date: string;
            isAvailable: boolean;
            slots: { id: string; start: string; isAvailable: boolean }[] | null;
          }[];
        }
      ).items;
      const next = items.find((day) => day.date === TASHREEQ_1);
      expect(next).toMatchObject({
        isAvailable: true,
        slots: [
          expect.objectContaining({
            id: slotOf(TASHREEQ_1, '08:00').id,
            start: '08:00',
          }),
        ],
      });
      const slot = items
        .flatMap((day) =>
          day.isAvailable
            ? (day.slots ?? [])
                .filter((one) => one.isAvailable)
                .map((one) => ({ date: day.date, ...one }))
            : [],
        )
        // Not its own slot, nor 13:00 (one carcass, kept for the full-slot test).
        .find(
          (one) =>
            one.id !== slotOf(EID, '07:00').id &&
            one.id !== slotOf(EID, '13:00').id,
        );
      expect(slot).toBeDefined();

      const moved = await reschedule(jobId, {
        date: slot?.date,
        slotId: slot?.id,
      }).expect(200);

      expect(moved.body).toEqual(await adminJob(jobId));
      expect(moved.body).toMatchObject({
        dueAt: dueAtOf(slot?.date ?? '', slot?.start ?? ''),
      });
      expect(await adminOrder(order.id)).toMatchObject({
        adha: { slotId: slot?.id },
      });
    });

    it('keeps a season day without cooking off the list and refuses it with ADHA_COOKING_NOT_ALLOWED, as checkout (QA F-1)', async () => {
      const { order, jobId } = await adhaOrder('adha-no-cook', EID, '07:00');
      const res = await http()
        .get(`/v1/admin/cooking-jobs/${jobId}/reschedule-days`)
        .set(...as(admin))
        .expect(200);
      expect(
        (res.body as { items: { date: string }[] }).items.find(
          (one) => one.date === TASHREEQ_2,
        ),
      ).toMatchObject({ isAvailable: false, reason: 'COOKING_NOT_ALLOWED' });
      const job = await adminJob(jobId);
      const bookings = await carcasses(slotOf(EID, '07:00').id);

      const moved = await reschedule(jobId, {
        date: TASHREEQ_2,
        slotId: slotOf(TASHREEQ_2, '08:00').id,
      }).expect(422);

      expect(moved.body).toMatchObject({
        code: 'ADHA_COOKING_NOT_ALLOWED',
        details: { date: TASHREEQ_2, lineIds: [order.items[0]?.id] },
      });
      expect(await adminJob(jobId)).toEqual(job);
      expect(await carcasses(slotOf(EID, '07:00').id)).toBe(bookings);
      expect(await carcasses(slotOf(TASHREEQ_2, '08:00').id)).toBe(0);
    });

    it('refuses a full slot with DAY_FULL, changing neither the job, the slots nor the load', async () => {
      const full = slotOf(EID, '13:00');
      await adhaOrder('adha-fills', EID, '13:00');
      const { order, jobId } = await adhaOrder('adha-refused', EID, '07:00');
      const from = slotOf(EID, '07:00');
      const job = await adminJob(jobId);
      const bookings = [await carcasses(from.id), await carcasses(full.id)];
      const load = await journey.load(kitchen.id, EID);

      const res = await reschedule(jobId, {
        date: EID,
        slotId: full.id,
      }).expect(409);

      expect(res.body).toMatchObject({
        code: 'DAY_FULL',
        details: { slotId: full.id },
      });
      expect(await adminJob(jobId)).toEqual(job);
      expect(await adminOrder(order.id)).toMatchObject({
        adha: { slotId: from.id },
      });
      expect([await carcasses(from.id), await carcasses(full.id)]).toEqual(
        bookings,
      );
      expect(await journey.load(kitchen.id, EID)).toBe(load);
    });

    it('asks for a slot on an Adha order (ADHA_SLOT_REQUIRED missing)', async () => {
      const { jobId } = await adhaOrder('adha-missing', EID, '07:00');
      const job = await adminJob(jobId);

      const res = await reschedule(jobId, { date: TASHREEQ_1 }).expect(422);

      expect(res.body).toMatchObject({
        code: 'ADHA_SLOT_REQUIRED',
        details: { reason: 'missing' },
      });
      expect(await adminJob(jobId)).toEqual(job);
    });

    it('refuses a slot on an ordinary cooking order (ADHA_SLOT_REQUIRED notAdhaCart)', async () => {
      const placed = await journey.confirmed({
        label: 'adha-not-adha',
        productId: cookedProductId,
        quantity: 1,
        at: zone.inside,
      });
      expect(placed.order.orderType).toBe('cooked');
      const jobId = await journey.jobId(placed.order.id);
      const job = await adminJob(jobId);

      const res = await reschedule(jobId, {
        date: TASHREEQ_1,
        slotId: slotOf(TASHREEQ_1, '08:00').id,
      }).expect(422);

      expect(res.body).toMatchObject({
        code: 'ADHA_SLOT_REQUIRED',
        details: { reason: 'notAdhaCart' },
      });
      expect(await adminJob(jobId)).toEqual(job);
    });
  });

  describe('the order’s reschedule route after the kitchen is done (§3, adha §4.4)', () => {
    const orderReschedule = (orderId: string, body: object) =>
      http()
        .post(`/v1/admin/orders/${orderId}/reschedule`)
        .set(...as(admin))
        .send(body);

    it('moves a ready order’s slot and delivery, the job staying ready with its dueAt and load', async () => {
      const { order, jobId } = await adhaOrder('adha-ready', EID, '07:00');
      await ready(order.id, jobId);
      const job = await adminJob(jobId);
      const from = slotOf(EID, '07:00');
      const to = slotOf(TASHREEQ_1, '08:00');
      const bookings = [await carcasses(from.id), await carcasses(to.id)];
      const loads = [
        await journey.load(kitchen.id, EID),
        await journey.load(kitchen.id, TASHREEQ_1),
      ];

      await orderReschedule(order.id, {
        date: TASHREEQ_1,
        slotId: to.id,
      }).expect(200);

      expect(await adminOrder(order.id)).toMatchObject({
        status: 'ready',
        fulfilmentDate: TASHREEQ_1,
        adha: { slotId: to.id },
      });
      expect([await carcasses(from.id), await carcasses(to.id)]).toEqual([
        (bookings[0] ?? 0) - 1,
        (bookings[1] ?? 0) + 1,
      ]);
      const active = await journey.prisma.shipment.findMany({
        where: { orderId: order.id, active: true },
      });
      expect(active).toHaveLength(1);
      expect(active[0]?.deliveryDate.toISOString().slice(0, 10)).toBe(
        TASHREEQ_1,
      );
      expect(await adminJob(jobId)).toEqual(job);
      expect(job).toMatchObject({
        status: 'ready',
        dueAt: dueAtOf(EID, '07:00'),
      });
      expect([
        await journey.load(kitchen.id, EID),
        await journey.load(kitchen.id, TASHREEQ_1),
      ]).toEqual(loads);
    });

    it('moves a failed delivery’s slot, the job staying picked up with its dueAt and load', async () => {
      const { order, jobId } = await adhaOrder('adha-failed', EID, '07:00');
      await ready(order.id, jobId);
      const shipment = await journey.prisma.shipment.findFirstOrThrow({
        where: { orderId: order.id, active: true },
      });
      await http()
        .post(`/v1/admin/shipments/${shipment.id}/assign`)
        .set(...as(admin))
        .send({ courierName: 'أبو فهد', courierPhone: '+966500000003' })
        .expect(200);
      for (const status of ['picked_up', 'in_transit', 'failed'])
        await http()
          .post(`/v1/admin/shipments/${shipment.id}/status`)
          .set(...as(admin))
          .send({ status })
          .expect(200);
      expect((await adminOrder(order.id)).status).toBe('delivery_failed');
      const job = await adminJob(jobId);
      expect(job).toMatchObject({
        status: 'picked_up',
        dueAt: dueAtOf(EID, '07:00'),
      });
      const from = slotOf(EID, '07:00');
      const to = slotOf(EID, '10:00');
      const bookings = [await carcasses(from.id), await carcasses(to.id)];
      const load = await journey.load(kitchen.id, EID);

      await orderReschedule(order.id, { date: EID, slotId: to.id }).expect(200);

      expect(await adminOrder(order.id)).toMatchObject({
        fulfilmentDate: EID,
        adha: { slotId: to.id, slotStart: '10:00' },
      });
      expect([await carcasses(from.id), await carcasses(to.id)]).toEqual([
        (bookings[0] ?? 0) - 1,
        (bookings[1] ?? 0) + 1,
      ]);
      expect(await adminJob(jobId)).toEqual(job);
      expect(await journey.load(kitchen.id, EID)).toBe(load);
    });
  });
});
