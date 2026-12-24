import { randomUUID } from 'node:crypto';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { UsersService } from '@modules/users';
import { CookingJourney, type TestZone } from './support/cooking-journey';
import type { TestUser } from './support/vendor-journey';

type AdminJob = {
  id: string;
  orderId: string;
  orderNumber: string;
  status: string;
  quantity: number;
  servings: number;
  kitchen: { id: string; name: { ar: string; en: string } } | null;
  zone: { id: string } | null;
  dueAt: string;
  assignBy: string;
  assignedBy: string | null;
  timestamps: Record<string, string | null>;
  lateMinutes: number | null;
};
type Summary = {
  days: { date: string; count: number }[];
  date: string;
  kpis: Record<string, number>;
  noKitchen: { count: number; assignBy: string | null };
};
type Candidate = {
  kitchenId: string;
  status: string;
  remaining: number;
  servesZone: boolean;
  cooksDishes: boolean;
  distanceKm: number | null;
  available: boolean;
};

const codeOf = (body: unknown) => (body as ErrorResponseBody).code;

/** The Riyadh day `days` after `date` (`yyyy-MM-dd`). */
function addDays(date: string, days: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

/**
 * Cooking jobs on the admin side (KIT-API-2, contract kitchens.md §3, §3.1, §5.5, §5.7,
 * §7, §8, §10): auto-assignment at confirmation (nearest candidate, the next when full,
 * `unassigned` and the alert when none fits), assignment by hand and its errors, two
 * parallel assigns that cannot oversell, a cancel freeing the day load, the job's own
 * reschedule route (§5.7: the move, another kitchen or DAY_FULL on a full day (D10), over capacity from meat_sent, a race), the checkout days and DAY_FULL, the `kitchens` area and the flag off. Writes
 * the `kitchens` flag and other settings, so it runs in the serial phase.
 */
describe('Cooking jobs (e2e)', () => {
  let journey: CookingJourney;
  let admin: TestUser;
  let dishId: string;
  let productId: string;

  beforeAll(async () => {
    journey = await CookingJourney.start(18);
    admin = journey.admin;
    dishId = await journey.dish(4, 9_000);
    // A cooked product is offered only while an active kitchen cooks its dish: this one
    // serves no zone, so it is never a candidate.
    await journey.kitchen({
      at: { latitude: 24.7, longitude: 46.7 },
      capacity: 500,
      zoneIds: [],
      dishIds: [dishId],
    });
    productId = await journey.cookedProduct(dishId, 18_000);
  });

  afterAll(async () => {
    if (journey !== undefined) await journey.close();
  });

  const http = () => journey.http;
  const as = (user: TestUser) => journey.bearer(user);
  const adminJob = async (id: string): Promise<AdminJob> =>
    (
      await http()
        .get(`/v1/admin/cooking-jobs/${id}`)
        .set(...as(admin))
        .expect(200)
    ).body as AdminJob;
  const assign = (jobId: string, kitchenId: string) =>
    http()
      .post(`/v1/admin/cooking-jobs/${jobId}/assign`)
      .set(...as(admin))
      .send({ kitchenId });
  const attention = async (): Promise<number> =>
    (
      (
        await http()
          .get('/v1/admin/dashboard/overview')
          .set(...as(admin))
          .expect(200)
      ).body as { attention: { cookingJobsWithoutKitchen: number } }
    ).attention.cookingJobsWithoutKitchen;
  const summary = async (date: string): Promise<Summary> =>
    (
      await http()
        .get('/v1/admin/cooking-jobs/summary')
        .query({ date, from: date, to: date })
        .set(...as(admin))
        .expect(200)
    ).body as Summary;
  const cancel = (orderId: string) =>
    http()
      .post(`/v1/admin/orders/${orderId}/cancel`)
      .set(...as(admin))
      .send({ reason: 'طلب العميل بالهاتف', refundTo: 'wallet' });

  /** A zone whose only kitchens are the ones the test makes. */
  const scene = (): Promise<TestZone> => journey.zone();

  describe('auto-assignment at confirmation (§3.1)', () => {
    it('picks the nearest candidate, the next when it is full, and leaves the job unassigned with the alert when none fits', async () => {
      const zone = await scene();
      const { latitude, longitude } = zone.inside;
      // Paused, and not cooking the dish: both nearer than any candidate, never picked.
      const paused = await journey.kitchen({
        at: zone.inside,
        capacity: 50,
        zoneIds: [zone.id],
        dishIds: [dishId],
        status: 'paused',
      });
      const noDish = await journey.kitchen({
        at: { latitude: latitude + 0.001, longitude },
        capacity: 50,
        zoneIds: [zone.id],
        dishIds: [],
      });
      const near = await journey.kitchen({
        at: { latitude: latitude + 0.01, longitude: longitude + 0.01 },
        capacity: 2,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const far = await journey.kitchen({
        at: { latitude: latitude + 0.09, longitude: longitude + 0.09 },
        capacity: 10,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });

      const first = await journey.confirmed({
        label: 'auto-near',
        productId,
        quantity: 2,
        at: zone.inside,
      });
      const date = first.order.fulfilmentDate;
      const firstJob = await adminJob(await journey.jobId(first.order.id));
      expect(firstJob).toMatchObject({
        orderId: first.order.id,
        orderNumber: first.order.number,
        status: 'assigned',
        orderType: 'cooked',
        quantity: 2,
        servings: 8,
        kitchen: { id: near.id, name: { ar: near.nameAr, en: near.nameEn } },
        zone: { id: zone.id },
        assignedBy: 'auto',
        dueAt: await journey.dueAt(date),
        lateMinutes: null,
      });
      expect(firstJob.timestamps.assignedAt).not.toBeNull();
      expect(await journey.load(near.id, date)).toBe(2);

      const second = await journey.confirmed({
        label: 'auto-next',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      expect(second.order.fulfilmentDate).toBe(date);
      expect(
        await adminJob(await journey.jobId(second.order.id)),
      ).toMatchObject({
        status: 'assigned',
        kitchen: { id: far.id },
        assignedBy: 'auto',
      });
      expect(await journey.load(near.id, date)).toBe(2);
      expect(await journey.load(far.id, date)).toBe(1);

      // Placed while the far kitchen has room (9 left), confirmed after another order
      // took one more: the job no longer fits anywhere.
      const third = await journey.place({
        label: 'auto-none',
        productId,
        quantity: 9,
        at: zone.inside,
      });
      expect(third.order.fulfilmentDate).toBe(date);
      await journey.book(far.id, date, 2);
      const alertBefore = await attention();
      const summaryBefore = await summary(date);
      await journey.accept(third.order.id).expect(200);
      const thirdJob = await adminJob(await journey.jobId(third.order.id));
      expect(thirdJob).toMatchObject({
        status: 'unassigned',
        kitchen: null,
        assignedBy: null,
        quantity: 9,
      });
      expect(thirdJob.timestamps.assignedAt).toBeNull();
      expect(await journey.load(far.id, date)).toBe(2);
      expect(await attention()).toBe(alertBefore + 1);
      const summaryAfter = await summary(date);
      expect(summaryAfter.noKitchen.count).toBe(
        summaryBefore.noKitchen.count + 1,
      );
      expect(summaryAfter.kpis.unassigned).toBe(
        summaryBefore.kpis.unassigned + 1,
      );
      expect(summaryAfter.days).toEqual([
        {
          date,
          count: (summaryBefore.days[0]?.count ?? 0) + 1,
        },
      ]);
      expect(summaryAfter.noKitchen.assignBy).not.toBeNull();
      expect(
        Date.parse(summaryAfter.noKitchen.assignBy ?? ''),
      ).toBeLessThanOrEqual(Date.parse(thirdJob.assignBy));

      // The candidates: available ones first, then by distance; the paused one listed.
      const candidates = (
        (
          await http()
            .get(`/v1/admin/cooking-jobs/${thirdJob.id}/candidates`)
            .set(...as(admin))
            .expect(200)
        ).body as { items: Candidate[] }
      ).items;
      const mine = candidates.filter((item) =>
        [near.id, far.id].includes(item.kitchenId),
      );
      expect(mine).toEqual([
        expect.objectContaining({
          kitchenId: near.id,
          remaining: 0,
          servesZone: true,
          cooksDishes: true,
          available: false,
        }),
        expect.objectContaining({
          kitchenId: far.id,
          remaining: 8,
          servesZone: true,
          cooksDishes: true,
          available: false,
        }),
      ]);
      expect(
        candidates.find((item) => item.kitchenId === paused.id),
      ).toMatchObject({ status: 'paused', servesZone: true, available: false });
      expect(
        candidates.find((item) => item.kitchenId === noDish.id),
      ).toMatchObject({ cooksDishes: false, available: false });
    });

    it('keeps a job’s dueAt and assignBy as the contract computes them', async () => {
      const zone = await scene();
      await journey.kitchen({
        at: zone.inside,
        capacity: 10,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.confirmed({
        label: 'auto-due',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const job = await adminJob(await journey.jobId(placed.order.id));
      const row = await journey.prisma.operationsSettings.findFirstOrThrow({
        where: { singleton: true },
        select: { cookingAssignLeadMinutes: true },
      });
      const dueAt = await journey.dueAt(placed.order.fulfilmentDate);
      expect(job.dueAt).toBe(dueAt);
      expect(job.assignBy).toBe(
        new Date(
          Date.parse(dueAt) - row.cookingAssignLeadMinutes * 60_000,
        ).toISOString(),
      );
      const saved = await journey.job(placed.order.id);
      expect(saved?.dueDate.toISOString().slice(0, 10)).toBe(
        placed.order.fulfilmentDate,
      );
    });

    it('creates no job before confirmation', async () => {
      const zone = await scene();
      await journey.kitchen({
        at: zone.inside,
        capacity: 10,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.place({
        label: 'auto-unconfirmed',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      expect(placed.order.status).toBe('new');
      expect(await journey.job(placed.order.id)).toBeNull();
      expect(placed.order.cookingJob).toBeNull();
    });
  });

  describe('assigning by hand (§5.7)', () => {
    it('stamps a late assignment’s meat at the order’s move to preparing (QA KIT-2)', async () => {
      const zone = await scene();
      const full = await journey.kitchen({
        at: zone.inside,
        capacity: 1,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.place({
        label: 'late-assign',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      await journey.book(full.id, placed.order.fulfilmentDate, 1);
      await journey.accept(placed.order.id).expect(200);
      const jobId = await journey.jobId(placed.order.id);
      expect(await adminJob(jobId)).toMatchObject({ status: 'unassigned' });
      await http()
        .post(`/v1/admin/orders/${placed.order.id}/start-preparing`)
        .set(...as(admin))
        .send({})
        .expect(200);
      const preparing = await journey.prisma.orderStatusHistory.findFirst({
        where: { orderId: placed.order.id, toStatus: 'preparing' },
        select: { createdAt: true },
      });
      const good = await journey.kitchen({
        at: zone.inside,
        capacity: 5,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });

      const assigned = await assign(jobId, good.id).expect(200);

      expect(assigned.body).toMatchObject({
        status: 'meat_preparing',
        timestamps: { meatPreparingAt: preparing?.createdAt.toISOString() },
      });
      expect(assigned.body).toEqual(await adminJob(jobId));
    });

    it('refuses a paused kitchen, another zone, a missing dish, a full day and an unknown kitchen, then assigns', async () => {
      const zone = await scene();
      const other = await scene();
      const small = await journey.kitchen({
        at: zone.inside,
        capacity: 2,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      // Placed while the small kitchen has room; another order takes one before confirming.
      const placed = await journey.place({
        label: 'assign-errors',
        productId,
        quantity: 2,
        at: zone.inside,
      });
      const date = placed.order.fulfilmentDate;
      await journey.book(small.id, date, 1);
      await journey.accept(placed.order.id).expect(200);
      const jobId = await journey.jobId(placed.order.id);
      expect(await adminJob(jobId)).toMatchObject({ status: 'unassigned' });

      const paused = await journey.kitchen({
        at: zone.inside,
        capacity: 10,
        zoneIds: [zone.id],
        dishIds: [dishId],
        status: 'paused',
      });
      const elsewhere = await journey.kitchen({
        at: zone.inside,
        capacity: 10,
        zoneIds: [other.id],
        dishIds: [dishId],
      });
      const noDish = await journey.kitchen({
        at: zone.inside,
        capacity: 10,
        zoneIds: [zone.id],
        dishIds: [],
      });

      const pausedRes = await assign(jobId, paused.id).expect(409);
      expect(codeOf(pausedRes.body)).toBe('KITCHEN_PAUSED');
      const zoneRes = await assign(jobId, elsewhere.id).expect(422);
      expect(codeOf(zoneRes.body)).toBe('KITCHEN_ZONE_NOT_SERVED');
      const dishRes = await assign(jobId, noDish.id).expect(422);
      expect(dishRes.body).toMatchObject({
        code: 'KITCHEN_DISH_NOT_COOKED',
        details: { dishIds: [dishId] },
      });
      const fullRes = await assign(jobId, small.id).expect(409);
      expect(fullRes.body).toMatchObject({
        code: 'KITCHEN_FULL',
        details: { date, remaining: 1 },
      });
      const unknown = await assign(jobId, randomUUID()).expect(404);
      expect(codeOf(unknown.body)).toBe('NOT_FOUND');
      const unknownJob = await assign(randomUUID(), small.id).expect(404);
      expect(codeOf(unknownJob.body)).toBe('NOT_FOUND');
      const invalid = await http()
        .post(`/v1/admin/cooking-jobs/${jobId}/assign`)
        .set(...as(admin))
        .send({ kitchenId: 'not-a-uuid' })
        .expect(400);
      expect(codeOf(invalid.body)).toBe('VALIDATION_FAILED');
      expect(await adminJob(jobId)).toMatchObject({
        status: 'unassigned',
        kitchen: null,
      });
      for (const kitchen of [paused, elsewhere, noDish]) {
        expect(await journey.load(kitchen.id, date)).toBe(0);
      }
      expect(await journey.load(small.id, date)).toBe(1);

      const good = await journey.kitchen({
        at: zone.inside,
        capacity: 5,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const assigned = await assign(jobId, good.id).expect(200);
      expect(assigned.body).toMatchObject({
        status: 'assigned',
        assignedBy: 'admin',
        kitchen: { id: good.id },
      });
      expect(assigned.body).toEqual(await adminJob(jobId));
      expect(await journey.load(good.id, date)).toBe(2);
      const audited = await journey.prisma.auditLog.findMany({
        where: { entityId: jobId },
        select: { action: true, entity: true },
      });
      expect(audited).toContainEqual({
        action: 'kitchens.job.assigned',
        entity: 'cooking_job',
      });

      // Reassigning moves the load.
      const another = await journey.kitchen({
        at: zone.inside,
        capacity: 5,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const moved = await assign(jobId, another.id).expect(200);
      expect(moved.body).toMatchObject({
        status: 'assigned',
        kitchen: { id: another.id },
      });
      expect(moved.body).toEqual(await adminJob(jobId));
      expect(await journey.load(good.id, date)).toBe(0);
      expect(await journey.load(another.id, date)).toBe(2);
    });

    it('lets one of two parallel assigns to a kitchen with room for one win; the other gets KITCHEN_FULL', async () => {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 2,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const first = await journey.place({
        label: 'race-a',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const second = await journey.place({
        label: 'race-b',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const date = first.order.fulfilmentDate;
      expect(second.order.fulfilmentDate).toBe(date);
      // Both confirmed while the kitchen is paused: both unassigned.
      await journey.prisma.kitchen.update({
        where: { id: kitchen.id },
        data: { status: 'paused' },
      });
      await journey.accept(first.order.id).expect(200);
      await journey.accept(second.order.id).expect(200);
      const jobIds = [
        await journey.jobId(first.order.id),
        await journey.jobId(second.order.id),
      ];
      // Active again, with room for one.
      await journey.prisma.kitchen.update({
        where: { id: kitchen.id },
        data: { status: 'active' },
      });
      await journey.book(kitchen.id, date, 1);

      const answers = await Promise.all(
        jobIds.map((id) => assign(id, kitchen.id)),
      );

      expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409]);
      const lost = answers.find((answer) => answer.status === 409);
      expect(lost?.body).toMatchObject({
        code: 'KITCHEN_FULL',
        details: { date, remaining: 0 },
      });
      expect(await journey.load(kitchen.id, date)).toBe(2);
      const won = answers.findIndex((answer) => answer.status === 200);
      const lostIndex = 1 - won;
      expect(await adminJob(jobIds[lostIndex] ?? '')).toMatchObject({
        status: 'unassigned',
      });

      // Cancelling the winner frees its load: the other one now fits.
      const winnerOrder = [first, second][won]?.order.id ?? '';
      await cancel(winnerOrder).expect(200);
      expect(await adminJob(jobIds[won] ?? '')).toMatchObject({
        status: 'cancelled',
      });
      expect(await journey.load(kitchen.id, date)).toBe(1);
      await assign(jobIds[lostIndex] ?? '', kitchen.id).expect(200);
      expect(await journey.load(kitchen.id, date)).toBe(2);

      // A cancelled job cannot be assigned.
      const refused = await assign(jobIds[won] ?? '', kitchen.id).expect(409);
      expect(refused.body).toMatchObject({
        code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
        details: { status: 'cancelled', action: 'assign' },
      });
    });

    it('refuses meat-sent before the meat is prepared, and an invalid driver', async () => {
      const zone = await scene();
      await journey.kitchen({
        at: zone.inside,
        capacity: 5,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.confirmed({
        label: 'meat-sent-early',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const send = (body: object) =>
        http()
          .post(`/v1/admin/cooking-jobs/${jobId}/meat-sent`)
          .set(...as(admin))
          .send(body);

      for (const body of [
        {},
        { courierName: 'ف', courierPhone: '0500000001' },
        { courierName: 'فهد', courierPhone: '12345' },
        { courierName: 'ف'.repeat(81), courierPhone: '0500000001' },
      ]) {
        const invalid = await send(body).expect(400);
        expect(codeOf(invalid.body)).toBe('VALIDATION_FAILED');
      }
      const early = await send({
        courierName: 'فهد',
        courierPhone: '0500000001',
      }).expect(409);
      expect(early.body).toMatchObject({
        code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
        details: { status: 'assigned', action: 'meat-sent' },
      });
      const unknown = await http()
        .post(`/v1/admin/cooking-jobs/${randomUUID()}/meat-sent`)
        .set(...as(admin))
        .send({ courierName: 'فهد', courierPhone: '0500000001' })
        .expect(404);
      expect(codeOf(unknown.body)).toBe('NOT_FOUND');
      expect(await adminJob(jobId)).toMatchObject({
        status: 'assigned',
        meatCourier: null,
      });
    });

    it('lists a day’s jobs by dueAt, narrowed by status and kitchen', async () => {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 5,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.confirmed({
        label: 'list',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const res = await http()
        .get('/v1/admin/cooking-jobs')
        .query({
          date: placed.order.fulfilmentDate,
          status: 'assigned',
          kitchenId: kitchen.id,
        })
        .set(...as(admin))
        .expect(200);
      expect(res.body).toEqual({
        items: [await adminJob(jobId)],
        nextCursor: null,
      });
      const none = await http()
        .get('/v1/admin/cooking-jobs')
        .query({
          date: placed.order.fulfilmentDate,
          status: 'cooking',
          kitchenId: kitchen.id,
        })
        .set(...as(admin))
        .expect(200);
      expect(none.body).toEqual({ items: [], nextCursor: null });
    });
  });

  describe('rescheduling a job (§3, §5.7)', () => {
    const reschedule = (jobId: string, date: string) =>
      http()
        .post(`/v1/admin/cooking-jobs/${jobId}/reschedule`)
        .set(...as(admin))
        .send({ date });
    /** Jazlah's orders booked on a day (`day_capacities`). */
    const ordersBooked = async (date: string): Promise<number> =>
      (
        await journey.prisma.dayCapacity.findUnique({
          where: {
            vendorId_date: {
              vendorId: journey.platformVendorId,
              date: new Date(`${date}T00:00:00Z`),
            },
          },
        })
      )?.ordersBooked ?? 0;
    const dueDateOf = async (orderId: string) =>
      (await journey.job(orderId))?.dueDate.toISOString().slice(0, 10);

    /**
     * A zone with the test's kitchen near the address and a large spare one far off, so
     * the new day always has a fitting kitchen (§5.5) while the near one is full.
     */
    async function kitchens(capacity: number) {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const far = await journey.kitchen({
        at: {
          latitude: zone.inside.latitude + 0.09,
          longitude: zone.inside.longitude + 0.09,
        },
        capacity: 500,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      return { zone, kitchen, far };
    }

    it('moves dueAt, dueDate, the load and the order’s day with its capacity, answering as the next GET, audited', async () => {
      const { zone, kitchen } = await kitchens(5);
      const placed = await journey.confirmed({
        label: 'reschedule',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const day = placed.order.fulfilmentDate;
      const next = addDays(day, 1);
      expect(await journey.load(kitchen.id, day)).toBe(1);
      const bookedDay = await ordersBooked(day);
      const bookedNext = await ordersBooked(next);

      const res = await reschedule(jobId, next).expect(200);

      expect(res.body).toEqual(await adminJob(jobId));
      expect(res.body).toMatchObject({
        status: 'assigned',
        kitchen: { id: kitchen.id },
        dueAt: await journey.dueAt(next),
      });
      expect(await dueDateOf(placed.order.id)).toBe(next);
      expect(await journey.load(kitchen.id, day)).toBe(0);
      expect(await journey.load(kitchen.id, next)).toBe(1);
      const order = await http()
        .get(`/v1/admin/orders/${placed.order.id}`)
        .set(...as(admin))
        .expect(200);
      expect(order.body).toMatchObject({ fulfilmentDate: next });
      expect(await ordersBooked(day)).toBe(bookedDay - 1);
      expect(await ordersBooked(next)).toBe(bookedNext + 1);
      const audited = await journey.prisma.auditLog.findMany({
        where: { entityId: jobId, action: 'kitchens.job.rescheduled' },
        select: { action: true, entity: true },
      });
      expect(audited).toEqual([
        { action: 'kitchens.job.rescheduled', entity: 'cooking_job' },
      ]);
    });

    it('moves the job and its load to another fitting kitchen when its own is full on the new day (D10)', async () => {
      const { zone, kitchen, far } = await kitchens(1);
      const placed = await journey.confirmed({
        label: 'reschedule-full',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const day = placed.order.fulfilmentDate;
      const next = addDays(day, 1);
      await journey.book(kitchen.id, next, 1);

      const res = await reschedule(jobId, next).expect(200);

      expect(res.body).toEqual(await adminJob(jobId));
      expect(res.body).toMatchObject({
        status: 'assigned',
        kitchen: { id: far.id },
        assignedBy: 'auto',
        dueAt: await journey.dueAt(next),
      });
      expect(await dueDateOf(placed.order.id)).toBe(next);
      expect(await journey.load(kitchen.id, day)).toBe(0);
      expect(await journey.load(kitchen.id, next)).toBe(1);
      expect(await journey.load(far.id, next)).toBe(1);
      const audited = await journey.prisma.auditLog.findMany({
        where: { entityId: jobId, action: 'kitchens.job.reassigned' },
        select: { metadata: true },
      });
      expect(audited).toEqual([
        {
          metadata: expect.objectContaining({
            kitchenId: far.id,
            fromKitchenId: kitchen.id,
            assignedBy: 'auto',
          }) as unknown,
        },
      ]);
      // The timeline: the reschedule, then the kitchen it moved the job to, in English (QA K-4).
      const order = await http()
        .get(`/v1/admin/orders/${placed.order.id}`)
        .set(...as(admin))
        .expect(200);
      const lines = (
        order.body as { timeline: { kind: string; labelEn: string }[] }
      ).timeline.filter((entry) => entry.kind.startsWith('cooking_'));
      expect(lines.map((entry) => [entry.kind, entry.labelEn])).toEqual([
        ['cooking_assigned', `Cooking assigned to ${kitchen.nameEn}`],
        [
          'cooking_rescheduled',
          expect.stringMatching(/^Cooking rescheduled to /),
        ],
        ['cooking_assigned', `Cooking assigned to ${far.nameEn}`],
      ]);
    });

    it('answers DAY_FULL and changes nothing when no kitchen fits the new day (D10)', async () => {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 1,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.confirmed({
        label: 'reschedule-none',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const day = placed.order.fulfilmentDate;
      const next = addDays(day, 1);
      await journey.book(kitchen.id, next, 1);
      const before = await adminJob(jobId);
      const bookedDay = await ordersBooked(day);
      const bookedNext = await ordersBooked(next);

      const res = await reschedule(jobId, next).expect(409);

      expect(codeOf(res.body)).toBe('DAY_FULL');
      expect(await adminJob(jobId)).toEqual(before);
      expect(await dueDateOf(placed.order.id)).toBe(day);
      expect(await journey.load(kitchen.id, day)).toBe(1);
      expect(await journey.load(kitchen.id, next)).toBe(1);
      expect(await ordersBooked(day)).toBe(bookedDay);
      expect(await ordersBooked(next)).toBe(bookedNext);
      const order = await http()
        .get(`/v1/admin/orders/${placed.order.id}`)
        .set(...as(admin))
        .expect(200);
      expect(order.body).toMatchObject({ fulfilmentDate: day });
    });

    it('keeps the kitchen from meat_sent on, booking the new day over capacity', async () => {
      const { zone, kitchen } = await kitchens(1);
      const placed = await journey.confirmed({
        label: 'reschedule-meat-sent',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const day = placed.order.fulfilmentDate;
      const next = addDays(day, 1);
      await http()
        .post(`/v1/admin/orders/${placed.order.id}/start-preparing`)
        .set(...as(admin))
        .send({})
        .expect(200);
      await http()
        .post(`/v1/admin/cooking-jobs/${jobId}/meat-sent`)
        .set(...as(admin))
        .send({ courierName: 'فهد', courierPhone: '0500000001' })
        .expect(200);
      await journey.book(kitchen.id, next, 1);

      const res = await reschedule(jobId, next).expect(200);

      expect(res.body).toEqual(await adminJob(jobId));
      expect(res.body).toMatchObject({
        status: 'meat_sent',
        kitchen: { id: kitchen.id },
        dueAt: await journey.dueAt(next),
      });
      expect(await journey.load(kitchen.id, day)).toBe(0);
      expect(await journey.load(kitchen.id, next)).toBe(2);
    });

    it('never books past capacity when two reschedules race for a day with room for one: the loser is DAY_FULL, unchanged', async () => {
      // The zone's only kitchen, so the loser has nowhere else to go.
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 2,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const first = await journey.confirmed({
        label: 'reschedule-race-a',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const second = await journey.confirmed({
        label: 'reschedule-race-b',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const day = first.order.fulfilmentDate;
      expect(second.order.fulfilmentDate).toBe(day);
      const jobIds = [
        await journey.jobId(first.order.id),
        await journey.jobId(second.order.id),
      ];
      expect(await journey.load(kitchen.id, day)).toBe(2);
      const next = addDays(day, 1);
      await journey.book(kitchen.id, next, 1);

      const answers = await Promise.all(
        jobIds.map((id) => reschedule(id, next)),
      );

      expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409]);
      const lost = answers.findIndex((answer) => answer.status === 409);
      expect(codeOf(answers[lost]?.body)).toBe('DAY_FULL');
      const jobs = await Promise.all(jobIds.map((id) => adminJob(id)));
      expect(jobs.map((job) => [job.status, job.kitchen?.id])).toEqual([
        ['assigned', kitchen.id],
        ['assigned', kitchen.id],
      ]);
      const loser = [first, second][lost];
      expect(await dueDateOf(loser?.order.id ?? '')).toBe(day);
      expect(await journey.load(kitchen.id, next)).toBe(2);
      expect(await journey.load(kitchen.id, day)).toBe(1);
    });

    type Day = { date: string; isAvailable: boolean; reason: string | null };
    const days = (jobId: string, user: TestUser = admin) =>
      http()
        .get(`/v1/admin/cooking-jobs/${jobId}/reschedule-days`)
        .set(...as(user));
    const daysOf = async (jobId: string): Promise<Day[]> =>
      ((await days(jobId).expect(200)).body as { items: Day[] }).items;

    it('lists the days POST accepts: the first available one passes', async () => {
      const { zone } = await kitchens(5);
      const placed = await journey.confirmed({
        label: 'reschedule-days',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const first = (await daysOf(jobId)).find((day) => day.isAvailable);
      expect(first).toBeDefined();

      const res = await reschedule(jobId, first?.date ?? '').expect(200);

      expect(res.body).toEqual(await adminJob(jobId));
      expect(await dueDateOf(placed.order.id)).toBe(first?.date);
    });

    it('shows a day no kitchen fits as FULL, and POST to it answers DAY_FULL, the job unchanged', async () => {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 2,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.confirmed({
        label: 'reschedule-days-full',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const next = addDays(placed.order.fulfilmentDate, 1);
      await journey.book(kitchen.id, next, 2);
      const before = await adminJob(jobId);

      expect(
        (await daysOf(jobId)).find((day) => day.date === next),
      ).toMatchObject({ isAvailable: false, reason: 'FULL' });
      const res = await reschedule(jobId, next).expect(409);

      expect(codeOf(res.body)).toBe('DAY_FULL');
      expect(await adminJob(jobId)).toEqual(before);
      expect(await journey.load(kitchen.id, next)).toBe(2);
    });

    it('leaves the kitchen out of the days from meat_sent on: its full day stays open', async () => {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 1,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.confirmed({
        label: 'reschedule-days-meat-sent',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      await http()
        .post(`/v1/admin/orders/${placed.order.id}/start-preparing`)
        .set(...as(admin))
        .send({})
        .expect(200);
      await http()
        .post(`/v1/admin/cooking-jobs/${jobId}/meat-sent`)
        .set(...as(admin))
        .send({ courierName: 'فهد', courierPhone: '0500000001' })
        .expect(200);
      const next = addDays(placed.order.fulfilmentDate, 1);
      await journey.book(kitchen.id, next, 1);

      expect(
        (await daysOf(jobId)).find((day) => day.date === next),
      ).toMatchObject({ isAvailable: true, reason: null });
      await reschedule(jobId, next).expect(200);
      expect(await adminJob(jobId)).toMatchObject({
        status: 'meat_sent',
        kitchen: { id: kitchen.id },
      });
    });

    it('refuses a cancelled job, a day the cut-off refuses, a malformed date and an unknown job, the job unchanged', async () => {
      const { zone } = await kitchens(5);
      const placed = await journey.confirmed({
        label: 'reschedule-refused',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const before = await adminJob(jobId);
      // One lead day on the cooked cut-off (CookingJourney): today is refused.
      const today = new Date(Date.now() + 3 * 60 * 60_000)
        .toISOString()
        .slice(0, 10);

      const early = await reschedule(jobId, today).expect(409);
      expect(codeOf(early.body)).toBe('DAY_NOT_AVAILABLE');
      const malformed = await reschedule(jobId, '2026-13-40').expect(400);
      expect(codeOf(malformed.body)).toBe('VALIDATION_FAILED');
      const unknown = await reschedule(
        randomUUID(),
        addDays(placed.order.fulfilmentDate, 1),
      ).expect(404);
      expect(codeOf(unknown.body)).toBe('NOT_FOUND');
      const unknownDays = await days(randomUUID()).expect(404);
      expect(codeOf(unknownDays.body)).toBe('NOT_FOUND');
      expect(await adminJob(jobId)).toEqual(before);

      await cancel(placed.order.id).expect(200);
      const cancelled = await reschedule(
        jobId,
        addDays(placed.order.fulfilmentDate, 1),
      ).expect(409);
      expect(cancelled.body).toMatchObject({
        code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
        details: { status: 'cancelled', action: 'reschedule' },
      });
      const cancelledDays = await days(jobId).expect(409);
      expect(cancelledDays.body).toMatchObject({
        code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
        details: { status: 'cancelled' },
      });
    });
  });

  describe('order changes move the job (§3)', () => {
    it('cancels the job with its order and frees the day load', async () => {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 3,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.confirmed({
        label: 'cancel-frees',
        productId,
        quantity: 3,
        at: zone.inside,
      });
      const jobId = await journey.jobId(placed.order.id);
      const date = placed.order.fulfilmentDate;
      expect(await journey.load(kitchen.id, date)).toBe(3);

      const cancelled = await cancel(placed.order.id).expect(200);

      const job = await adminJob(jobId);
      expect(job.status).toBe('cancelled');
      expect(job.timestamps.cancelledAt).not.toBeNull();
      expect(job.lateMinutes).toBeNull();
      expect(
        (cancelled.body as { cookingJob: { job: unknown } }).cookingJob.job,
      ).toEqual(job);
      expect(await journey.load(kitchen.id, date)).toBe(0);
      const following = await journey.confirmed({
        label: 'cancel-follows',
        productId,
        quantity: 3,
        at: zone.inside,
      });
      expect(
        await adminJob(await journey.jobId(following.order.id)),
      ).toMatchObject({ status: 'assigned', kitchen: { id: kitchen.id } });
    });
  });

  describe('checkout days (§5.5, from #127)', () => {
    it('closes a day no kitchen can take, and place-order on it answers DAY_FULL', async () => {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 4,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const customer = await journey.customer('days-full');
      const date = await journey.cart(customer, productId, 2, zone.inside);
      const days = async () =>
        (
          (
            await http()
              .get('/v1/customer/checkout/days?method=delivery')
              .set(...as(customer))
              .expect(200)
          ).body as {
            items: { date: string; isAvailable: boolean; reason: string }[];
          }
        ).items.find((item) => item.date === date);
      expect(await days()).toMatchObject({ isAvailable: true });

      // Room for 1 left; the cart needs 2.
      await journey.book(kitchen.id, date, 3);

      expect(await days()).toMatchObject({
        isAvailable: false,
        reason: 'FULL',
      });
      const refused = await journey.checkout
        .place(customer, randomUUID(), { paymentMethod: 'cod' })
        .expect(409);
      expect(codeOf(refused.body)).toBe('DAY_FULL');
      expect(
        await journey.prisma.order.count({
          where: { userId: customer.userId },
        }),
      ).toBe(0);
    });
  });

  describe('access', () => {
    it('answers 401 without a token, PERMISSION_DENIED without the kitchens area, FORBIDDEN to other audiences', async () => {
      await http().get('/v1/admin/cooking-jobs').expect(401);
      await http().get('/v1/kitchen/jobs').expect(401);
      await http()
        .post(`/v1/admin/cooking-jobs/${randomUUID()}/reschedule`)
        .send({ date: '2026-12-30' })
        .expect(401);
      await http()
        .get(`/v1/admin/cooking-jobs/${randomUUID()}/reschedule-days`)
        .expect(401);

      const role = await journey.prisma.staffRole.create({
        data: {
          nameAr: `طلبات طبخ ${journey.run}`,
          nameEn: `Cooking orders ${journey.run}`,
          permissions: ['orders'],
        },
      });
      try {
        const phone = journey.vendors.phone('cooking-orders-admin');
        const user = await journey.app
          .get(UsersService)
          .grantAdminAccess(phone);
        await journey.prisma.staffMember.create({
          data: { userId: user.id, name: 'سارة', roleId: role.id },
        });
        const staff = await journey.vendors.signIn(phone, 'admin');
        for (const path of [
          '/v1/admin/cooking-jobs',
          '/v1/admin/cooking-jobs/summary',
          `/v1/admin/cooking-jobs/${randomUUID()}`,
          `/v1/admin/cooking-jobs/${randomUUID()}/reschedule-days`,
        ]) {
          const denied = await http()
            .get(path)
            .set(...as(staff))
            .expect(403);
          expect(codeOf(denied.body)).toBe('PERMISSION_DENIED');
        }
        const deniedAssign = await assign(randomUUID(), randomUUID())
          .set(...as(staff))
          .expect(403);
        expect(codeOf(deniedAssign.body)).toBe('PERMISSION_DENIED');
        const deniedReschedule = await http()
          .post(`/v1/admin/cooking-jobs/${randomUUID()}/reschedule`)
          .set(...as(staff))
          .send({ date: '2026-12-30' })
          .expect(403);
        expect(codeOf(deniedReschedule.body)).toBe('PERMISSION_DENIED');

        const customer = await journey.customer('cooking-forbidden');
        const forbidden = await http()
          .get('/v1/admin/cooking-jobs')
          .set(...as(customer))
          .expect(403);
        expect(codeOf(forbidden.body)).toBe('FORBIDDEN');
        const kitchenForbidden = await http()
          .get('/v1/kitchen/jobs')
          .set(...as(admin))
          .expect(403);
        expect(codeOf(kitchenForbidden.body)).toBe('FORBIDDEN');
      } finally {
        await journey.prisma.staffMember.deleteMany({
          where: { roleId: role.id },
        });
        await journey.prisma.staffRole.deleteMany({ where: { id: role.id } });
      }
    });
  });

  describe('flag off (§1)', () => {
    it('answers FEATURE_DISABLED on every cooking route, still makes the job at confirmation (K-7) but hides it and counts no alert', async () => {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 5,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const kitchenUser = await journey.kitchenUser(kitchen.id);
      const placed = await journey.place({
        label: 'flag-off',
        productId,
        quantity: 1,
        at: zone.inside,
      });
      const id = randomUUID();
      const driver = { courierName: 'فهد', courierPhone: '0500000001' };
      await journey.setFlags({ kitchens: false });
      try {
        const routes: [string, string, TestUser, object | undefined][] = [
          ['get', '/v1/admin/cooking-jobs', admin, undefined],
          ['get', '/v1/admin/cooking-jobs/summary', admin, undefined],
          ['get', `/v1/admin/cooking-jobs/${id}`, admin, undefined],
          ['get', `/v1/admin/cooking-jobs/${id}/candidates`, admin, undefined],
          [
            'post',
            `/v1/admin/cooking-jobs/${id}/assign`,
            admin,
            { kitchenId: kitchen.id },
          ],
          ['post', `/v1/admin/cooking-jobs/${id}/meat-sent`, admin, driver],
          [
            'post',
            `/v1/admin/cooking-jobs/${id}/reschedule`,
            admin,
            { date: addDays(placed.order.fulfilmentDate, 1) },
          ],
          [
            'get',
            `/v1/admin/cooking-jobs/${id}/reschedule-days`,
            admin,
            undefined,
          ],
          ['get', '/v1/kitchen/jobs', kitchenUser, undefined],
          ['get', '/v1/kitchen/jobs/finished', kitchenUser, undefined],
          ['get', `/v1/kitchen/jobs/${id}`, kitchenUser, undefined],
          ['post', `/v1/kitchen/jobs/${id}/received`, kitchenUser, {}],
          ['post', `/v1/kitchen/jobs/${id}/cooking`, kitchenUser, {}],
          ['post', `/v1/kitchen/jobs/${id}/start`, kitchenUser, {}],
          ['post', `/v1/kitchen/jobs/${id}/ready`, kitchenUser, {}],
          ['post', `/v1/kitchen/jobs/${id}/request-courier`, kitchenUser, {}],
        ];
        for (const [method, path, user, body] of routes) {
          const call =
            method === 'get'
              ? http()
                  .get(path)
                  .set(...as(user))
              : http()
                  .post(path)
                  .set(...as(user))
                  .send(body ?? {});
          const res = await call;
          expect([path, res.status, res.body]).toEqual([
            path,
            404,
            expect.objectContaining({
              code: 'FEATURE_DISABLED',
              details: { feature: 'kitchens' },
            }),
          ]);
        }

        const accepted = await journey.accept(placed.order.id).expect(200);
        expect(accepted.body).toMatchObject({
          status: 'confirmed',
          cookingJob: null,
        });
        expect(await journey.job(placed.order.id)).toMatchObject({
          status: 'assigned',
          kitchenId: kitchen.id,
        });
        expect(
          await journey.load(kitchen.id, placed.order.fulfilmentDate),
        ).toBe(1);
        expect(await attention()).toBe(0);
        const detail = await http()
          .get(`/v1/customer/orders/${placed.order.id}`)
          .set(...as(placed.customer))
          .expect(200);
        expect(detail.body).toMatchObject({ cookingJob: null });
      } finally {
        await journey.setFlags({ kitchens: true });
      }
    });

    it('makes the job of a card order placed with the flag on and captured while it is off (QA K-7)', async () => {
      const zone = await scene();
      const kitchen = await journey.kitchen({
        at: zone.inside,
        capacity: 5,
        zoneIds: [zone.id],
        dishIds: [dishId],
      });
      const placed = await journey.place({
        label: 'flag-off-card',
        productId,
        quantity: 1,
        at: zone.inside,
        body: { paymentMethod: 'card' },
      });
      expect(placed.order).toMatchObject({ status: 'pending_payment' });
      expect(await journey.job(placed.order.id)).toBeNull();
      await journey.setFlags({ kitchens: false });
      try {
        await journey.capture(placed.payment?.id ?? '');
        expect(
          await journey.prisma.order.findUniqueOrThrow({
            where: { id: placed.order.id },
            select: { status: true },
          }),
        ).toEqual({ status: 'confirmed' });
        expect(await journey.job(placed.order.id)).toMatchObject({
          status: 'assigned',
          kitchenId: kitchen.id,
          assignedBy: 'auto',
        });
        expect(
          await journey.load(kitchen.id, placed.order.fulfilmentDate),
        ).toBe(1);
      } finally {
        await journey.setFlags({ kitchens: true });
      }
      const detail = await http()
        .get(`/v1/admin/orders/${placed.order.id}`)
        .set(...as(admin))
        .expect(200);
      expect(detail.body).toMatchObject({
        cookingJob: { stage: 'preparing' },
      });
    });
  });
});
