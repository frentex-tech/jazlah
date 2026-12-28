import { randomUUID } from 'node:crypto';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import {
  CookingJourney,
  type PlacedCookingOrder,
  type TestKitchen,
  type TestZone,
} from './support/cooking-journey';
import type { TestUser } from './support/vendor-journey';

type Timestamps = {
  assignedAt: string | null;
  meatPreparingAt: string | null;
  meatSentAt: string | null;
  meatReceivedAt: string | null;
  cookingAt: string | null;
  readyAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
};
type AdminJob = {
  id: string;
  status: string;
  kitchen: { id: string; name: { ar: string; en: string } } | null;
  dueAt: string;
  meatCourier: { name: string; phone: string } | null;
  timestamps: Timestamps;
  lateMinutes: number | null;
};
type KitchenJob = {
  id: string;
  orderNumber: string;
  status: string;
  boardColumn: string | null;
  quantity: number;
  servings: number;
  dueAt: string;
  customerNotes: string | null;
  meatCourier: { name: string; phone: string } | null;
  courier: { name: string; phone: string } | null;
  timestamps: Timestamps;
  lateMinutes: number | null;
};
type OrderCookingJob = {
  stage: string;
  kitchenName: { ar: string; en: string } | null;
  dueAt: string;
  stages: { stage: string; at: string | null }[];
  job: AdminJob | null;
};
type OrderBody = {
  id: string;
  status: string;
  history: { from: string | null; to: string; actorType: string }[];
  timeline: {
    kind: string;
    labelEn: string;
    amountHalalas: number | null;
    actorName: string | null;
  }[];
  cookingJob: OrderCookingJob | null;
};

const codeOf = (body: unknown) => (body as ErrorResponseBody).code;
const NOTES = 'بدون بهارات حارة';
const CUSTOMER_NAME = 'عبدالله الحربي';
const DRIVER = { courierName: 'فهد', courierPhone: '0500000001' };

/** The customer stage of each job status (contract §3.2). */
const STAGE: Record<string, string> = {
  unassigned: 'preparing',
  assigned: 'preparing',
  meat_preparing: 'preparing',
  meat_sent: 'at_kitchen',
  received: 'at_kitchen',
  cooking: 'cooking',
  ready: 'ready',
  picked_up: 'on_the_way',
  cancelled: 'cancelled',
};

/** What `cookingJob` holds for `job` (§5.6): the admin's `job`, or null for the customer. */
function cookingJobOf(
  job: AdminJob,
  audience: 'customer' | 'staff',
): OrderCookingJob {
  return {
    stage: STAGE[job.status] ?? '',
    kitchenName: job.kitchen?.name ?? null,
    dueAt: job.dueAt,
    stages: [
      { stage: 'preparing', at: job.timestamps.meatPreparingAt },
      { stage: 'at_kitchen', at: job.timestamps.meatSentAt },
      { stage: 'cooking', at: job.timestamps.cookingAt },
      { stage: 'ready', at: job.timestamps.readyAt },
      { stage: 'on_the_way', at: job.timestamps.pickedUpAt },
    ],
    job: audience === 'customer' ? null : job,
  };
}

/**
 * The kitchen board and a cooking order end to end (KIT-API-2, contract kitchens.md §3,
 * §5.6, §5.8, §6, §10): meat-sent, received, cooking (and the `start` shortcut), ready
 * moving the order to `ready` as the kitchen with the shipment leaving from the kitchen,
 * mark-ready refused, request-courier, pickup and delivery; every action answering what
 * the next GET answers for the admin, the kitchen, Jazlah's vendor user and the customer
 * (whose `cookingJob.job` is always null); kitchen scoping and privacy; lateMinutes; a
 * deactivated kitchen user. Writes the `kitchens` flag and other settings, so it runs in
 * the serial phase.
 */
describe('Kitchen board (e2e)', () => {
  let journey: CookingJourney;
  let admin: TestUser;
  let vendor: TestUser;
  let dishId: string;
  let productId: string;
  let zone: TestZone;
  let kitchen: TestKitchen;
  let cook: TestUser;
  let otherCook: TestUser;

  beforeAll(async () => {
    journey = await CookingJourney.start(19);
    admin = journey.admin;
    vendor = await journey.platformVendorUser();
    dishId = await journey.dish(4, 9_000);
    zone = await journey.zone();
    kitchen = await journey.kitchen({
      at: zone.inside,
      capacity: 100,
      zoneIds: [zone.id],
      dishIds: [dishId],
    });
    const other = await journey.kitchen({
      at: { latitude: 24.7, longitude: 46.7 },
      capacity: 100,
      zoneIds: [],
      dishIds: [dishId],
    });
    cook = await journey.kitchenUser(kitchen.id);
    otherCook = await journey.kitchenUser(other.id);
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
  const kitchenJob = async (
    id: string,
    user: TestUser = cook,
  ): Promise<KitchenJob> =>
    (
      await http()
        .get(`/v1/kitchen/jobs/${id}`)
        .set(...as(user))
        .expect(200)
    ).body as KitchenJob;
  const order = async (
    audience: 'customer' | 'admin' | 'vendor',
    user: TestUser,
    id: string,
  ): Promise<OrderBody> =>
    (
      await http()
        .get(`/v1/${audience}/orders/${id}`)
        .set(...as(user))
        .expect(200)
    ).body as OrderBody;
  const kitchenAction = (id: string, action: string, user: TestUser = cook) =>
    http()
      .post(`/v1/kitchen/jobs/${id}/${action}`)
      .set(...as(user))
      .send();

  /** A kitchen action, checked against the next GET; returns the job. */
  async function step(id: string, action: string): Promise<KitchenJob> {
    const res = await kitchenAction(id, action).expect(200);
    expect(res.body).toEqual(await kitchenJob(id));
    return res.body as KitchenJob;
  }

  /** The order's `cookingJob` for the customer, the admin and Jazlah's vendor user. */
  async function expectOrderViews(placed: PlacedCookingOrder, jobId: string) {
    const job = await adminJob(jobId);
    const id = placed.order.id;
    expect((await order('customer', placed.customer, id)).cookingJob).toEqual(
      cookingJobOf(job, 'customer'),
    );
    expect((await order('admin', admin, id)).cookingJob).toEqual(
      cookingJobOf(job, 'staff'),
    );
    expect((await order('vendor', vendor, id)).cookingJob).toEqual(
      cookingJobOf(job, 'staff'),
    );
    return job;
  }

  /** A confirmed cooking order assigned to the suite's kitchen, and its job id. */
  async function assigned(label: string) {
    const placed = await journey.place({
      label,
      productId,
      quantity: 2,
      at: zone.inside,
      body: { paymentMethod: 'cod', notes: NOTES },
    });
    const accepted = await journey.accept(placed.order.id).expect(200);
    return {
      placed,
      accepted: accepted.body as OrderBody,
      jobId: await journey.jobId(placed.order.id),
    };
  }

  /** Moves an assigned job's order to preparing and the meat to the kitchen. */
  async function meatSent(orderId: string, jobId: string) {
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
  }

  it('runs a cooking order from confirmation to delivery, every answer as the next GET', async () => {
    const {
      placed,
      accepted: acceptAnswer,
      jobId,
    } = await assigned('board-flow');
    const orderId = placed.order.id;
    const date = placed.order.fulfilmentDate;
    // Placing answers no job (not confirmed yet), for the customer too.
    expect(placed.order.cookingJob).toBeNull();

    // Confirmed: the admin's accept answer carries the job as the next GET.
    const accepted = await adminJob(jobId);
    expect(acceptAnswer.cookingJob).toEqual(cookingJobOf(accepted, 'staff'));
    expect(accepted).toMatchObject({
      status: 'assigned',
      kitchen: { id: kitchen.id },
      meatCourier: null,
      lateMinutes: null,
    });
    const confirmedViews = await expectOrderViews(placed, jobId);
    expect(cookingJobOf(confirmedViews, 'customer')).toMatchObject({
      stage: 'preparing',
      kitchenName: { ar: kitchen.nameAr, en: kitchen.nameEn },
      stages: [
        { stage: 'preparing', at: null },
        { stage: 'at_kitchen', at: null },
        { stage: 'cooking', at: null },
        { stage: 'ready', at: null },
        { stage: 'on_the_way', at: null },
      ],
    });

    // The board: the job in «جديد», with the customer's note.
    const board = await http()
      .get('/v1/kitchen/jobs')
      .query({ from: date, to: date })
      .set(...as(cook))
      .expect(200);
    const listed = (board.body as { items: KitchenJob[] }).items.find(
      (item) => item.id === jobId,
    );
    expect(listed).toEqual(await kitchenJob(jobId));
    expect(listed).toMatchObject({
      orderNumber: placed.order.number,
      status: 'assigned',
      boardColumn: 'new',
      quantity: 2,
      servings: 8,
      customerNotes: NOTES,
      courier: null,
      lateMinutes: null,
    });

    // Preparing: the job follows; the admin's answer is the next GET.
    const preparing = await http()
      .post(`/v1/admin/orders/${orderId}/start-preparing`)
      .set(...as(admin))
      .send({})
      .expect(200);
    expect((preparing.body as OrderBody).cookingJob).toEqual(
      (await order('admin', admin, orderId)).cookingJob,
    );
    const prepared = await expectOrderViews(placed, jobId);
    expect(prepared.status).toBe('meat_preparing');
    expect(prepared.timestamps.meatPreparingAt).not.toBeNull();

    // Too early for the kitchen.
    const early = await kitchenAction(jobId, 'ready').expect(409);
    expect(early.body).toMatchObject({
      code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
      details: { status: 'meat_preparing', action: 'ready' },
    });

    // Meat sent with Jazlah's driver.
    const sent = await http()
      .post(`/v1/admin/cooking-jobs/${jobId}/meat-sent`)
      .set(...as(admin))
      .send(DRIVER)
      .expect(200);
    expect(sent.body).toEqual(await adminJob(jobId));
    expect(sent.body).toMatchObject({
      status: 'meat_sent',
      meatCourier: { name: 'فهد', phone: '+966500000001' },
    });
    expect(await kitchenJob(jobId)).toMatchObject({
      status: 'meat_sent',
      boardColumn: 'new',
      meatCourier: { name: 'فهد', phone: '+966500000001' },
    });
    expect((await expectOrderViews(placed, jobId)).status).toBe('meat_sent');
    const twice = await http()
      .post(`/v1/admin/cooking-jobs/${jobId}/meat-sent`)
      .set(...as(admin))
      .send(DRIVER)
      .expect(409);
    expect(twice.body).toMatchObject({
      code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
      details: { status: 'meat_sent', action: 'meat-sent' },
    });

    // Received, idempotent on replay.
    const received = await step(jobId, 'received');
    expect(received).toMatchObject({ status: 'received', boardColumn: 'new' });
    expect(received.timestamps.meatReceivedAt).not.toBeNull();
    expect(await step(jobId, 'received')).toEqual(received);
    expect(
      cookingJobOf(await expectOrderViews(placed, jobId), 'customer').stage,
    ).toBe('at_kitchen');

    // Cooking.
    const cooking = await step(jobId, 'cooking');
    expect(cooking).toMatchObject({
      status: 'cooking',
      boardColumn: 'cooking',
    });
    expect(cooking.timestamps.cookingAt).not.toBeNull();
    expect(
      cookingJobOf(await expectOrderViews(placed, jobId), 'customer').stage,
    ).toBe('cooking');
    expect(cooking.lateMinutes).toBeNull();

    // Only the kitchen moves a cooking order to ready (D-4).
    for (const [audience, user] of [
      ['admin', admin],
      ['vendor', vendor],
    ] as const) {
      const refused = await http()
        .post(`/v1/${audience}/orders/${orderId}/mark-ready`)
        .set(...as(user))
        .expect(409);
      expect(codeOf(refused.body)).toBe('ORDER_READY_BY_KITCHEN');
    }
    expect((await order('admin', admin, orderId)).status).toBe('preparing');
    expect(await journey.prisma.shipment.count({ where: { orderId } })).toBe(0);

    // Ready: the order is ready as the kitchen, and the shipment leaves from the kitchen.
    const ready = await step(jobId, 'ready');
    expect(ready).toMatchObject({ status: 'ready', boardColumn: 'ready' });
    expect(ready.timestamps.readyAt).not.toBeNull();
    // Due tomorrow at the window start, ready now: on time.
    expect(ready.lateMinutes).toBe(0);
    const readyOrder = await order('admin', admin, orderId);
    expect(readyOrder.status).toBe('ready');
    expect(readyOrder.history.at(-1)).toMatchObject({
      from: 'preparing',
      to: 'ready',
      actorType: 'kitchen',
    });
    expect(
      cookingJobOf(await expectOrderViews(placed, jobId), 'customer').stage,
    ).toBe('ready');
    const shipments = await journey.prisma.shipment.findMany({
      where: { orderId },
    });
    expect(shipments).toHaveLength(1);
    expect(shipments[0]?.pickupPoint).toEqual({
      kind: 'kitchen',
      id: kitchen.id,
      name: kitchen.nameAr,
      phone: kitchen.phone,
      latitude: kitchen.latitude,
      longitude: kitchen.longitude,
      address: kitchen.address,
    });
    expect(await step(jobId, 'ready')).toEqual(ready);

    // Asking again for a courier: no change, no second shipment.
    const again = await step(jobId, 'request-courier');
    expect(again).toEqual(ready);
    expect(await journey.prisma.shipment.count({ where: { orderId } })).toBe(1);
    const late = await http()
      .post(`/v1/admin/cooking-jobs/${jobId}/assign`)
      .set(...as(admin))
      .send({ kitchenId: kitchen.id })
      .expect(409);
    expect(late.body).toMatchObject({
      code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
      details: { status: 'ready', action: 'assign' },
    });
    const moved = await http()
      .post(`/v1/admin/cooking-jobs/${jobId}/reschedule`)
      .set(...as(admin))
      .send({
        date: new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000)
          .toISOString()
          .slice(0, 10),
      })
      .expect(409);
    expect(moved.body).toMatchObject({
      code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
      details: { status: 'ready', action: 'reschedule' },
    });

    // The courier picks the food up, then delivers it.
    const shipmentId = shipments[0]?.id ?? '';
    await http()
      .post(`/v1/admin/shipments/${shipmentId}/assign`)
      .set(...as(admin))
      .send({ courierName: 'أبو فهد', courierPhone: '+966500000003' })
      .expect(200);
    await http()
      .post(`/v1/admin/shipments/${shipmentId}/status`)
      .set(...as(admin))
      .send({ status: 'picked_up' })
      .expect(200);
    const pickedUp = await kitchenJob(jobId);
    expect(pickedUp).toMatchObject({
      status: 'picked_up',
      boardColumn: 'handed_over',
      courier: { name: 'أبو فهد', phone: '+966500000003' },
    });
    expect(pickedUp.timestamps.pickedUpAt).not.toBeNull();
    expect(
      cookingJobOf(await expectOrderViews(placed, jobId), 'customer').stage,
    ).toBe('on_the_way');
    for (const status of ['in_transit', 'delivered']) {
      await http()
        .post(`/v1/admin/shipments/${shipmentId}/status`)
        .set(...as(admin))
        .send({ status })
        .expect(200);
    }
    const delivered = await expectOrderViews(placed, jobId);
    expect(delivered.status).toBe('picked_up');
    expect(delivered.timestamps.deliveredAt).not.toBeNull();
    expect(delivered.lateMinutes).toBe(0);

    const finished = await http()
      .get('/v1/kitchen/jobs/finished')
      .set(...as(cook))
      .expect(200);
    expect(
      (finished.body as { items: KitchenJob[] }).items.find(
        (item) => item.id === jobId,
      ),
    ).toEqual(await kitchenJob(jobId));

    // The admin timeline: each cooking step once, in order, without money (§5.6).
    const fullTimeline = (await order('admin', admin, orderId)).timeline;
    const timeline = fullTimeline.filter((entry) =>
      entry.kind.startsWith('cooking_'),
    );
    expect(timeline.map((entry) => entry.kind)).toEqual([
      'cooking_assigned',
      'cooking_meat_sent',
      'cooking_received',
      'cooking_started',
      'cooking_ready',
    ]);
    expect(timeline.every((entry) => entry.amountHalalas === null)).toBe(true);
    // English lines name the kitchen in English; the driver as entered (QA K-4).
    expect(timeline.map((entry) => entry.labelEn)).toEqual([
      `Cooking assigned to ${kitchen.nameEn}`,
      `Meat sent to the kitchen with ${DRIVER.courierName}`,
      `Meat received by ${kitchen.nameEn}`,
      `Cooking started at ${kitchen.nameEn}`,
      `Cooking ready at ${kitchen.nameEn}`,
    ]);
    // The kitchen is the actor of its steps, and its user by the invited name (QA K-5).
    expect(timeline.slice(2).map((entry) => entry.actorName)).toEqual([
      kitchen.nameAr,
      kitchen.nameAr,
      kitchen.nameAr,
    ]);
    expect(
      fullTimeline.find(
        (entry) =>
          entry.kind === 'status_changed' && entry.labelEn === 'Status: Ready',
      )?.actorName,
    ).toBe('سالم');
  });

  it('starts cooking straight from meat sent, received and cooking at the same instant', async () => {
    const { placed, jobId } = await assigned('board-start');
    await meatSent(placed.order.id, jobId);

    const started = await step(jobId, 'start');

    expect(started).toMatchObject({
      status: 'cooking',
      boardColumn: 'cooking',
    });
    expect(started.timestamps.meatReceivedAt).not.toBeNull();
    expect(started.timestamps.meatReceivedAt).toBe(
      started.timestamps.cookingAt,
    );
    expect(await step(jobId, 'start')).toEqual(started);
    const refused = await kitchenAction(jobId, 'received').expect(409);
    expect(refused.body).toMatchObject({
      code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
      details: { status: 'cooking', action: 'received' },
    });
    expect((await expectOrderViews(placed, jobId)).status).toBe('cooking');
  });

  it('counts the lateness of a ready job from dueAt, in whole minutes', async () => {
    const { placed, jobId } = await assigned('board-late');
    await meatSent(placed.order.id, jobId);
    await step(jobId, 'start');
    // Due two hours ago: the kitchen is at least 120 minutes late.
    await journey.prisma.cookingJob.update({
      where: { id: jobId },
      data: { dueAt: new Date(Date.now() - 2 * 60 * 60_000) },
    });
    expect((await kitchenJob(jobId)).lateMinutes).toBeNull();

    const ready = await step(jobId, 'ready');

    const minutes = Math.max(
      0,
      Math.floor(
        (Date.parse(ready.timestamps.readyAt ?? '') - Date.parse(ready.dueAt)) /
          60_000,
      ),
    );
    expect(ready.lateMinutes).toBe(minutes);
    expect(Number.isInteger(ready.lateMinutes)).toBe(true);
    expect(ready.lateMinutes).toBeGreaterThanOrEqual(120);
    expect((await adminJob(jobId)).lateMinutes).toBe(minutes);
  });

  it('hides another kitchen’s job and an unassigned one, and never shows the customer', async () => {
    const { placed, jobId } = await assigned('board-scope');
    for (const action of [
      'received',
      'cooking',
      'start',
      'ready',
      'request-courier',
    ]) {
      const res = await kitchenAction(jobId, action, otherCook).expect(404);
      expect(codeOf(res.body)).toBe('NOT_FOUND');
    }
    const foreign = await http()
      .get(`/v1/kitchen/jobs/${jobId}`)
      .set(...as(otherCook))
      .expect(404);
    expect(codeOf(foreign.body)).toBe('NOT_FOUND');
    const theirs = await http()
      .get('/v1/kitchen/jobs')
      .query({
        from: placed.order.fulfilmentDate,
        to: placed.order.fulfilmentDate,
      })
      .set(...as(otherCook))
      .expect(200);
    expect(
      (theirs.body as { items: KitchenJob[] }).items.map((item) => item.id),
    ).not.toContain(jobId);
    expect(
      (
        await http()
          .get(`/v1/kitchen/jobs/${randomUUID()}`)
          .set(...as(cook))
      ).status,
    ).toBe(404);

    // No customer name, phone or address anywhere in the kitchen's answers.
    const answers = [
      await kitchenJob(jobId),
      (
        await http()
          .get('/v1/kitchen/jobs')
          .query({
            from: placed.order.fulfilmentDate,
            to: placed.order.fulfilmentDate,
          })
          .set(...as(cook))
          .expect(200)
      ).body,
    ];
    const phone = placed.customer.phone;
    for (const answer of answers) {
      const text = JSON.stringify(answer);
      for (const secret of [
        CUSTOMER_NAME,
        phone,
        phone.replace(/^\+966/, '0'),
        phone.replace(/^\+966/, ''),
        'البيت',
      ]) {
        expect(text).not.toContain(secret);
      }
      // The address point as a number anywhere in the answer (a substring would match a timestamp).
      expect(numbersIn(answer)).not.toEqual(
        expect.arrayContaining([zone.inside.latitude]),
      );
      expect(numbersIn(answer)).not.toEqual(
        expect.arrayContaining([zone.inside.longitude]),
      );
      for (const key of [
        '"customer"',
        '"customerName"',
        '"customerPhone"',
        '"address"',
        '"deliveryAddress"',
        '"latitude"',
        '"longitude"',
        '"location"',
      ]) {
        expect(text).not.toContain(key);
      }
    }

    // An unassigned job (confirmed while the kitchen is paused) is on no kitchen's board.
    const unassigned = await journey.place({
      label: 'board-unassigned',
      productId,
      quantity: 1,
      at: zone.inside,
    });
    await journey.prisma.kitchen.update({
      where: { id: kitchen.id },
      data: { status: 'paused' },
    });
    try {
      await journey.accept(unassigned.order.id).expect(200);
    } finally {
      await journey.prisma.kitchen.update({
        where: { id: kitchen.id },
        data: { status: 'active' },
      });
    }
    const unassignedId = await journey.jobId(unassigned.order.id);
    expect(await adminJob(unassignedId)).toMatchObject({
      status: 'unassigned',
    });
    for (const user of [cook, otherCook]) {
      await http()
        .get(`/v1/kitchen/jobs/${unassignedId}`)
        .set(...as(user))
        .expect(404);
      await kitchenAction(unassignedId, 'received', user).expect(404);
    }
    // The customer sees the stage, no kitchen and no job.
    expect(
      (await order('customer', unassigned.customer, unassigned.order.id))
        .cookingJob,
    ).toMatchObject({ stage: 'preparing', kitchenName: null, job: null });
  });

  it('gives the customer no job on every route that answers the order', async () => {
    const { placed, jobId } = await assigned('board-customer');
    const list = await http()
      .get('/v1/customer/orders')
      .set(...as(placed.customer))
      .expect(200);
    for (const item of (list.body as { items: Record<string, unknown>[] })
      .items) {
      const job = item.cookingJob as { job: unknown } | null | undefined;
      expect(job?.job ?? null).toBeNull();
    }
    const detail = await order('customer', placed.customer, placed.order.id);
    expect(detail.cookingJob).toEqual(
      cookingJobOf(await adminJob(jobId), 'customer'),
    );
    const cancelled = await http()
      .post(`/v1/customer/orders/${placed.order.id}/cancel`)
      .set(...as(placed.customer))
      .set('Idempotency-Key', randomUUID())
      .send({ reason: 'changed_mind', refundTo: 'wallet' })
      .expect(200);
    const job = await adminJob(jobId);
    expect(job.status).toBe('cancelled');
    expect((cancelled.body as OrderBody).cookingJob).toEqual(
      cookingJobOf(job, 'customer'),
    );
    expect(cancelled.body).toEqual(
      await order('customer', placed.customer, placed.order.id),
    );
    expect((await order('admin', admin, placed.order.id)).cookingJob).toEqual(
      cookingJobOf(job, 'staff'),
    );
  });

  it('refuses a deactivated kitchen user on the next request, its token still unexpired (§5.8)', async () => {
    const user = await journey.kitchenUser(kitchen.id);
    await http()
      .get('/v1/kitchen/jobs')
      .set(...as(user))
      .expect(200);
    await http()
      .patch(`/v1/admin/kitchens/${kitchen.id}/users/${user.userId}`)
      .set(...as(admin))
      .send({ isActive: false })
      .expect(200);

    const refused = await http()
      .get('/v1/kitchen/jobs')
      .set(...as(user))
      .expect(403);
    expect(refused.body).toMatchObject({ code: 'ACCOUNT_DISABLED' });
    await http()
      .get('/v1/kitchen/me')
      .set(...as(user))
      .expect(403);
    await journey.vendors.refresh(user.refreshToken).expect(401);
    await expect(
      journey.vendors.signIn(user.phone, 'kitchen'),
    ).rejects.toThrow();
  });
});

/** Every number in a JSON answer, at any depth. */
function numbersIn(value: unknown): number[] {
  if (typeof value === 'number') return [value];
  if (value === null || typeof value !== 'object') return [];
  return Object.values(value).flatMap(numbersIn);
}
