import { randomUUID } from 'node:crypto';
import { DispatchShipmentUseCase } from '@modules/delivery/application/dispatch-shipment.use-case';
import type request from 'supertest';
import { io, type Socket } from 'socket.io-client';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { OutboxStore } from '@infra/database/outbox-store';
import { InvalidatePublicCatalogUseCase } from '@modules/catalog';
import { ApplyOrderPointsUseCase } from '@modules/loyalty/application/apply-order-points.use-case';
import { ProcessOrderPointsFeedUseCase } from '@modules/loyalty/application/process-order-points-feed.use-case';
import { OutboxOrderPointsFeed } from '@modules/loyalty/infrastructure/outbox-order-points-feed';
import { SendCardRefundsUseCase } from '@modules/refunds/application/send-card-refunds.use-case';
import { UsersService } from '@modules/users';
import {
  CookingJourney,
  type Point,
  type TestKitchen,
  type TestZone,
} from '../support/cooking-journey';
import type { TestUser } from '../support/vendor-journey';

type Name = { ar: string; en: string };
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
type JobItem = {
  dish: { id: string; name: Name };
  quantity: number;
  servings: number;
  notes: string | null;
};
type Courier = { name: string; phone: string };
type AdminJob = {
  id: string;
  orderId: string;
  orderNumber: string;
  status: string;
  items: JobItem[];
  quantity: number;
  servings: number;
  kitchen: { id: string; name: Name } | null;
  zone: { id: string } | null;
  dueAt: string;
  assignBy: string;
  assignedBy: string | null;
  occasionTypeName: Name | null;
  meatCourier: Courier | null;
  timestamps: Timestamps;
  lateMinutes: number | null;
};
type KitchenJob = {
  id: string;
  orderNumber: string;
  status: string;
  boardColumn: string | null;
  items: JobItem[];
  quantity: number;
  servings: number;
  dueAt: string;
  meatCourier: Courier | null;
  courier: Courier | null;
  timestamps: Timestamps;
  lateMinutes: number | null;
};
type Board = {
  items: KitchenJob[];
  counts: { new: number; cooking: number; ready: number; handedOver: number };
};
type OrderCookingJob = {
  stage: string;
  kitchenName: Name | null;
  dueAt: string;
  stages: { stage: string; at: string | null }[];
  job: AdminJob | null;
};
type OrderItem = {
  id: string;
  productId: string;
  quantity: number;
  unitPriceHalalas: number;
  totalHalalas: number;
  cook: { id: string; name: Name } | null;
};
type OrderBody = {
  id: string;
  number: string;
  status: string;
  orderType: string;
  fulfilmentDate: string;
  subtotalHalalas: number;
  pointsDiscountHalalas: number;
  deliveryFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  items: OrderItem[];
  payment: { walletHalalas: number } | null;
  refunds: { amountHalalas: number; destination: string; status: string }[];
  refundableHalalas: number;
  history: { from: string | null; to: string; actorType: string }[];
  timeline: { kind: string; amountHalalas: number | null }[];
  cookingJob: OrderCookingJob | null;
};
type Placed = {
  customer: TestUser;
  order: OrderBody;
  payment: { id: string; amountHalalas: number } | null;
};
type CartBody = {
  orderType: string | null;
  lines: {
    id: string;
    productId: string;
    orderType: string;
    cook: { id: string; name: Name } | null;
    unitPriceHalalas: number;
    totalHalalas: number;
    isAvailable: boolean;
  }[];
  fulfilment: { date: string } | null;
  subtotalHalalas: number;
  deliveryFeeHalalas: number;
  totalHalalas: number;
  vatHalalas: number;
  issues: {
    code: string;
    lineId: string;
    oldUnitPriceHalalas: number | null;
    newUnitPriceHalalas: number | null;
  }[];
  canCheckout: boolean;
};
type Day = { date: string; isAvailable: boolean; reason: string | null };
type Shipment = {
  id: string;
  orderId: string;
  vendorId: string;
  status: string;
  codAmountHalalas: number;
};
type Candidate = {
  kitchenId: string;
  status: string;
  remaining: number;
  servesZone: boolean;
  available: boolean;
};
/** The kitchens of a case (plan "Fixtures"), all cooking Dm, Dp and Dk. */
type Scene = {
  k1: TestKitchen;
  k2: TestKitchen;
  k3: TestKitchen;
  k4: TestKitchen;
};
type Heard = { event: string; jobId: string };
type Ear = {
  heard: Heard[];
  until: (event: string, jobId: string) => Promise<void>;
};

/** D0 of the plan, a Wednesday; the default clock is D0 09:00 Riyadh. */
const D0 = '2027-03-10';
const at = (date: string, time: string) => new Date(`${date}T${time}:00+03:00`);
const DEFAULT = at(D0, '09:00');
/** The Riyadh day `days` after `date`. */
function plus(date: string, days: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}
const D1 = plus(D0, 1);
const D2 = plus(D0, 2);
const D3 = plus(D0, 3);
const D4 = plus(D0, 4);
/** `dueAt` of a job due on `date`: the window start, 16:00 Riyadh. */
const dueAtOf = (date: string) => at(date, '16:00').toISOString();

const FEE = 2_500;
const P1_PRICE = 120_000;
const DM_EXTRA = 25_000;
const P2_PRICE = 34_900;
const P4_PRICE = 18_000;
const P5_PRICE = 12_500;
const DK_EXTRA = 6_000;
const DRIVER = { courierName: 'فهد', courierPhone: '0500000001' };
const CUSTOMER_NAME = 'عبدالله الحربي';
const ASSIGNED = 'kitchen.job.assigned';
const UPDATED = 'kitchen.job.updated';
/** About 1 km of latitude. */
const KM = 0.009;
/** The seed's COD order types (`cooked` among them). */
const SEED_COD_TYPES = ['ready_meat', 'carcass', 'cooked', 'occasion', 'mixed'];

const codeOf = (body: unknown) => (body as ErrorResponseBody).code;

/**
 * The cooking and kitchen journeys of the special-services test plan (#136 SVC-QA-1,
 * docs/qa/special-services-test-plan.md, the KIT rows; contract
 * docs/contracts/v11-part3/kitchens.md). Black-box through HTTP on a fixed clock
 * (`CLOCK`), the plan's Baseline written before every case: the flags, the cooked
 * cut-off 14:00 + 0, the delivery fee 2 500, Jazlah's 40 orders a day, COD on with
 * `review` confirmation, and fresh kitchens K1 to K4 per case (the previous case's are
 * paused, so they are never a candidate). Prisma only sets and reads day loads, dish
 * costs and settings, plus the few facts no route shows (said where). Realtime rows
 * listen on the `/rt` socket. A row that builds on another replays its setup. Writes
 * the settings row: serial settings phase.
 */
describe('Cooking journeys (e2e)', () => {
  const clock = new FixedClock(DEFAULT);
  let journey: CookingJourney;
  let admin: TestUser;
  let vendorJ: TestUser;
  let dm: string;
  let dp: string;
  let dk: string;
  let z1: TestZone;
  let z2: TestZone;
  let z3: TestZone;
  let p1: string;
  let p2: string;
  let p3: string;
  let p4: string;
  let p5: string;
  const sizes = new Map<string, string>();
  let savedFeatures: Record<string, unknown> = {};
  let savedCutoffs: Record<string, Prisma.InputJsonValue> = {};
  let saved: Prisma.OperationsSettingsUpdateInput = {};
  let url = '';
  const sockets: Socket[] = [];
  const orderIds: string[] = [];
  /** The kitchens of the running case, paused after it. */
  let caseKitchens: string[] = [];
  let memo = new Map<string, Promise<unknown>>();

  beforeAll(async () => {
    journey = await CookingJourney.start(22, clock);
    admin = journey.admin;
    url = await journey.app.getUrl();
    const row = await journey.prisma.operationsSettings.findUniqueOrThrow({
      where: { singleton: true },
    });
    savedFeatures = (row.features ?? {}) as Record<string, unknown>;
    savedCutoffs = row.cutoffs as Record<string, Prisma.InputJsonValue>;
    // The fields `CookingJourney.close` does not put back.
    saved = {
      codConfirmation: row.codConfirmation,
      bookingHorizonDays: row.bookingHorizonDays,
      closedDays: row.closedDays as Prisma.InputJsonValue,
      deliveryWindowStart: row.deliveryWindowStart,
      deliveryWindowEnd: row.deliveryWindowEnd,
      cookingAssignLeadMinutes: row.cookingAssignLeadMinutes,
    };
    await writeSettings();
    vendorJ = await journey.platformVendorUser();
    dm = await journey.dish(4, 15_000);
    dp = await journey.dish(5, 12_000);
    dk = await journey.dish(6, 9_000);
    z1 = await journey.zone();
    z2 = await journey.zone();
    z3 = await journey.zone();
    // A cooked product is offered while an active kitchen cooks its dish: one stands by
    // while the products are made, then pauses.
    const standby = await journey.kitchen({
      at: { latitude: 24.7, longitude: 46.7 },
      capacity: 1,
      zoneIds: [],
      dishIds: [dm, dp, dk],
    });
    p1 = await journey.cookOptionProduct(dm, P1_PRICE, DM_EXTRA);
    p2 = await journey.cookedProduct(dp, P2_PRICE);
    p4 = await journey.cookedProduct(dm, P4_PRICE);
    p5 = await journey.cookOptionProduct(dk, P5_PRICE, DK_EXTRA);
    const v = await journey.vendors.approvedVendor('kit-v');
    p3 = await journey.catalog.published(v.owner, admin, journey.options, {
      sizes: [{ approxWeightGrams: 2_000, priceHalalas: 90_000 }],
    });
    await invalidate();
    for (const id of [p1, p2, p3, p4, p5]) {
      const res = await http().get(`/v1/public/products/${id}`).expect(200);
      sizes.set(
        id,
        (res.body as { sizes: { id: string }[] }).sizes[0]?.id ?? '',
      );
    }
    await pause([standby.id]);
  });

  beforeEach(async () => {
    clock.set(DEFAULT);
    memo = new Map();
    caseKitchens = [];
    await writeSettings();
    // Jazlah's day capacity starts empty on the plan's days.
    await journey.prisma.dayCapacity.updateMany({
      where: {
        vendorId: journey.platformVendorId,
        date: {
          gte: new Date(`${D0}T00:00:00Z`),
          lte: new Date(`${plus(D0, 20)}T00:00:00Z`),
        },
      },
      data: { ordersBooked: 0 },
    });
  });

  afterEach(async () => {
    for (const socket of sockets.splice(0)) socket.close();
    await pause(caseKitchens);
  });

  afterAll(async () => {
    if (journey === undefined) return;
    let failure: Error | undefined;
    const step = async (work: () => Promise<unknown>) => {
      try {
        await work();
      } catch (error) {
        failure ??= error instanceof Error ? error : new Error(String(error));
      }
    };
    await step(() =>
      journey.prisma.operationsSettings.update({
        where: { singleton: true },
        data: saved,
      }),
    );
    await step(
      () => journey.prisma.$executeRaw`
        DELETE FROM "outbox_events"
        WHERE "payload"->>'orderId' = ANY(${orderIds}::text[])`,
    );
    await step(() => journey.close());
    if (failure !== undefined) throw failure;
  });

  // ---------------------------------------------------------------- baseline

  /** The plan's Baseline settings; flags not named keep the suite's start. */
  function writeSettings() {
    return journey.prisma.operationsSettings.update({
      where: { singleton: true },
      data: {
        features: {
          ...savedFeatures,
          kitchens: true,
          wallet: true,
          loyalty: true,
          cancellation: true,
        },
        cutoffs: { ...savedCutoffs, cooked: { time: '14:00', leadDays: 0 } },
        codEnabled: true,
        codMaxOrderHalalas: null,
        codAllowedOrderTypes: SEED_COD_TYPES,
        codConfirmation: 'review',
        minOrderHalalas: 0,
        deliveryFeeHalalas: FEE,
        bookingHorizonDays: 14,
        defaultOrdersPerDay: 40,
        closedDays: [],
        isPaused: false,
        deliveryWindowStart: '16:00',
        deliveryWindowEnd: '22:00',
        cookingAssignLeadMinutes: 420,
      },
    });
  }

  const http = () => journey.http;
  const as = (user: TestUser) => journey.bearer(user);
  const invalidate = () =>
    journey.app.get(InvalidatePublicCatalogUseCase).execute();

  async function pause(ids: string[]) {
    await journey.prisma.kitchen.updateMany({
      where: { id: { in: ids } },
      data: { status: 'paused' },
    });
    await invalidate();
  }

  function once<T>(key: string, make: () => Promise<T>): Promise<T> {
    if (!memo.has(key)) memo.set(key, make());
    return memo.get(key) as Promise<T>;
  }

  const a1 = (): Point => z1.inside;
  const near = (km: number): Point => ({
    latitude: z1.inside.latitude + km * KM,
    longitude: z1.inside.longitude,
  });

  /** K1 to K4 of the plan (K1's capacity 5 in the D4 scene). */
  const scene = (k1Capacity = 2): Promise<Scene> =>
    once('scene', async () => {
      const kitchen = async (
        km: number,
        capacity: number,
        zoneId: string,
        status: 'active' | 'paused' = 'active',
      ) => {
        const made = await journey.kitchen({
          at: near(km),
          capacity,
          zoneIds: [zoneId],
          dishIds: [dm, dp, dk],
          status,
        });
        caseKitchens.push(made.id);
        return made;
      };
      const made = {
        k1: await kitchen(3, k1Capacity, z1.id),
        k2: await kitchen(8, 2, z1.id),
        k3: await kitchen(2, 5, z2.id),
        k4: await kitchen(1, 5, z1.id, 'paused'),
      };
      await invalidate();
      return made;
    });

  /** A user of the kitchen, signed in (one per kitchen and case). */
  const cookOf = (kitchen: TestKitchen): Promise<TestUser> =>
    once(`cook-${kitchen.id}`, () => journey.kitchenUser(kitchen.id));

  // ------------------------------------------------------------ cart, order

  const lineOf = (
    productId: string,
    quantity: number,
    cookDishId?: string,
  ) => ({
    productId,
    sizeId: sizes.get(productId),
    cuttingStyleId: journey.options.cuttingStyleId,
    packaging: 'trays',
    exclusionItemIds: [journey.options.exclusionItemId],
    quantity,
    ...(cookDishId === undefined ? {} : { cookDishId }),
  });
  type Line = ReturnType<typeof lineOf>;
  const mALine = () => lineOf(p1, 1, dm);
  const mBLine = () => lineOf(p2, 2);

  const add = (customer: TestUser, line: object) =>
    http()
      .post('/v1/customer/cart/items')
      .set(...as(customer))
      .send(line);
  const cart = async (customer: TestUser): Promise<CartBody> =>
    (
      await http()
        .get('/v1/customer/cart')
        .set(...as(customer))
        .expect(200)
    ).body as CartBody;
  const days = async (customer: TestUser, addressId?: string): Promise<Day[]> =>
    (
      (
        await http()
          .get(
            `/v1/customer/checkout/days?method=delivery${addressId === undefined ? '' : `&deliveryAddressId=${addressId}`}`,
          )
          .set(...as(customer))
          .expect(200)
      ).body as { items: Day[] }
    ).items;
  const dayOf = async (customer: TestUser, date: string) =>
    (await days(customer)).find((item) => item.date === date);

  async function address(customer: TestUser, point: Point): Promise<string> {
    const res = await http()
      .post('/v1/customer/addresses')
      .set(...as(customer))
      .send({ label: 'البيت', location: point, city: 'الرياض' })
      .expect(201);
    return (res.body as { id: string }).id;
  }

  /** Delivery to `point` on `date`; a day no kitchen fits there is DAY_FULL at once (QA K-3). */
  async function deliver(
    customer: TestUser,
    date: string,
    point = a1(),
    status = 200,
  ): Promise<unknown> {
    const res = await http()
      .patch('/v1/customer/cart/fulfilment')
      .set(...as(customer))
      .send({
        method: 'delivery',
        addressId: await address(customer, point),
        date,
      })
      .expect(status);
    return res.body;
  }

  /** A named customer whose cart holds `lines`, delivered to `point` on `date`. */
  async function cartWith(
    label: string,
    lines: Line[],
    date: string | null = D0,
    point = a1(),
    credit: { walletHalalas?: number; points?: number } = {},
  ): Promise<TestUser> {
    const customer = await journey.customer(label, credit);
    for (const line of lines) await add(customer, line).expect(200);
    if (date !== null) await deliver(customer, date, point);
    return customer;
  }

  const placeCall = (customer: TestUser, body: object, key = randomUUID()) =>
    journey.checkout.place(customer, key, body);

  async function place(customer: TestUser, body: object): Promise<Placed> {
    const res = await placeCall(customer, body).expect(201);
    const placed = res.body as Omit<Placed, 'customer'>;
    orderIds.push(placed.order.id);
    return { customer, ...placed };
  }

  const accept = (orderId: string) => journey.accept(orderId).expect(200);

  /** M-A: P1 + Dm × 1, COD, placed (status `new`; the admin accepts, D5). */
  async function mA(label: string, date = D0): Promise<Placed> {
    return place(await cartWith(label, [mALine()], date), {
      paymentMethod: 'cod',
    });
  }
  /** M-A placed and accepted by the admin. */
  async function mAConfirmed(label: string, date = D0): Promise<Placed> {
    const placed = await mA(label, date);
    await accept(placed.order.id);
    return placed;
  }
  /** M-B: P2 × 2 by mada, placed (pending payment). */
  async function mBPending(label: string, date = D0, point = a1()) {
    return place(await cartWith(label, [mBLine()], date, point), {
      paymentMethod: 'mada',
    });
  }
  const capture = (placed: Placed) => journey.capture(placed.payment?.id ?? '');
  /** M-B placed and captured (confirmed). */
  async function mB(label: string, date = D0): Promise<Placed> {
    const placed = await mBPending(label, date);
    await capture(placed);
    return placed;
  }
  /**
   * M-B confirmed while every Z1 kitchen is full: its job stays `unassigned`; the loads
   * go back unless `keepFull` (then the job has no candidate, and the alert counts it).
   */
  async function unassignedMB(label: string, date = D0, keepFull = false) {
    const s = await scene();
    const placed = await mBPending(label, date);
    const k1 = await journey.load(s.k1.id, date);
    const k2 = await journey.load(s.k2.id, date);
    await journey.book(s.k1.id, date, 2);
    await journey.book(s.k2.id, date, 2);
    await capture(placed);
    if (!keepFull) {
      await journey.book(s.k1.id, date, k1);
      await journey.book(s.k2.id, date, k2);
    }
    return placed;
  }
  /** M-C: P1 + Dm × 2, wallet 50 000 + card, captured. */
  async function mC(label: string): Promise<Placed> {
    const customer = await cartWith(label, [lineOf(p1, 2, dm)], D0, a1(), {
      walletHalalas: 50_000,
    });
    const placed = await place(customer, {
      paymentMethod: 'card',
      walletAmountHalalas: 50_000,
    });
    await capture(placed);
    return placed;
  }
  /** M-E: P5 + Dk × 4, 2 000 points + wallet 10 000 + card, fee 1 500 (§4.1 B). */
  async function mE(label: string): Promise<Placed> {
    await journey.settings({ deliveryFeeHalalas: 1_500 });
    const customer = await cartWith(label, [lineOf(p5, 4, dk)], D0, a1(), {
      walletHalalas: 10_000,
      points: 2_000,
    });
    return place(customer, {
      paymentMethod: 'card',
      walletAmountHalalas: 10_000,
      pointsToRedeem: 2_000,
    });
  }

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
  const adminOrder = (id: string) => order('admin', admin, id);

  /** The order's job, as the admin's order detail shows it. */
  async function jobOf(orderId: string): Promise<AdminJob> {
    const job = (await adminOrder(orderId)).cookingJob?.job ?? null;
    if (job === null) throw new Error(`No cooking job on ${orderId}`);
    return job;
  }
  const adminJob = async (id: string): Promise<AdminJob> =>
    (
      await http()
        .get(`/v1/admin/cooking-jobs/${id}`)
        .set(...as(admin))
        .expect(200)
    ).body as AdminJob;
  const kitchenJob = async (id: string, user: TestUser): Promise<KitchenJob> =>
    (
      await http()
        .get(`/v1/kitchen/jobs/${id}`)
        .set(...as(user))
        .expect(200)
    ).body as KitchenJob;
  const board = async (user: TestUser, date = D0): Promise<Board> =>
    (
      await http()
        .get('/v1/kitchen/jobs')
        .query({ from: date, to: date })
        .set(...as(user))
        .expect(200)
    ).body as Board;
  const kitchenAction = (id: string, action: string, user: TestUser) =>
    http()
      .post(`/v1/kitchen/jobs/${id}/${action}`)
      .set(...as(user))
      .send();
  const assign = (jobId: string, kitchenId: string, user = admin) =>
    http()
      .post(`/v1/admin/cooking-jobs/${jobId}/assign`)
      .set(...as(user))
      .send({ kitchenId });
  /** §5.7 (D10): a reschedule's audit rows for a job, oldest first (no route reads them). */
  const jobAudit = async (jobId: string) =>
    (
      await journey.prisma.auditLog.findMany({
        where: { entityId: jobId, entity: 'cooking_job' },
        orderBy: { createdAt: 'asc' },
        select: { action: true, metadata: true },
      })
    ).filter((row) => row.action.startsWith('kitchens.job.re'));
  const reschedule = (jobId: string, date: string) =>
    http()
      .post(`/v1/admin/cooking-jobs/${jobId}/reschedule`)
      .set(...as(admin))
      .send({ date });
  const startPreparing = (orderId: string) =>
    http()
      .post(`/v1/admin/orders/${orderId}/start-preparing`)
      .set(...as(admin))
      .send({})
      .expect(200);
  const meatSent = (jobId: string) =>
    http()
      .post(`/v1/admin/cooking-jobs/${jobId}/meat-sent`)
      .set(...as(admin))
      .send(DRIVER);
  const adminCancel = (orderId: string, body: object = {}) =>
    http()
      .post(`/v1/admin/orders/${orderId}/cancel`)
      .set(...as(admin))
      .set('Idempotency-Key', randomUUID())
      .send({ reason: 'طلب العميل بالهاتف', refundTo: 'card', ...body });
  const customerCancel = (
    placed: Placed,
    refundTo: 'card' | 'wallet',
    key = randomUUID(),
  ) =>
    http()
      .post(`/v1/customer/orders/${placed.order.id}/cancel`)
      .set(...as(placed.customer))
      .set('Idempotency-Key', key)
      .send({ reason: 'changed_mind', refundTo });
  const shipments = async (orderId: string): Promise<Shipment[]> =>
    (
      (
        await http()
          .get('/v1/admin/shipments')
          .query({ orderId })
          .set(...as(admin))
          .expect(200)
      ).body as { items: Shipment[] }
    ).items;
  const shipmentStatus = (id: string, status: string) =>
    http()
      .post(`/v1/admin/shipments/${id}/status`)
      .set(...as(admin))
      .send({ status })
      .expect(200);
  const attention = async (): Promise<number> =>
    (
      (
        await http()
          .get('/v1/admin/dashboard/overview')
          .set(...as(admin))
          .expect(200)
      ).body as { attention: { cookingJobsWithoutKitchen: number } }
    ).attention.cookingJobsWithoutKitchen;
  const noKitchen = async (date: string): Promise<number> =>
    (
      (
        await http()
          .get('/v1/admin/cooking-jobs/summary')
          .query({ date, from: date, to: date })
          .set(...as(admin))
          .expect(200)
      ).body as { noKitchen: { count: number } }
    ).noKitchen.count;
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
      // Asked by order, not the store's oldest 100: a local database keeps other runs' rows.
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
  const refundsOf = (body: OrderBody) =>
    body.refunds
      .map((refund) => [refund.destination, refund.amountHalalas])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])));

  /** Moves a confirmed order's job on to `stage`, through the routes of each step. */
  async function advance(placed: Placed, stage: string, cook: TestUser) {
    const steps: [string, () => Promise<unknown>][] = [
      ['meat_preparing', () => startPreparing(placed.order.id)],
      [
        'meat_sent',
        async () => meatSent((await jobOf(placed.order.id)).id).expect(200),
      ],
      [
        'received',
        async () =>
          kitchenAction(
            (await jobOf(placed.order.id)).id,
            'received',
            cook,
          ).expect(200),
      ],
      [
        'cooking',
        async () =>
          kitchenAction(
            (await jobOf(placed.order.id)).id,
            'cooking',
            cook,
          ).expect(200),
      ],
      [
        'ready',
        async () =>
          kitchenAction(
            (await jobOf(placed.order.id)).id,
            'ready',
            cook,
          ).expect(200),
      ],
      [
        'picked_up',
        async () => {
          const [shipment] = await shipments(placed.order.id);
          await http()
            .post(`/v1/admin/shipments/${shipment?.id ?? ''}/assign`)
            .set(...as(admin))
            .send({ courierName: 'أبو فهد', courierPhone: '+966500000003' })
            .expect(200);
          await shipmentStatus(shipment?.id ?? '', 'picked_up');
        },
      ],
      [
        'delivered',
        async () => {
          const [shipment] = await shipments(placed.order.id);
          await shipmentStatus(shipment?.id ?? '', 'in_transit');
          await shipmentStatus(shipment?.id ?? '', 'delivered');
        },
      ],
    ];
    for (const [name, run] of steps) {
      await run();
      if (name === stage) return;
    }
  }

  /** A socket on `/rt` signed in as `user`, recording the kitchen job events. */
  async function listen(user: TestUser): Promise<Ear> {
    const socket = io(`${url}/rt`, {
      auth: { token: user.accessToken },
      transports: ['websocket'],
      reconnection: false,
      timeout: 5_000,
    });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', () => resolve());
      socket.once('connect_error', (error) => reject(error));
    });
    const heard: Heard[] = [];
    const waiters: (() => void)[] = [];
    for (const event of [ASSIGNED, UPDATED]) {
      socket.on(event, (payload: { jobId: string }) => {
        heard.push({ event, jobId: payload.jobId });
        for (const wake of waiters.splice(0)) wake();
      });
    }
    const until = (event: string, jobId: string) =>
      new Promise<void>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error(`${event} ${jobId} never arrived`)),
          5_000,
        );
        const check = () => {
          if (heard.some((h) => h.event === event && h.jobId === jobId)) {
            clearTimeout(timer);
            resolve();
          } else waiters.push(check);
        };
        check();
      });
    return { heard, until };
  }

  // ------------------------------------------------------------------ journey

  describe('journey (M-A, customer at A1, delivery D0, placed D0 10:00)', () => {
    it('KIT-J01 product: P1 offers Dm at 25 000 for 4, cooked on D0 until 14:00', async () => {
      await scene();
      const res = await http().get(`/v1/public/products/${p1}`).expect(200);
      expect(res.body).toMatchObject({
        cookOptions: [
          { dishId: dm, extraPriceHalalas: DM_EXTRA, servesPeople: 4 },
        ],
        cookAvailability: { earliestDate: D0, sameDayCutoff: '14:00' },
        cookReadyDate: D0,
      });
      expect((res.body as { cookOptions: unknown[] }).cookOptions).toHaveLength(
        1,
      );
    });

    it('KIT-J02 cart: P1 + Dm × 1 is a cooked line of 145 000; total 147 500, VAT 19 239', async () => {
      await scene();
      const customer = await cartWith('kit-j02', [mALine()]);
      const body = await cart(customer);
      expect(body).toMatchObject({
        orderType: 'cooked',
        subtotalHalalas: 145_000,
        deliveryFeeHalalas: FEE,
        totalHalalas: 147_500,
        vatHalalas: 19_239,
        canCheckout: true,
        issues: [],
      });
      expect(body.lines).toEqual([
        expect.objectContaining({
          productId: p1,
          orderType: 'cooked',
          cook: { id: dm, name: expect.any(Object) as Name },
          unitPriceHalalas: 145_000,
          totalHalalas: 145_000,
        }),
      ]);
    });

    it('KIT-J03 days: at D0 10:00 D0 is open (cooked 14:00 + 0; K1 has room for 1)', async () => {
      await scene();
      clock.set(at(D0, '10:00'));
      const customer = await cartWith('kit-j03', [mALine()], null);
      expect(await dayOf(customer, D0)).toMatchObject({ isAvailable: true });
    });

    it('KIT-J04 place COD then admin accept: the job is assigned K1 by auto, quantity 1, at confirmation only', async () => {
      const s = await scene();
      clock.set(at(D0, '10:00'));
      const placed = await mA('kit-j04');
      expect(placed.order).toMatchObject({
        status: 'new',
        orderType: 'cooked',
        subtotalHalalas: 145_000,
        deliveryFeeHalalas: FEE,
        totalHalalas: 147_500,
        vatHalalas: 19_239,
        cookingJob: null,
      });
      expect(placed.order.items).toEqual([
        expect.objectContaining({
          unitPriceHalalas: 145_000,
          cook: { id: dm, name: expect.any(Object) as Name },
        }),
      ]);
      // Bug 3: the list row's badge comes from the lines, not the job row (§5.6).
      const rows = await http()
        .get('/v1/vendor/orders')
        .query({ q: placed.order.number })
        .set(...as(vendorJ))
        .expect(200);
      expect(
        (
          rows.body as { items: { id: string; hasCookingJob: boolean }[] }
        ).items.find((row) => row.id === placed.order.id),
      ).toMatchObject({ hasCookingJob: true });
      expect(await journey.load(s.k1.id, D0)).toBe(0);

      // D5: the explicit admin accept confirms it, and only then is there a job.
      await accept(placed.order.id);
      const job = await jobOf(placed.order.id);
      expect(job).toMatchObject({
        status: 'assigned',
        kitchen: { id: s.k1.id },
        assignedBy: 'auto',
        quantity: 1,
      });
      expect(await journey.load(s.k1.id, D0)).toBe(1);
      const detail = await order('customer', placed.customer, placed.order.id);
      expect(detail).toMatchObject({
        status: 'confirmed',
        orderType: 'cooked',
      });
      expect(detail.cookingJob).toMatchObject({
        stage: 'preparing',
        kitchenName: { ar: s.k1.nameAr, en: s.k1.nameEn },
        job: null,
      });
      expect(detail.cookingJob?.stages[0]).toEqual({
        stage: 'preparing',
        at: null,
      });
      expect(await shipments(placed.order.id)).toEqual([]);
    });

    it('KIT-J05 kitchen board: the job under «جديد», Dm × 1 for 4, due D0 16:00; no price, cost, COD or customer', async () => {
      const s = await scene();
      const placed = await mAConfirmed('kit-j05');
      const cook = await cookOf(s.k1);
      const job = await jobOf(placed.order.id);
      const listed = await board(cook);
      expect(listed.items.map((item) => item.id)).toEqual([job.id]);
      expect(listed.counts).toMatchObject({ new: 1 });
      expect(listed.items[0]).toMatchObject({
        boardColumn: 'new',
        servings: 4,
        dueAt: dueAtOf(D0),
        items: [{ dish: { id: dm }, quantity: 1, servings: 4 }],
      });
      const text = JSON.stringify(listed);
      expect(text).not.toMatch(/Halalas/);
      for (const secret of [
        CUSTOMER_NAME,
        placed.customer.phone,
        placed.customer.phone.replace(/^\+966/, '0'),
        'البيت',
        String(a1().latitude),
      ])
        expect(text).not.toContain(secret);
      for (const key of ['"customer"', '"address"', '"location"', '"latitude"'])
        expect(text).not.toContain(key);
    });

    it('KIT-J06 meat: Jazlah’s start-preparing moves the job to meat_preparing; the customer step has its time', async () => {
      await scene();
      const placed = await mAConfirmed('kit-j06');
      await http()
        .post(`/v1/vendor/orders/${placed.order.id}/start-preparing`)
        .set(...as(vendorJ))
        .send({})
        .expect(200);
      const job = await jobOf(placed.order.id);
      expect(job.status).toBe('meat_preparing');
      expect(job.timestamps.meatPreparingAt).not.toBeNull();
      const detail = await order('customer', placed.customer, placed.order.id);
      expect(detail.status).toBe('preparing');
      expect(detail.cookingJob).toMatchObject({ stage: 'preparing' });
      expect(detail.cookingJob?.stages[0]?.at).toBe(
        job.timestamps.meatPreparingAt,
      );
      expect(await shipments(placed.order.id)).toEqual([]);
    });

    it('KIT-J07 meat sent: no shipment row at all; meatCourier for admin and kitchen; at_kitchen; kitchen.job.updated in kitchen:K1', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const ear = await listen(cook);
      const placed = await mAConfirmed('kit-j07');
      await advance(placed, 'meat_preparing', cook);
      const job = await jobOf(placed.order.id);
      const sent = await meatSent(job.id).expect(200);
      expect(sent.body).toEqual(await adminJob(job.id));
      expect(sent.body).toMatchObject({
        status: 'meat_sent',
        meatCourier: { name: 'فهد', phone: '+966500000001' },
      });
      expect(await kitchenJob(job.id, cook)).toMatchObject({
        meatCourier: { name: 'فهد', phone: '+966500000001' },
      });
      expect((await adminOrder(placed.order.id)).status).toBe('preparing');
      expect(await shipments(placed.order.id)).toEqual([]);
      expect(
        (await order('customer', placed.customer, placed.order.id)).cookingJob
          ?.stage,
      ).toBe('at_kitchen');
      await ear.until(UPDATED, job.id);
    });

    it('KIT-J08 kitchen: received, then cooking; the order stays preparing; at_kitchen then cooking', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-j08');
      await advance(placed, 'meat_sent', cook);
      const job = await jobOf(placed.order.id);
      const stageOf = async () =>
        (await order('customer', placed.customer, placed.order.id)).cookingJob
          ?.stage;
      await kitchenAction(job.id, 'received', cook).expect(200);
      expect((await adminJob(job.id)).status).toBe('received');
      expect(await stageOf()).toBe('at_kitchen');
      await kitchenAction(job.id, 'cooking', cook).expect(200);
      expect((await adminJob(job.id)).status).toBe('cooking');
      expect(await stageOf()).toBe('cooking');
      expect((await adminOrder(placed.order.id)).status).toBe('preparing');
      expect(await shipments(placed.order.id)).toEqual([]);
    });

    it('KIT-J09 ready: the order is ready as the kitchen; exactly one shipment, COD 147 500, picked up at K1', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-j09');
      await advance(placed, 'ready', cook);
      expect((await jobOf(placed.order.id)).status).toBe('ready');
      const detail = await adminOrder(placed.order.id);
      expect(detail.status).toBe('ready');
      expect(detail.history.at(-1)).toMatchObject({
        from: 'preparing',
        to: 'ready',
        actorType: 'kitchen',
      });
      const list = await shipments(placed.order.id);
      expect(list).toEqual([
        expect.objectContaining({
          status: 'created',
          codAmountHalalas: 147_500,
          vendorId: journey.platformVendorId,
        }),
      ]);
      // The pickup point is on no response: read from its row.
      const row = await journey.prisma.shipment.findUniqueOrThrow({
        where: { id: list[0]?.id ?? '' },
      });
      expect(row.pickupPoint).toEqual({
        kind: 'kitchen',
        id: s.k1.id,
        name: s.k1.nameAr,
        phone: s.k1.phone,
        latitude: s.k1.latitude,
        longitude: s.k1.longitude,
        address: s.k1.address,
      });
    });

    it('KIT-J10 listener skip: no shipment of the order picks up at the vendor', async () => {
      const s = await scene();
      const placed = await mAConfirmed('kit-j10');
      await advance(placed, 'ready', await cookOf(s.k1));
      const rows = await journey.prisma.shipment.findMany({
        where: { orderId: placed.order.id },
      });
      expect(rows).toHaveLength(1);
      expect(
        rows.filter(
          (row) => (row.pickupPoint as { kind?: string }).kind === 'vendor',
        ),
      ).toEqual([]);
    });

    it('KIT-J11 courier: request-courier keeps the job ready, adds no shipment, and re-dispatches an undispatched one', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-j11');
      await advance(placed, 'ready', cook);
      const job = await jobOf(placed.order.id);
      const before = await kitchenJob(job.id, cook);
      const [shipment] = await shipments(placed.order.id);
      // A dispatch that never went out (no route sets this).
      await journey.prisma.shipment.update({
        where: { id: shipment?.id ?? '' },
        data: { dispatchStartedAt: null, dispatchedAt: null, externalId: null },
      });
      // The re-dispatch runs after the commit, not awaited by the answer: wait for it.
      const dispatch = journey.app.get(DispatchShipmentUseCase);
      const original = dispatch.execute.bind(dispatch);
      const spy = jest.spyOn(dispatch, 'execute');
      const redispatched = new Promise<void>((resolve) =>
        spy.mockImplementation((id: string) => {
          const run = original(id);
          resolve(run);
          return run;
        }),
      );
      const res = await kitchenAction(job.id, 'request-courier', cook).expect(
        200,
      );
      expect(res.body).toEqual(before);
      expect(await shipments(placed.order.id)).toHaveLength(1);
      // Bug 1: §6, request-courier re-runs the dispatch while dispatchedAt is null.
      await redispatched;
      spy.mockRestore();
      const row = await journey.prisma.shipment.findUniqueOrThrow({
        where: { id: shipment?.id ?? '' },
      });
      expect(row.dispatchedAt).not.toBeNull();
    });

    it('KIT-J12 delivery: the courier picks up and delivers; the job is picked_up with both times, handed over', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-j12');
      await advance(placed, 'picked_up', cook);
      const job = await jobOf(placed.order.id);
      expect(await kitchenJob(job.id, cook)).toMatchObject({
        status: 'picked_up',
        boardColumn: 'handed_over',
        courier: { name: 'أبو فهد', phone: '+966500000003' },
      });
      expect((await adminOrder(placed.order.id)).status).toBe('picked_up');
      const [shipment] = await shipments(placed.order.id);
      await shipmentStatus(shipment?.id ?? '', 'in_transit');
      expect((await adminOrder(placed.order.id)).status).toBe(
        'out_for_delivery',
      );
      await shipmentStatus(shipment?.id ?? '', 'delivered');
      const delivered = await adminJob(job.id);
      expect(delivered.status).toBe('picked_up');
      expect(delivered.timestamps.pickedUpAt).not.toBeNull();
      expect(delivered.timestamps.deliveredAt).not.toBeNull();
      const detail = await adminOrder(placed.order.id);
      expect(detail).toMatchObject({ status: 'delivered', vatHalalas: 19_239 });
      expect(await shipments(placed.order.id)).toEqual([
        expect.objectContaining({
          status: 'delivered',
          codAmountHalalas: 147_500,
        }),
      ]);
    });

    it('KIT-J13 reports: the job item records the dish cost 15 000 (Dm × 1)', async () => {
      await scene();
      const placed = await mAConfirmed('kit-j13');
      const job = await jobOf(placed.order.id);
      const items = await journey.prisma.cookingJobItem.findMany({
        where: { jobId: job.id },
        select: { dishCostHalalas: true },
      });
      expect(items).toEqual([{ dishCostHalalas: 15_000 }]);
    });

    it('KIT-J14 timeline: total 147 500, COD 147 500, each cooking step once, in order, with no money', async () => {
      const s = await scene();
      const placed = await mAConfirmed('kit-j14');
      await advance(placed, 'ready', await cookOf(s.k1));
      const detail = await adminOrder(placed.order.id);
      expect(detail.totalHalalas).toBe(147_500);
      const cooking = detail.timeline.filter((entry) =>
        entry.kind.startsWith('cooking_'),
      );
      expect(cooking.map((entry) => entry.kind)).toEqual([
        'cooking_assigned',
        'cooking_meat_sent',
        'cooking_received',
        'cooking_started',
        'cooking_ready',
      ]);
      expect(cooking.every((entry) => entry.amountHalalas === null)).toBe(true);
      expect((await shipments(placed.order.id))[0]?.codAmountHalalas).toBe(
        147_500,
      );
    });
  });

  // ------------------------------------------------------------------ pricing

  describe('pricing', () => {
    it('KIT-P01 unit: P1 + Dm × 2 is 145 000 a unit, 290 000 the line (the cook extra per unit)', async () => {
      await scene();
      const customer = await cartWith('kit-p01', [lineOf(p1, 2, dm)], null);
      expect((await cart(customer)).lines).toEqual([
        expect.objectContaining({
          unitPriceHalalas: 145_000,
          totalHalalas: 290_000,
        }),
      ]);
    });

    it('KIT-P02 unit: P1 with Dk (not its option) is OPTION_NOT_IN_PRODUCT', async () => {
      await scene();
      const customer = await journey.customer('kit-p02');
      const res = await add(customer, lineOf(p1, 1, dk)).expect(422);
      expect(codeOf(res.body)).toBe('OPTION_NOT_IN_PRODUCT');
      expect((await cart(customer)).lines).toEqual([]);
    });

    it('KIT-P03 another vendor’s product: no cook options (COOKING_PLATFORM_ONLY); its cook line OPTION_NOT_IN_PRODUCT', async () => {
      await scene();
      const refused = await http()
        .put(`/v1/admin/products/${p3}/cooking`)
        .set(...as(admin))
        .send({ cookOptions: [{ dishId: dm, extraPriceHalalas: DM_EXTRA }] })
        .expect(422);
      expect(codeOf(refused.body)).toBe('COOKING_PLATFORM_ONLY');
      const customer = await journey.customer('kit-p03');
      const res = await add(customer, lineOf(p3, 1, dm)).expect(422);
      expect(codeOf(res.body)).toBe('OPTION_NOT_IN_PRODUCT');
    });

    it('KIT-P04 unit: P1 without a cook is 120 000, a ready-meat line', async () => {
      await scene();
      const customer = await cartWith('kit-p04', [lineOf(p1, 1)], null);
      const body = await cart(customer);
      expect(body.orderType).toBe('ready_meat');
      expect(body.lines).toEqual([
        expect.objectContaining({
          unitPriceHalalas: P1_PRICE,
          cook: null,
          orderType: 'ready_meat',
        }),
      ]);
    });

    /** Sets P1's Dm extra for `work`, then puts 25 000 back. */
    async function withDmExtra(amount: number, work: () => Promise<void>) {
      const put = (extra: number) =>
        http()
          .put(`/v1/admin/products/${p1}/cooking`)
          .set(...as(admin))
          .send({ cookOptions: [{ dishId: dm, extraPriceHalalas: extra }] })
          .expect(200);
      await put(amount);
      try {
        await invalidate();
        await work();
      } finally {
        await put(DM_EXTRA);
        await invalidate();
      }
    }

    it('KIT-P05 cart: the extra changed to 30 000 shows PRICE_CHANGED 145 000 → 150 000; no checkout', async () => {
      await scene();
      const customer = await cartWith('kit-p05', [mALine()]);
      await withDmExtra(30_000, async () => {
        const body = await cart(customer);
        expect(body.canCheckout).toBe(false);
        expect(body.issues).toEqual([
          expect.objectContaining({
            code: 'PRICE_CHANGED',
            oldUnitPriceHalalas: 145_000,
            newUnitPriceHalalas: 150_000,
          }),
        ]);
      });
    });

    it('KIT-P06 order: a placed M-A keeps 145 000 / 147 500 / 19 239 after the extra changes', async () => {
      await scene();
      const placed = await mAConfirmed('kit-p06');
      await withDmExtra(30_000, async () => {
        const detail = await adminOrder(placed.order.id);
        expect(detail).toMatchObject({
          subtotalHalalas: 145_000,
          totalHalalas: 147_500,
          vatHalalas: 19_239,
        });
        expect(detail.items[0]?.unitPriceHalalas).toBe(145_000);
      });
    });

    it('KIT-P07 M-C: 292 500 with VAT 38 152, wallet 50 000 held, card 242 500; the job assigned K1 for 2', async () => {
      const s = await scene();
      const customer = await cartWith(
        'kit-p07',
        [lineOf(p1, 2, dm)],
        D0,
        a1(),
        {
          walletHalalas: 50_000,
        },
      );
      const placed = await place(customer, {
        paymentMethod: 'card',
        walletAmountHalalas: 50_000,
      });
      expect(placed.order).toMatchObject({
        totalHalalas: 292_500,
        vatHalalas: 38_152,
        payment: { walletHalalas: 50_000 },
      });
      expect(placed.payment?.amountHalalas).toBe(242_500);
      await capture(placed);
      expect((await adminOrder(placed.order.id)).status).toBe('confirmed');
      expect(await jobOf(placed.order.id)).toMatchObject({
        status: 'assigned',
        kitchen: { id: s.k1.id },
        quantity: 2,
      });
    });

    it('KIT-P09 a plain P1 into a cook cart: COOKING_CART_ISOLATED, the cart still 145 000', async () => {
      await scene();
      const customer = await cartWith('kit-p09', [mALine()], null);
      const res = await add(customer, lineOf(p1, 1)).expect(409);
      expect(codeOf(res.body)).toBe('COOKING_CART_ISOLATED');
      const body = await cart(customer);
      expect(body.subtotalHalalas).toBe(145_000);
      expect(body.lines).toEqual([
        expect.objectContaining({ orderType: 'cooked' }),
      ]);
    });

    it('KIT-P10 a cooked dish into a ready-meat cart: COOKING_CART_ISOLATED with both types, in AR and EN', async () => {
      await scene();
      const customer = await cartWith('kit-p10', [lineOf(p1, 1)], null);
      const ar = await add(customer, lineOf(p2, 1)).expect(409);
      expect(ar.body).toMatchObject({
        code: 'COOKING_CART_ISOLATED',
        details: { cartOrderType: 'ready_meat', productOrderType: 'cooked' },
      });
      const en = await add(customer, lineOf(p2, 1))
        .set('Accept-Language', 'en')
        .expect(409);
      expect((en.body as { message: string }).message).not.toBe(
        (ar.body as { message: string }).message,
      );
      expect((await cart(customer)).subtotalHalalas).toBe(P1_PRICE);
    });

    it('KIT-P11 a plain P1 into a cooked cart: COOKING_CART_ISOLATED, the cart still 34 900', async () => {
      await scene();
      const customer = await cartWith('kit-p11', [lineOf(p2, 1)], null);
      const res = await add(customer, lineOf(p1, 1)).expect(409);
      expect(res.body).toMatchObject({
        code: 'COOKING_CART_ISOLATED',
        details: { cartOrderType: 'cooked', productOrderType: 'ready_meat' },
      });
      expect((await cart(customer)).subtotalHalalas).toBe(P2_PRICE);
    });

    it('KIT-P12 replaceCart: the cart is P2 alone, fulfilment cleared; a guest merge of another type replaces it', async () => {
      await scene();
      const customer = await cartWith('kit-p12', [lineOf(p1, 1)]);
      const res = await add(customer, {
        ...lineOf(p2, 1),
        replaceCart: true,
      }).expect(200);
      const body = res.body as CartBody;
      expect(body).toMatchObject({
        orderType: 'cooked',
        subtotalHalalas: P2_PRICE,
        fulfilment: null,
      });
      expect(body.lines.map((line) => line.productId)).toEqual([p2]);
      const merged = await http()
        .post('/v1/customer/cart/merge')
        .set(...as(customer))
        .send({ mergeId: randomUUID(), items: [lineOf(p1, 1)] })
        .expect(200);
      expect(merged.body).toMatchObject({ replacedPreviousCart: true });
      expect(
        (merged.body as { cart: CartBody }).cart.lines.map(
          (line) => line.productId,
        ),
      ).toEqual([p1]);
    });

    it('KIT-P13 pickup: a cooking cart cannot be picked up (FULFILMENT_NOT_SUPPORTED)', async () => {
      await scene();
      const customer = await cartWith('kit-p13', [mALine()], null);
      const res = await http()
        .patch('/v1/customer/cart/fulfilment')
        .set(...as(customer))
        .send({ method: 'pickup', date: D0 })
        .expect(422);
      expect(codeOf(res.body)).toBe('FULFILMENT_NOT_SUPPORTED');
    });

    it('KIT-P14 two cook lines (K1 capacity 5, D4): 217 300 with VAT 28 343, one job of 2 items, quantity 3', async () => {
      const s = await scene(5);
      const customer = await cartWith('kit-p14', [
        lineOf(p2, 2),
        lineOf(p1, 1, dm),
      ]);
      const placed = await place(customer, { paymentMethod: 'card' });
      expect(placed.order).toMatchObject({
        subtotalHalalas: 214_800,
        deliveryFeeHalalas: FEE,
        totalHalalas: 217_300,
        vatHalalas: 28_343,
      });
      await capture(placed);
      const job = await jobOf(placed.order.id);
      expect(job).toMatchObject({ kitchen: { id: s.k1.id }, quantity: 3 });
      expect(job.items).toHaveLength(2);
      expect(await journey.load(s.k1.id, D0)).toBe(3);
    });

    it('KIT-P15 M-D: P4 × 2, fee 1 500, card 37 500 with VAT 4 891; the job is 2 dishes for 8', async () => {
      await scene();
      await journey.settings({ deliveryFeeHalalas: 1_500 });
      const customer = await cartWith('kit-p15', [lineOf(p4, 2)]);
      const placed = await place(customer, { paymentMethod: 'card' });
      expect(placed.order).toMatchObject({
        totalHalalas: 37_500,
        vatHalalas: 4_891,
      });
      expect(placed.payment?.amountHalalas).toBe(37_500);
      await capture(placed);
      expect(await jobOf(placed.order.id)).toMatchObject({
        quantity: 2,
        servings: 8,
      });
    });

    it('KIT-P16 M-E (K1 capacity 5, D4): 74 000 less 2 000 points, 73 500 with VAT 9 587; wallet 10 000, card 63 500; 4 dishes for 24', async () => {
      const s = await scene(5);
      const placed = await mE('kit-p16');
      expect(placed.order).toMatchObject({
        subtotalHalalas: 74_000,
        pointsDiscountHalalas: 2_000,
        deliveryFeeHalalas: 1_500,
        totalHalalas: 73_500,
        vatHalalas: 9_587,
        payment: { walletHalalas: 10_000 },
      });
      expect(placed.payment?.amountHalalas).toBe(63_500);
      await capture(placed);
      expect(await jobOf(placed.order.id)).toMatchObject({
        kitchen: { id: s.k1.id },
        quantity: 4,
        servings: 24,
      });
    });

    it('KIT-P17 a cooked product: the job item is the product’s dish; the order item has no cook', async () => {
      const s = await scene();
      const customer = await cartWith('kit-p17', [lineOf(p2, 1)]);
      const placed = await place(customer, { paymentMethod: 'cod' });
      expect(placed.order.items).toEqual([
        expect.objectContaining({ cook: null }),
      ]);
      await accept(placed.order.id);
      const job = await jobOf(placed.order.id);
      expect(job).toMatchObject({ kitchen: { id: s.k1.id }, quantity: 1 });
      expect(job.items).toEqual([
        expect.objectContaining({
          dish: expect.objectContaining({ id: dp }) as object,
          quantity: 1,
        }),
      ]);
      expect(await journey.load(s.k1.id, D0)).toBe(1);
    });

    it('KIT-P18 a cook option: the job item is the order item’s cook', async () => {
      await scene();
      const placed = await mAConfirmed('kit-p18');
      const item = (await adminOrder(placed.order.id)).items[0];
      expect(item?.cook?.id).toBe(dm);
      expect((await jobOf(placed.order.id)).items).toEqual([
        expect.objectContaining({
          dish: expect.objectContaining({ id: item?.cook?.id }) as object,
          quantity: 1,
        }),
      ]);
    });

    it('KIT-P19 a cooked product and a cook option in one cart: one job, both dishes, quantity 1 + 1', async () => {
      const s = await scene();
      const customer = await cartWith('kit-p19', [
        lineOf(p2, 1),
        lineOf(p1, 1, dm),
      ]);
      const placed = await place(customer, { paymentMethod: 'cod' });
      const cooks = placed.order.items
        .map((item) => [item.productId, item.cook?.id ?? null])
        .sort((a, b) => String(a[0]).localeCompare(String(b[0])));
      expect(cooks).toEqual(
        [
          [p1, dm],
          [p2, null],
        ].sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
      );
      await accept(placed.order.id);
      const job = await jobOf(placed.order.id);
      expect(job).toMatchObject({ kitchen: { id: s.k1.id }, quantity: 2 });
      expect(job.items.map((item) => item.dish.id).sort()).toEqual(
        [dm, dp].sort(),
      );
      expect(await journey.load(s.k1.id, D0)).toBe(2);
    });
  });

  // --------------------------------------------------------------- assignment

  describe('automatic assignment and full capacity', () => {
    it('KIT-A01 nearest: M-B for D+1 goes to K1 (K4 nearer but paused, K3 nearer but out of zone)', async () => {
      const s = await scene();
      const placed = await mB('kit-a01', D1);
      expect(placed.order.totalHalalas).toBe(72_300);
      expect(await jobOf(placed.order.id)).toMatchObject({
        status: 'assigned',
        kitchen: { id: s.k1.id },
      });
      expect(await journey.load(s.k1.id, D1)).toBe(2);
    });

    it('KIT-A02 next kitchen: K1 full on D+1, M-B goes to K2', async () => {
      const s = await scene();
      await journey.book(s.k1.id, D1, 2);
      const placed = await mB('kit-a02', D1);
      expect(await jobOf(placed.order.id)).toMatchObject({
        status: 'assigned',
        kitchen: { id: s.k2.id },
      });
    });

    it('KIT-A03 every kitchen full, with the address (D1): D+1 full in the days, choosing it DAY_FULL (K-3), no order', async () => {
      const s = await scene();
      await journey.book(s.k1.id, D1, 2);
      await journey.book(s.k2.id, D1, 2);
      const customer = await cartWith('kit-a03', [mBLine()], D2);
      expect(await dayOf(customer, D1)).toMatchObject({
        isAvailable: false,
        reason: 'FULL',
      });
      expect(codeOf(await deliver(customer, D1, a1(), 409))).toBe('DAY_FULL');
      // The cart keeps its D+2 day, so nothing is placed on D+1.
      expect(await journey.load(s.k1.id, D1)).toBe(2);
    });

    it('KIT-A20 every kitchen full, no address yet (D1): D+1 still open in the days; with A1 it is FULL and choosing it DAY_FULL (K-3)', async () => {
      const s = await scene();
      await journey.book(s.k1.id, D1, 2);
      await journey.book(s.k2.id, D1, 2);
      const customer = await cartWith('kit-a20', [mBLine()], null);
      // The zone is not weighed without an address: K3 (Z2) has room.
      expect(await dayOf(customer, D1)).toMatchObject({ isAvailable: true });
      // The app sends the chosen address (#866): then the zone is weighed.
      const home = await address(customer, a1());
      expect(
        (await days(customer, home)).find((item) => item.date === D1),
      ).toMatchObject({ isAvailable: false, reason: 'FULL' });
      expect(codeOf(await deliver(customer, D1, a1(), 409))).toBe('DAY_FULL');
    });

    it('KIT-A04 other day: with D+1 full everywhere, M-B for D+2 goes to K1', async () => {
      const s = await scene();
      await journey.book(s.k1.id, D1, 2);
      await journey.book(s.k2.id, D1, 2);
      const placed = await mB('kit-a04', D2);
      expect(await jobOf(placed.order.id)).toMatchObject({
        kitchen: { id: s.k1.id },
      });
    });

    it('KIT-A05 quantity counts (D1): K1 1/2, K2 2/2: D+1 full for M-B, open for M-A, which goes to K1', async () => {
      const s = await scene();
      await journey.book(s.k1.id, D1, 1);
      await journey.book(s.k2.id, D1, 2);
      const big = await cartWith('kit-a05-b', [mBLine()], D2);
      expect(await dayOf(big, D1)).toMatchObject({
        isAvailable: false,
        reason: 'FULL',
      });
      const small = await cartWith('kit-a05-a', [mALine()], D2);
      expect(await dayOf(small, D1)).toMatchObject({ isAvailable: true });
      await deliver(small, D1);
      const placed = await place(small, { paymentMethod: 'cod' });
      await accept(placed.order.id);
      expect(await jobOf(placed.order.id)).toMatchObject({
        kitchen: { id: s.k1.id },
      });
      expect(await journey.load(s.k1.id, D1)).toBe(2);
    });

    it('KIT-A06 manual rescue: K3 KITCHEN_ZONE_NOT_SERVED, K4 KITCHEN_PAUSED; the job stays unassigned', async () => {
      const s = await scene();
      const placed = await unassignedMB('kit-a06');
      const job = await jobOf(placed.order.id);
      expect(job.status).toBe('unassigned');
      const zone = await assign(job.id, s.k3.id).expect(422);
      expect(codeOf(zone.body)).toBe('KITCHEN_ZONE_NOT_SERVED');
      const paused = await assign(job.id, s.k4.id).expect(409);
      expect(codeOf(paused.body)).toBe('KITCHEN_PAUSED');
      expect(await adminJob(job.id)).toEqual(job);
    });

    it('KIT-A07 manual into a full kitchen: KITCHEN_FULL {date, remaining 0}; the job stays unassigned', async () => {
      const s = await scene();
      const placed = await unassignedMB('kit-a07');
      const job = await jobOf(placed.order.id);
      await journey.book(s.k1.id, D0, 2);
      const res = await assign(job.id, s.k1.id).expect(409);
      expect(res.body).toMatchObject({
        code: 'KITCHEN_FULL',
        details: { date: D0, remaining: 0 },
      });
      expect((await adminJob(job.id)).status).toBe('unassigned');
    });

    it('KIT-A08 parallel: K1 full, K2 room 2; two M-B at once: one at K2, one unassigned; K2 booked 2; the alerts count it', async () => {
      const s = await scene();
      await journey.book(s.k1.id, D1, 2);
      const first = await mBPending('kit-a08-a', D1);
      const second = await mBPending('kit-a08-b', D1);
      const alertBefore = await attention();
      const summaryBefore = await noKitchen(D1);
      await Promise.all([capture(first), capture(second)]);
      const jobs = [await jobOf(first.order.id), await jobOf(second.order.id)];
      expect(jobs.map((job) => job.status).sort()).toEqual([
        'assigned',
        'unassigned',
      ]);
      expect(jobs.find((job) => job.status === 'assigned')?.kitchen?.id).toBe(
        s.k2.id,
      );
      expect(await journey.load(s.k2.id, D1)).toBe(2);
      expect(await attention()).toBe(alertBefore + 1);
      expect(await noKitchen(D1)).toBe(summaryBefore + 1);
      for (const placed of [first, second])
        expect((await adminOrder(placed.order.id)).status).toBe('confirmed');
    });

    it('KIT-A09 parallel admin: two unassigned jobs to K2 (room 2) at once: one 200, one KITCHEN_FULL remaining 0', async () => {
      const s = await scene();
      const first = await unassignedMB('kit-a09-a');
      const second = await unassignedMB('kit-a09-b');
      const ids = [
        (await jobOf(first.order.id)).id,
        (await jobOf(second.order.id)).id,
      ];
      const answers = await Promise.all(ids.map((id) => assign(id, s.k2.id)));
      expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409]);
      const lost = answers.find((answer) => answer.status === 409);
      // Bug 5: `remaining` is read after the winner booked its 2.
      expect(lost?.body).toMatchObject({
        code: 'KITCHEN_FULL',
        details: { date: D0, remaining: 0 },
      });
      expect(await journey.load(s.k2.id, D0)).toBe(2);
    });

    it('KIT-A10 freed: an assigned K1 job cancelled gives its load back; the next M-B goes to K1', async () => {
      const s = await scene();
      const first = await mB('kit-a10-a', D1);
      const second = await mB('kit-a10-b', D1);
      expect((await jobOf(second.order.id)).kitchen?.id).toBe(s.k2.id);
      await adminCancel(first.order.id).expect(200);
      expect(await journey.load(s.k1.id, D1)).toBe(0);
      const third = await mB('kit-a10-c', D1);
      expect((await jobOf(third.order.id)).kitchen?.id).toBe(s.k1.id);
    });

    it('KIT-A11 address in Z3, no kitchen (D1): every day full; choosing one DAY_FULL (K-3)', async () => {
      await scene();
      const customer = await cartWith('kit-a11', [mBLine()], null);
      const home = await address(customer, z3.inside);
      const open = (await days(customer, home)).filter(
        (day) => day.isAvailable,
      );
      expect(open).toEqual([]);
      expect(codeOf(await deliver(customer, D0, z3.inside, 409))).toBe(
        'DAY_FULL',
      );
    });

    it('KIT-A12 cut-off: at 13:59 the first day is D0, at 14:01 it is D+1', async () => {
      await scene();
      const customer = await cartWith('kit-a12', [mALine()], null);
      const first = async () =>
        (await days(customer)).find((day) => day.isAvailable)?.date;
      clock.set(at(D0, '13:59'));
      expect(await first()).toBe(D0);
      clock.set(at(D0, '14:01'));
      expect(await first()).toBe(D1);
    });

    it('KIT-A13 candidates of A08’s unassigned job: none available; K4 paused, K3 out of zone, K1 and K2 with no room; by distance', async () => {
      const s = await scene();
      await journey.book(s.k1.id, D1, 2);
      const first = await mBPending('kit-a13-a', D1);
      const second = await mBPending('kit-a13-b', D1);
      await Promise.all([capture(first), capture(second)]);
      const jobs = [await jobOf(first.order.id), await jobOf(second.order.id)];
      const job = jobs.find((item) => item.status === 'unassigned');
      const res = await http()
        .get(`/v1/admin/cooking-jobs/${job?.id ?? ''}/candidates`)
        .set(...as(admin))
        .expect(200);
      const mine = (res.body as { items: Candidate[] }).items.filter((item) =>
        [s.k1.id, s.k2.id, s.k3.id, s.k4.id].includes(item.kitchenId),
      );
      expect(mine.map((item) => item.kitchenId)).toEqual([
        s.k4.id,
        s.k3.id,
        s.k1.id,
        s.k2.id,
      ]);
      expect(mine).toEqual([
        expect.objectContaining({ status: 'paused', available: false }),
        expect.objectContaining({ servesZone: false, available: false }),
        expect.objectContaining({ remaining: 0, available: false }),
        expect.objectContaining({ remaining: 0, available: false }),
      ]);
    });

    it('KIT-A14 reschedule to a day K1 is full and K2 has room (D2): 200 = next GET, the job goes to K2; K1 D+1 freed; order on D+3', async () => {
      const s = await scene();
      const placed = await mB('kit-a14', D1);
      const job = await jobOf(placed.order.id);
      await journey.book(s.k1.id, D3, 2);
      const res = await reschedule(job.id, D3).expect(200);
      expect(res.body).toEqual(await adminJob(job.id));
      expect(res.body).toMatchObject({
        status: 'assigned',
        kitchen: { id: s.k2.id },
        dueAt: dueAtOf(D3),
      });
      expect(await journey.load(s.k1.id, D1)).toBe(0);
      expect(await journey.load(s.k2.id, D3)).toBe(2);
      expect((await adminOrder(placed.order.id)).fulfilmentDate).toBe(D3);
      const audit = await jobAudit(job.id);
      expect(audit.map((row) => row.action).sort()).toEqual([
        'kitchens.job.reassigned',
        'kitchens.job.rescheduled',
      ]);
      expect(
        audit.find((row) => row.action === 'kitchens.job.reassigned')?.metadata,
      ).toMatchObject({
        kitchenId: s.k2.id,
        fromKitchenId: s.k1.id,
        assignedBy: 'auto',
      });
    });

    it('KIT-A21 reschedule when every kitchen is full on the new day (D2): DAY_FULL, the job unchanged', async () => {
      const s = await scene();
      const placed = await mB('kit-a21', D1);
      const job = await jobOf(placed.order.id);
      await journey.book(s.k1.id, D3, 2);
      await journey.book(s.k2.id, D3, 2);
      const res = await reschedule(job.id, D3).expect(409);
      expect(codeOf(res.body)).toBe('DAY_FULL');
      expect(await adminJob(job.id)).toEqual(job);
      expect(await journey.load(s.k1.id, D1)).toBe(2);
    });

    it('KIT-A22 reschedule a meat_preparing job (D10): every kitchen full → DAY_FULL, unchanged; its kitchen full, K2 with room → moves to K2; never unassigned', async () => {
      const s = await scene();
      const placed = await mB('kit-a22', D0);
      await startPreparing(placed.order.id);
      const job = await jobOf(placed.order.id);
      expect(job.status).toBe('meat_preparing');
      await journey.book(s.k1.id, D1, 2);
      await journey.book(s.k2.id, D1, 2);
      const full = await reschedule(job.id, D1).expect(409);
      expect(codeOf(full.body)).toBe('DAY_FULL');
      expect(await adminJob(job.id)).toEqual(job);
      expect(await journey.load(s.k1.id, D0)).toBe(2);
      expect(await jobAudit(job.id)).toEqual([]);
      await journey.book(s.k1.id, D2, 2);
      const moved = await reschedule(job.id, D2).expect(200);
      expect(moved.body).toMatchObject({
        status: 'meat_preparing',
        kitchen: { id: s.k2.id },
      });
      expect(await journey.load(s.k1.id, D0)).toBe(0);
      expect(await journey.load(s.k2.id, D2)).toBe(2);
      const audit = await jobAudit(job.id);
      expect(audit.map((row) => row.action).sort()).toEqual([
        'kitchens.job.reassigned',
        'kitchens.job.rescheduled',
      ]);
      expect(
        audit.find((row) => row.action === 'kitchens.job.reassigned')?.metadata,
      ).toMatchObject({
        kitchenId: s.k2.id,
        fromKitchenId: s.k1.id,
        assignedBy: 'auto',
      });
    });

    it('KIT-A15 reschedule, ordinary move: same kitchen and status, dueAt D+2 16:00, loads and the store day move; audited, one timeline line', async () => {
      const s = await scene();
      const placed = await mB('kit-a15', D1);
      const job = await jobOf(placed.order.id);
      const booked = async (date: string) =>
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
      const before = [await booked(D1), await booked(D2)];
      const res = await reschedule(job.id, D2).expect(200);
      expect(res.body).toEqual(await adminJob(job.id));
      expect(res.body).toMatchObject({
        status: 'assigned',
        kitchen: { id: s.k1.id },
        dueAt: dueAtOf(D2),
      });
      expect(await journey.load(s.k1.id, D1)).toBe(0);
      expect(await journey.load(s.k1.id, D2)).toBe(2);
      expect([await booked(D1), await booked(D2)]).toEqual([
        (before[0] ?? 0) - 1,
        (before[1] ?? 0) + 1,
      ]);
      const detail = await adminOrder(placed.order.id);
      expect(detail.fulfilmentDate).toBe(D2);
      expect(
        detail.timeline.filter((entry) => entry.kind === 'cooking_rescheduled'),
      ).toHaveLength(1);
      // The audit log has no route of its own for a job: read from its rows.
      expect(
        await journey.prisma.auditLog.count({
          where: {
            entityId: job.id,
            action: 'kitchens.job.rescheduled',
            entity: 'cooking_job',
          },
        }),
      ).toBe(1);
    });

    it('KIT-A16 reschedule after the meat left: at meat_sent, received and cooking the kitchen keeps the job over capacity', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mB('kit-a16', D1);
      const job = await jobOf(placed.order.id);
      const alertBefore = await attention();
      for (const [stage, date] of [
        ['meat_sent', D2],
        ['received', D3],
        ['cooking', D4],
      ] as const) {
        if (stage === 'meat_sent') await advance(placed, 'meat_sent', cook);
        else await kitchenAction(job.id, stage, cook).expect(200);
        await journey.book(s.k1.id, date, 2);
        const res = await reschedule(job.id, date).expect(200);
        expect(res.body).toMatchObject({
          status: stage,
          kitchen: { id: s.k1.id },
          dueAt: dueAtOf(date),
        });
        expect(await journey.load(s.k1.id, date)).toBe(4);
      }
      expect(await attention()).toBe(alertBefore);
    });

    it('KIT-A17 two parallel reschedules (D3): K1 has room for 1 on D+2, K2 has room: both 200, one at K1, one at K2', async () => {
      const s = await scene();
      const x = await mAConfirmed('kit-a17-x', D1);
      const y = await mAConfirmed('kit-a17-y', D1);
      const ids = [(await jobOf(x.order.id)).id, (await jobOf(y.order.id)).id];
      await journey.book(s.k1.id, D2, 1);
      const answers = await Promise.all(ids.map((id) => reschedule(id, D2)));
      expect(answers.map((answer) => answer.status)).toEqual([200, 200]);
      const jobs = await Promise.all(ids.map((id) => adminJob(id)));
      expect(jobs.map((job) => job.kitchen?.id).sort()).toEqual(
        [s.k1.id, s.k2.id].sort(),
      );
      expect(await journey.load(s.k1.id, D2)).toBe(2);
    });

    it('KIT-A18 reschedule refused: past statuses, cut-off, closed day, store full, bad date, flag off, unknown id, other audiences', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const live = await mB('kit-a18-live', D1);
      const liveJob = await jobOf(live.order.id);
      const refused = async (date: string, status: number, code: string) => {
        const res = await reschedule(liveJob.id, date).expect(status);
        expect(codeOf(res.body)).toBe(code);
      };
      clock.set(at(D0, '14:01'));
      await refused(D0, 409, 'DAY_NOT_AVAILABLE');
      clock.set(DEFAULT);
      await journey.prisma.operationsSettings.update({
        where: { singleton: true },
        data: {
          closedDays: [
            { date: D2, scope: 'both', reasonAr: 'إجازة', reasonEn: 'Holiday' },
          ],
        },
      });
      await refused(D2, 409, 'DAY_NOT_AVAILABLE');
      await journey.prisma.dayCapacity.upsert({
        where: {
          vendorId_date: {
            vendorId: journey.platformVendorId,
            date: new Date(`${D3}T00:00:00Z`),
          },
        },
        create: {
          vendorId: journey.platformVendorId,
          date: new Date(`${D3}T00:00:00Z`),
          ordersBooked: 40,
        },
        update: { ordersBooked: 40 },
      });
      await refused(D3, 409, 'DAY_FULL');
      await refused('24-05-2027', 400, 'VALIDATION_FAILED');
      const unknown = await reschedule(randomUUID(), D4).expect(404);
      expect(codeOf(unknown.body)).toBe('NOT_FOUND');
      for (const user of [cook, vendorJ]) {
        await http()
          .post(`/v1/admin/cooking-jobs/${liveJob.id}/reschedule`)
          .set(...as(user))
          .send({ date: D4 })
          .expect(403);
      }
      await journey.setFlags({ kitchens: false });
      try {
        const off = await reschedule(liveJob.id, D4).expect(404);
        expect(codeOf(off.body)).toBe('FEATURE_DISABLED');
      } finally {
        await journey.setFlags({ kitchens: true });
      }
      expect(await adminJob(liveJob.id)).toEqual(liveJob);

      const late = await mB('kit-a18-late', D0);
      const lateJob = await jobOf(late.order.id);
      await advance(late, 'ready', cook);
      const ready = await reschedule(lateJob.id, D4).expect(409);
      expect(ready.body).toMatchObject({
        code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
        details: { status: 'ready', action: 'reschedule' },
      });
      const [shipment] = await shipments(late.order.id);
      await http()
        .post(`/v1/admin/shipments/${shipment?.id ?? ''}/assign`)
        .set(...as(admin))
        .send({ courierName: 'أبو فهد', courierPhone: '+966500000003' })
        .expect(200);
      await shipmentStatus(shipment?.id ?? '', 'picked_up');
      const pickedUp = await reschedule(lateJob.id, D4).expect(409);
      expect(pickedUp.body).toMatchObject({
        code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
        details: { status: 'picked_up', action: 'reschedule' },
      });
      const gone = await mB('kit-a18-cancelled', D1);
      const goneJob = await jobOf(gone.order.id);
      await adminCancel(gone.order.id).expect(200);
      const cancelled = await reschedule(goneJob.id, D4).expect(409);
      expect(cancelled.body).toMatchObject({
        code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
        details: { status: 'cancelled', action: 'reschedule' },
      });
    });

    it('KIT-A23 reschedule to the job’s own day (D8): DAY_NOT_AVAILABLE, unchanged', async () => {
      await scene();
      const placed = await mB('kit-a23', D1);
      const job = await jobOf(placed.order.id);
      const res = await reschedule(job.id, D1).expect(409);
      expect(codeOf(res.body)).toBe('DAY_NOT_AVAILABLE');
      expect(await adminJob(job.id)).toEqual(job);
    });

    it('KIT-A24 reschedule-days agrees with the reschedule (D2, D10): K2 with room is open, every kitchen full is FULL; flag, roles and a refused status', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mB('kit-a24', D1);
      const job = await jobOf(placed.order.id);
      type Day = { date: string; isAvailable: boolean; reason: string | null };
      const days = (user: TestUser = admin) =>
        http()
          .get(`/v1/admin/cooking-jobs/${job.id}/reschedule-days`)
          .set(...as(user));
      const dayOf = async (date: string) =>
        ((await days().expect(200)).body as { items: Day[] }).items.find(
          (day) => day.date === date,
        );
      await journey.book(s.k1.id, D2, 2);
      await journey.book(s.k1.id, D3, 2);
      await journey.book(s.k2.id, D3, 2);
      expect(await dayOf(D2)).toMatchObject({
        isAvailable: true,
        reason: null,
      });
      expect(await dayOf(D3)).toMatchObject({
        isAvailable: false,
        reason: 'FULL',
      });
      const full = await reschedule(job.id, D3).expect(409);
      expect(codeOf(full.body)).toBe('DAY_FULL');
      expect(await adminJob(job.id)).toEqual(job);
      const moved = await reschedule(job.id, D2).expect(200);
      expect(moved.body).toMatchObject({
        status: 'assigned',
        kitchen: { id: s.k2.id },
      });
      for (const user of [cook, vendorJ]) await days(user).expect(403);
      await journey.setFlags({ kitchens: false });
      try {
        const off = await days().expect(404);
        expect(codeOf(off.body)).toBe('FEATURE_DISABLED');
      } finally {
        await journey.setFlags({ kitchens: true });
      }
      const unknown = await http()
        .get(`/v1/admin/cooking-jobs/${randomUUID()}/reschedule-days`)
        .set(...as(admin))
        .expect(404);
      expect(codeOf(unknown.body)).toBe('NOT_FOUND');
      const done = await mAConfirmed('kit-a24-ready');
      await advance(done, 'ready', cook);
      const refused = await http()
        .get(
          `/v1/admin/cooking-jobs/${(await jobOf(done.order.id)).id}/reschedule-days`,
        )
        .set(...as(admin))
        .expect(409);
      expect(refused.body).toMatchObject({
        code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
        details: { action: 'reschedule' },
      });
    });

    it('KIT-A19 order reschedule (D9): a ready cooked order moves, the job stays ready with its dueDate, the shipment again from the kitchen; a confirmed one is refused', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mB('kit-a19-ready', D0);
      await advance(placed, 'ready', cook);
      const job = await jobOf(placed.order.id);
      await http()
        .post(`/v1/admin/orders/${placed.order.id}/reschedule`)
        .set(...as(admin))
        .send({ date: D1 })
        .expect(200);
      expect((await adminOrder(placed.order.id)).fulfilmentDate).toBe(D1);
      const after = await adminJob(job.id);
      expect(after).toMatchObject({ status: 'ready', dueAt: job.dueAt });
      expect(after.kitchen?.id).toBe(s.k1.id);
      const active = await journey.prisma.shipment.findMany({
        where: { orderId: placed.order.id, active: true },
      });
      expect(active).toHaveLength(1);
      expect(
        active[0]?.pickupPoint as { kind?: string; id?: string },
      ).toMatchObject({
        kind: 'kitchen',
        id: s.k1.id,
      });

      const other = await mB('kit-a19-confirmed', D0);
      const res = await http()
        .post(`/v1/admin/orders/${other.order.id}/reschedule`)
        .set(...as(admin))
        .send({ date: D1 })
        .expect(409);
      expect(codeOf(res.body)).toBe('ORDER_NOT_RESCHEDULABLE');
      expect((await adminOrder(other.order.id)).fulfilmentDate).toBe(D0);
    });
  });

  // -------------------------------------------------------------- transitions

  describe('cooking job transitions and who may do them', () => {
    const transition = (body: unknown, status: string, action: string) =>
      expect(body).toMatchObject({
        code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED',
        details: { status, action },
      });

    it('KIT-S01 skip a step: cooking from meat_sent is refused, unchanged', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-s01');
      await advance(placed, 'meat_sent', cook);
      const job = await jobOf(placed.order.id);
      const res = await kitchenAction(job.id, 'cooking', cook).expect(409);
      transition(res.body, 'meat_sent', 'cooking');
      expect(await adminJob(job.id)).toEqual(job);
    });

    it('KIT-S02 backwards: received from cooking is refused, unchanged', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-s02');
      await advance(placed, 'cooking', cook);
      const job = await jobOf(placed.order.id);
      const res = await kitchenAction(job.id, 'received', cook).expect(409);
      transition(res.body, 'cooking', 'received');
      expect(await adminJob(job.id)).toEqual(job);
    });

    it('KIT-S03 too early: received while assigned is refused', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-s03');
      const job = await jobOf(placed.order.id);
      const res = await kitchenAction(job.id, 'received', cook).expect(409);
      transition(res.body, 'assigned', 'received');
    });

    it('KIT-S04 repeat: ready twice and in parallel answers the same job; exactly one shipment', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-s04');
      await advance(placed, 'cooking', cook);
      const job = await jobOf(placed.order.id);
      const answers = await Promise.all([
        kitchenAction(job.id, 'ready', cook),
        kitchenAction(job.id, 'ready', cook),
      ]);
      expect(answers.map((answer) => answer.status)).toEqual([200, 200]);
      const again = await kitchenAction(job.id, 'ready', cook).expect(200);
      expect(again.body).toEqual(await kitchenJob(job.id, cook));
      expect(answers[0]?.body).toEqual(again.body);
      expect(await shipments(placed.order.id)).toHaveLength(1);
    });

    it('KIT-S05 the kitchen does Jazlah’s step: meat-sent on the admin route is 403', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-s05');
      await advance(placed, 'meat_preparing', cook);
      const job = await jobOf(placed.order.id);
      await http()
        .post(`/v1/admin/cooking-jobs/${job.id}/meat-sent`)
        .set(...as(cook))
        .send(DRIVER)
        .expect(403);
      expect((await adminJob(job.id)).status).toBe('meat_preparing');
    });

    it('KIT-S06 vendor or admin mark-ready on a cooking order: ORDER_READY_BY_KITCHEN, no shipment', async () => {
      const s = await scene();
      const placed = await mAConfirmed('kit-s06');
      await advance(placed, 'meat_preparing', await cookOf(s.k1));
      for (const [audience, user] of [
        ['vendor', vendorJ],
        ['admin', admin],
      ] as const) {
        const res = await http()
          .post(`/v1/${audience}/orders/${placed.order.id}/mark-ready`)
          .set(...as(user))
          .expect(409);
        expect(codeOf(res.body)).toBe('ORDER_READY_BY_KITCHEN');
      }
      expect(await shipments(placed.order.id)).toEqual([]);
    });

    it('KIT-S07 action = GET: every answer, for every audience, is the next GET; placing and paying answer the job', async () => {
      const s = await scene(5);
      const cook = await cookOf(s.k2);
      // Bug 4: an order confirmed when placed (the wallet pays it all) answers its job.
      const rich = await cartWith('kit-s07-wallet', [mALine()], D0, a1(), {
        walletHalalas: 200_000,
      });
      const paid = await place(rich, { paymentMethod: 'wallet' });
      expect(paid.order.status).toBe('confirmed');
      const paidView = await order('customer', rich, paid.order.id);
      expect(paidView.cookingJob).not.toBeNull();
      expect(paid.order.cookingJob).toEqual(paidView.cookingJob);
      // The retry (a new payment; card or mada only) answers what the next GET shows:
      // still pending, so no job yet.
      const retried = await cartWith('kit-s07-retry', [mALine()], D0, a1(), {
        walletHalalas: 200_000,
      });
      const pending = await place(retried, { paymentMethod: 'mada' });
      const retry = await http()
        .post(`/v1/customer/orders/${pending.order.id}/payments`)
        .set(...as(retried))
        .set('Idempotency-Key', randomUUID())
        .send({ paymentMethod: 'mada' })
        .expect(201);
      const retryOrder = (retry.body as { order: OrderBody }).order;
      expect(retryOrder.status).toBe('pending_payment');
      expect(retryOrder.cookingJob).toBeNull();
      expect(retryOrder.cookingJob).toEqual(
        (await order('customer', retried, pending.order.id)).cookingJob,
      );

      const placed = await mA('kit-s07');
      const accepted = await journey.accept(placed.order.id).expect(200);
      expect((accepted.body as OrderBody).cookingJob).toEqual(
        (await adminOrder(placed.order.id)).cookingJob,
      );
      const job = await jobOf(placed.order.id);
      const moved = await assign(job.id, s.k2.id).expect(200);
      expect(moved.body).toEqual(await adminJob(job.id));
      const preparing = await http()
        .post(`/v1/vendor/orders/${placed.order.id}/start-preparing`)
        .set(...as(vendorJ))
        .send({})
        .expect(200);
      expect((preparing.body as OrderBody).cookingJob).toEqual(
        (await order('vendor', vendorJ, placed.order.id)).cookingJob,
      );
      const sent = await meatSent(job.id).expect(200);
      expect(sent.body).toEqual(await adminJob(job.id));
      for (const action of [
        'received',
        'cooking',
        'ready',
        'request-courier',
      ]) {
        const res = await kitchenAction(job.id, action, cook).expect(200);
        expect(res.body).toEqual(await kitchenJob(job.id, cook));
      }
      const customerView = (
        await order('customer', placed.customer, placed.order.id)
      ).cookingJob;
      const adminView = (await adminOrder(placed.order.id)).cookingJob;
      expect(customerView).toEqual({ ...adminView, job: null });
    });

    it('KIT-S08 realtime: auto-assignment to K1 reaches kitchen:K1 only', async () => {
      const s = await scene();
      const k1 = await listen(await cookOf(s.k1));
      const k2 = await listen(await cookOf(s.k2));
      const placed = await mAConfirmed('kit-s08');
      const job = await jobOf(placed.order.id);
      await k1.until(ASSIGNED, job.id);
      // A later event to K2 arrives after any earlier one would have.
      const other = await mAConfirmed('kit-s08-k2');
      expect((await jobOf(other.order.id)).kitchen?.id).toBe(s.k1.id);
      const otherJob = await jobOf(other.order.id);
      await assign(otherJob.id, s.k2.id).expect(200);
      await k2.until(ASSIGNED, otherJob.id);
      expect(k2.heard).toEqual([{ event: ASSIGNED, jobId: otherJob.id }]);
      expect(k1.heard).toContainEqual({ event: ASSIGNED, jobId: job.id });
    });

    it('KIT-S09 shortcut: start from meat_sent cooks at once, meatReceivedAt = cookingAt', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mAConfirmed('kit-s09');
      await advance(placed, 'meat_sent', cook);
      const job = await jobOf(placed.order.id);
      const res = await kitchenAction(job.id, 'start', cook).expect(200);
      const started = res.body as KitchenJob;
      expect(started.status).toBe('cooking');
      expect(started.timestamps.meatReceivedAt).not.toBeNull();
      expect(started.timestamps.cookingAt).toBe(
        started.timestamps.meatReceivedAt,
      );
    });

    it('KIT-S10 lateness: ready 10 minutes early is 0, 25 min 30 s late is 25; null before ready and when cancelled', async () => {
      const s = await scene(5);
      const cook = await cookOf(s.k1);
      const early = await mAConfirmed('kit-s10-early');
      const late = await mAConfirmed('kit-s10-late');
      const gone = await mAConfirmed('kit-s10-cancelled');
      await advance(early, 'cooking', cook);
      await advance(late, 'cooking', cook);
      const earlyJob = await jobOf(early.order.id);
      const lateJob = await jobOf(late.order.id);
      expect(earlyJob.dueAt).toBe(dueAtOf(D0));
      expect(earlyJob.lateMinutes).toBeNull();
      clock.set(new Date(Date.parse(dueAtOf(D0)) - 10 * 60_000));
      await kitchenAction(earlyJob.id, 'ready', cook).expect(200);
      clock.set(new Date(Date.parse(dueAtOf(D0)) + 25 * 60_000 + 30_000));
      await kitchenAction(lateJob.id, 'ready', cook).expect(200);
      expect((await adminJob(earlyJob.id)).lateMinutes).toBe(0);
      expect((await kitchenJob(lateJob.id, cook)).lateMinutes).toBe(25);
      await adminCancel(gone.order.id, { refundTo: 'wallet' }).expect(200);
      expect((await jobOf(gone.order.id)).lateMinutes).toBeNull();
    });

    it('KIT-S11 reassign: from assigned the job and its load move to K2 with both events; from meat_sent refused', async () => {
      const s = await scene();
      const k1Cook = await cookOf(s.k1);
      const k1 = await listen(k1Cook);
      const k2 = await listen(await cookOf(s.k2));
      const placed = await mAConfirmed('kit-s11');
      const job = await jobOf(placed.order.id);
      const res = await assign(job.id, s.k2.id).expect(200);
      expect(res.body).toMatchObject({
        status: 'assigned',
        kitchen: { id: s.k2.id },
        assignedBy: 'admin',
      });
      expect(await journey.load(s.k1.id, D0)).toBe(0);
      expect(await journey.load(s.k2.id, D0)).toBe(1);
      await k1.until(UPDATED, job.id);
      await k2.until(ASSIGNED, job.id);
      await assign(job.id, s.k1.id).expect(200);
      await advance(placed, 'meat_sent', k1Cook);
      const refused = await assign(job.id, s.k2.id).expect(409);
      transition(refused.body, 'meat_sent', 'assign');
    });

    it('KIT-S12 late assign: an unassigned job whose order is preparing goes to meat_preparing at K1', async () => {
      const s = await scene();
      const placed = await unassignedMB('kit-s12');
      await startPreparing(placed.order.id);
      const job = await jobOf(placed.order.id);
      expect(job.status).toBe('unassigned');
      const res = await assign(job.id, s.k1.id).expect(200);
      expect(res.body).toMatchObject({
        status: 'meat_preparing',
        kitchen: { id: s.k1.id },
      });
    });

    it('KIT-S13 meat-sent too early: refused while assigned', async () => {
      await scene();
      const placed = await mAConfirmed('kit-s13');
      const job = await jobOf(placed.order.id);
      const res = await meatSent(job.id).expect(409);
      transition(res.body, 'assigned', 'meat-sent');
    });
  });

  // ------------------------------------------------------------- cancellation

  describe('cancellation at each cooking stage, with refund', () => {
    it('KIT-C01 unassigned: quote 69 800 + 2 500, refund 72 300 to the card, pending then succeeded; the alert goes down', async () => {
      await scene();
      const placed = await unassignedMB('kit-c01', D0, true);
      const job = await jobOf(placed.order.id);
      const quote = await http()
        .get(`/v1/customer/orders/${placed.order.id}/cancellation-quote`)
        .set(...as(placed.customer))
        .expect(200);
      expect(quote.body).toMatchObject({
        itemsHalalas: 69_800,
        deliveryFeeHalalas: FEE,
        cancellationFeeHalalas: 0,
        refundHalalas: 72_300,
        originalAllowed: true,
      });
      const alertBefore = await attention();
      const res = await customerCancel(placed, 'card').expect(200);
      expect((res.body as OrderBody).refunds).toEqual([
        expect.objectContaining({
          destination: 'original',
          amountHalalas: 72_300,
          status: 'pending',
        }),
      ]);
      expect((await adminJob(job.id)).status).toBe('cancelled');
      expect(await shipments(placed.order.id)).toEqual([]);
      expect(await attention()).toBe(alertBefore - 1);
      await journey.app.get(SendCardRefundsUseCase).execute(50);
      expect(
        (await order('customer', placed.customer, placed.order.id)).refunds,
      ).toEqual([
        expect.objectContaining({ amountHalalas: 72_300, status: 'succeeded' }),
      ]);
    });

    it('KIT-C02 assigned, M-C: card 242 500 + wallet 50 000; K1 load −2; kitchen.job.updated; off the board', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const ear = await listen(cook);
      const placed = await mC('kit-c02');
      const job = await jobOf(placed.order.id);
      expect(await journey.load(s.k1.id, D0)).toBe(2);
      const res = await customerCancel(placed, 'card').expect(200);
      expect(refundsOf(res.body as OrderBody)).toEqual([
        ['original', 242_500],
        ['wallet', 50_000],
      ]);
      expect((await adminJob(job.id)).status).toBe('cancelled');
      expect(await journey.load(s.k1.id, D0)).toBe(0);
      await ear.until(UPDATED, job.id);
      expect((await board(cook)).items.map((item) => item.id)).not.toContain(
        job.id,
      );
    });

    it('KIT-C03 assigned, M-A COD (accepted, D5): nothing to refund; load −1', async () => {
      const s = await scene();
      const placed = await mAConfirmed('kit-c03');
      expect(await journey.load(s.k1.id, D0)).toBe(1);
      const res = await customerCancel(placed, 'wallet').expect(200);
      expect((res.body as OrderBody).refunds).toEqual([]);
      expect((await jobOf(placed.order.id)).status).toBe('cancelled');
      expect(await journey.load(s.k1.id, D0)).toBe(0);
    });

    it('KIT-C04 meat_preparing: the customer may not cancel (CANCEL_NOT_ALLOWED), unchanged', async () => {
      await scene();
      const placed = await mB('kit-c04');
      await startPreparing(placed.order.id);
      const job = await jobOf(placed.order.id);
      const res = await customerCancel(placed, 'card').expect(409);
      expect(codeOf(res.body)).toBe('CANCEL_NOT_ALLOWED');
      expect(await adminJob(job.id)).toEqual(job);
    });

    it('KIT-C05 meat_preparing: admin cancel to the card refunds 72 300; load freed', async () => {
      const s = await scene();
      const placed = await mB('kit-c05');
      await startPreparing(placed.order.id);
      const res = await adminCancel(placed.order.id, {
        refundTo: 'card',
      }).expect(200);
      expect(refundsOf(res.body as OrderBody)).toEqual([['original', 72_300]]);
      expect((await jobOf(placed.order.id)).status).toBe('cancelled');
      expect(await journey.load(s.k1.id, D0)).toBe(0);
      expect(await shipments(placed.order.id)).toEqual([]);
    });

    it('KIT-C06 meat_sent: admin cancel to the wallet refunds 72 300; no shipment exists; load freed', async () => {
      const s = await scene();
      const placed = await mB('kit-c06');
      await advance(placed, 'meat_sent', await cookOf(s.k1));
      const res = await adminCancel(placed.order.id, {
        refundTo: 'wallet',
      }).expect(200);
      expect(refundsOf(res.body as OrderBody)).toEqual([['wallet', 72_300]]);
      expect(await walletOf(placed.customer)).toBe(72_300);
      expect(await shipments(placed.order.id)).toEqual([]);
      expect(await journey.load(s.k1.id, D0)).toBe(0);
    });

    it('KIT-C07 cooking: admin cancel of 34 900 to the card leaves 37 400 refundable; the dish cost 24 000 stays', async () => {
      const s = await scene();
      const placed = await mB('kit-c07');
      await advance(placed, 'cooking', await cookOf(s.k1));
      const job = await jobOf(placed.order.id);
      const res = await adminCancel(placed.order.id, {
        refundTo: 'card',
        refundHalalas: 34_900,
      }).expect(200);
      const body = res.body as OrderBody;
      expect(refundsOf(body)).toEqual([['original', 34_900]]);
      expect(body.refundableHalalas).toBe(37_400);
      expect(await journey.load(s.k1.id, D0)).toBe(0);
      const items = await journey.prisma.cookingJobItem.findMany({
        where: { jobId: job.id },
        select: { dishCostHalalas: true },
      });
      expect(items).toEqual([{ dishCostHalalas: 24_000 }]);
    });

    it('KIT-C08 cooking: a refund of 72 301 is REFUND_EXCEEDS_PAID; nothing changes', async () => {
      const s = await scene();
      const placed = await mB('kit-c08');
      await advance(placed, 'cooking', await cookOf(s.k1));
      const job = await jobOf(placed.order.id);
      const res = await adminCancel(placed.order.id, {
        refundHalalas: 72_301,
      }).expect(422);
      expect(codeOf(res.body)).toBe('REFUND_EXCEEDS_PAID');
      expect(await adminJob(job.id)).toEqual(job);
      expect((await adminOrder(placed.order.id)).status).toBe('preparing');
    });

    it('KIT-C09 ready, M-A COD (accepted, D5): admin cancel refunds 0 and cancels the shipment', async () => {
      const s = await scene();
      const placed = await mAConfirmed('kit-c09');
      await advance(placed, 'ready', await cookOf(s.k1));
      const res = await adminCancel(placed.order.id, {
        refundTo: 'wallet',
      }).expect(200);
      expect((res.body as OrderBody).refunds).toEqual([]);
      expect((await jobOf(placed.order.id)).status).toBe('cancelled');
      expect(await shipments(placed.order.id)).toEqual([
        expect.objectContaining({
          status: 'cancelled',
          codAmountHalalas: 147_500,
        }),
      ]);
    });

    it('KIT-C10 picked_up: admin cancel refunds 72 300 to the card; the job stays picked_up', async () => {
      const s = await scene();
      const placed = await mB('kit-c10');
      await advance(placed, 'picked_up', await cookOf(s.k1));
      const res = await adminCancel(placed.order.id).expect(200);
      expect(refundsOf(res.body as OrderBody)).toEqual([['original', 72_300]]);
      expect((res.body as OrderBody).status).toBe('cancelled');
      expect((await jobOf(placed.order.id)).status).toBe('picked_up');
      expect((await shipments(placed.order.id))[0]?.status).toBe('cancelled');
    });

    it('KIT-C11 replay: the same cancel under the same key refunds 72 300 once', async () => {
      await scene();
      const placed = await unassignedMB('kit-c11');
      const key = randomUUID();
      const first = await customerCancel(placed, 'card', key).expect(200);
      const second = await customerCancel(placed, 'card', key).expect(200);
      expect(second.body).toEqual(first.body);
      expect(refundsOf(await adminOrder(placed.order.id))).toEqual([
        ['original', 72_300],
      ]);
    });

    it('KIT-C12 timeline: each payment and each refund of C02 and C07 once, as the refunds list', async () => {
      const s = await scene();
      const c02 = await mC('kit-c12-c02');
      await customerCancel(c02, 'card').expect(200);
      const c07 = await mB('kit-c12-c07');
      await advance(c07, 'cooking', await cookOf(s.k1));
      await adminCancel(c07.order.id, { refundHalalas: 34_900 }).expect(200);
      const amounts = (body: OrderBody, kind: string) =>
        body.timeline
          .filter((entry) => entry.kind === kind)
          .map((entry) => entry.amountHalalas)
          .sort((a, b) => (a ?? 0) - (b ?? 0));
      const first = await adminOrder(c02.order.id);
      expect(amounts(first, 'wallet_paid')).toEqual([50_000]);
      expect(amounts(first, 'payment_captured')).toEqual([242_500]);
      expect(amounts(first, 'refund_created')).toEqual([50_000, 242_500]);
      const second = await adminOrder(c07.order.id);
      expect(amounts(second, 'payment_captured')).toEqual([72_300]);
      expect(amounts(second, 'refund_created')).toEqual([34_900]);
    });

    it('KIT-C13 cooking, M-E (K1 capacity 5, D4): card 63 500 + wallet 10 000 + 2 000 points back; with 50 000: card 50 000, wallet 0', async () => {
      const s = await scene(5);
      const cook = await cookOf(s.k1);
      const whole = await mE('kit-c13-a');
      await capture(whole);
      await advance(whole, 'cooking', cook);
      expect(await journey.load(s.k1.id, D0)).toBe(4);
      const res = await adminCancel(whole.order.id).expect(200);
      expect(refundsOf(res.body as OrderBody)).toEqual([
        ['original', 63_500],
        ['wallet', 10_000],
      ]);
      expect(await walletOf(whole.customer)).toBe(10_000);
      // The points come back through loyalty's outbox feed, run here twice (idempotent).
      await runPointsFeed(whole.order.id);
      await runPointsFeed(whole.order.id);
      expect(await pointsOf(whole.customer)).toBe(2_000);
      expect(await journey.load(s.k1.id, D0)).toBe(0);

      const part = await mE('kit-c13-b');
      await capture(part);
      await advance(part, 'cooking', cook);
      const partial = await adminCancel(part.order.id, {
        refundHalalas: 50_000,
      }).expect(200);
      expect(refundsOf(partial.body as OrderBody)).toEqual([
        ['original', 50_000],
      ]);
      expect(await walletOf(part.customer)).toBe(0);
    });

    it('KIT-C14 delivered: no cancel after delivery; the job stays picked_up', async () => {
      const s = await scene();
      const placed = await mB('kit-c14');
      await advance(placed, 'delivered', await cookOf(s.k1));
      const res = await adminCancel(placed.order.id).expect(409);
      expect(res.body).toMatchObject({
        code: 'ORDER_TRANSITION_NOT_ALLOWED',
        details: { from: 'delivered', to: 'cancelled' },
      });
      expect((await jobOf(placed.order.id)).status).toBe('picked_up');
    });
  });

  // -------------------------------------------------------------------- roles

  describe('roles', () => {
    /** An admin signed in with a role holding only `permissions`; removed after `work`. */
    async function staffWith(
      permissions: string[],
      work: (staff: TestUser) => Promise<void>,
    ) {
      const role = await journey.prisma.staffRole.create({
        data: {
          nameAr: `دور طبخ ${journey.run} ${permissions.join()}`,
          nameEn: `Cooking role ${journey.run} ${permissions.join()}`,
          permissions,
        },
      });
      try {
        const phone = journey.vendors.phone('kit-staff');
        const user = await journey.app
          .get(UsersService)
          .grantAdminAccess(phone);
        await journey.prisma.staffMember.create({
          data: { userId: user.id, name: 'سارة', roleId: role.id },
        });
        await work(await journey.vendors.signIn(phone, 'admin'));
      } finally {
        await journey.prisma.staffMember.deleteMany({
          where: { roleId: role.id },
        });
        await journey.prisma.staffRole.deleteMany({ where: { id: role.id } });
      }
    }
    const invite = (kitchenId: string, phone: string) =>
      http()
        .post(`/v1/admin/kitchens/${kitchenId}/users`)
        .set(...as(admin))
        .send({ name: 'سالم العتيبي', phone });

    it('KIT-R01 login: an invited kitchen user signs in; me names K1; the principal is K1', async () => {
      const s = await scene();
      const phone = journey.vendors.phone('kit-r01');
      await invite(s.k1.id, phone).expect(201);
      const user = await journey.vendors.signIn(phone, 'kitchen');
      const me = await http()
        .get('/v1/kitchen/me')
        .set(...as(user))
        .expect(200);
      expect(me.body).toMatchObject({
        audience: 'kitchen',
        organisationId: s.k1.id,
        kitchen: {
          id: s.k1.id,
          name: { ar: s.k1.nameAr, en: s.k1.nameEn },
          status: 'active',
        },
      });
    });

    it('KIT-R02 own jobs: K1’s board lists only K1’s jobs', async () => {
      const s = await scene();
      const mine = await mAConfirmed('kit-r02-k1');
      const theirs = await mAConfirmed('kit-r02-k2');
      const theirJob = await jobOf(theirs.order.id);
      await assign(theirJob.id, s.k2.id).expect(200);
      const listed = await board(await cookOf(s.k1));
      expect(listed.items.map((item) => item.id)).toEqual([
        (await jobOf(mine.order.id)).id,
      ]);
    });

    it('KIT-R03 another kitchen’s job and an unassigned one: NOT_FOUND on every kitchen route, unchanged', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const theirs = await mAConfirmed('kit-r03-k2');
      const theirJob = await jobOf(theirs.order.id);
      await assign(theirJob.id, s.k2.id).expect(200);
      const loose = await unassignedMB('kit-r03-none');
      const looseJob = await jobOf(loose.order.id);
      for (const id of [theirJob.id, looseJob.id]) {
        const read = await http()
          .get(`/v1/kitchen/jobs/${id}`)
          .set(...as(cook))
          .expect(404);
        expect(codeOf(read.body)).toBe('NOT_FOUND');
        for (const action of [
          'received',
          'cooking',
          'start',
          'ready',
          'request-courier',
        ]) {
          const res = await kitchenAction(id, action, cook).expect(404);
          expect(codeOf(res.body)).toBe('NOT_FOUND');
        }
      }
      expect((await adminJob(looseJob.id)).status).toBe('unassigned');
    });

    it('KIT-R04 vendor: the kitchen board is FORBIDDEN', async () => {
      const res = await http()
        .get('/v1/kitchen/jobs')
        .set(...as(vendorJ))
        .expect(403);
      expect(codeOf(res.body)).toBe('FORBIDDEN');
    });

    it('KIT-R05 customer: the kitchen and admin kitchen routes are 403', async () => {
      const customer = await journey.customer('kit-r05');
      for (const path of [
        '/v1/kitchen/jobs',
        '/v1/kitchen/me',
        '/v1/admin/kitchens',
      ])
        await http()
          .get(path)
          .set(...as(customer))
          .expect(403);
    });

    it('KIT-R06 kitchen on an admin route: assign is 403', async () => {
      const s = await scene();
      const placed = await mAConfirmed('kit-r06');
      const job = await jobOf(placed.order.id);
      await assign(job.id, s.k1.id, await cookOf(s.k1)).expect(403);
    });

    it('KIT-R07 admin without the kitchens area: PERMISSION_DENIED naming it', async () => {
      await staffWith(['orders'], async (staff) => {
        for (const [method, path] of [
          ['get', '/v1/admin/kitchens'],
          ['get', '/v1/admin/dishes'],
          ['get', '/v1/admin/cooking-jobs'],
          ['put', `/v1/admin/products/${p1}/cooking`],
        ] as const) {
          const call =
            method === 'get'
              ? http().get(path)
              : http().put(path).send({ cookOptions: [] });
          const res = await call.set(...as(staff)).expect(403);
          // Reading dishes also takes the `catalog` area (§1): the denial may name either.
          if (path === '/v1/admin/dishes')
            expect(codeOf(res.body)).toBe('PERMISSION_DENIED');
          else
            expect(res.body).toMatchObject({
              code: 'PERMISSION_DENIED',
              details: { permission: 'kitchens' },
            });
        }
      });
    });

    it('KIT-R08 deactivated user: the old token ACCOUNT_DISABLED on the next call; refresh REFRESH_TOKEN_INVALID; the code OTP_INVALID', async () => {
      const s = await scene();
      const phone = journey.vendors.phone('kit-r08');
      const invited = await invite(s.k1.id, phone).expect(201);
      const user = await journey.vendors.signIn(phone, 'kitchen');
      await board(user);
      await http()
        .patch(
          `/v1/admin/kitchens/${s.k1.id}/users/${(invited.body as { id: string }).id}`,
        )
        .set(...as(admin))
        .send({ isActive: false })
        .expect(200);
      const old = await http()
        .get('/v1/kitchen/jobs')
        .set(...as(user))
        .expect(403);
      expect(codeOf(old.body)).toBe('ACCOUNT_DISABLED');
      const refreshed = await journey.vendors
        .refresh(user.refreshToken)
        .expect(401);
      expect(codeOf(refreshed.body)).toBe('REFRESH_TOKEN_INVALID');
      // The sign-in's code was stamped by the database clock, not the suite's fixed
      // one, so its 60 s resend wait would never pass: remove it before asking again.
      await journey.prisma.otpChallenge.deleteMany({
        where: { phone, audience: 'kitchen' },
      });
      await http()
        .post('/v1/public/auth/otp/request')
        .send({ phone, audience: 'kitchen' })
        .expect(200);
      const otp = await http()
        .post('/v1/public/auth/otp/verify')
        .send({
          phone,
          audience: 'kitchen',
          code: '000000',
          devicePlatform: 'ios',
        })
        .expect(422);
      expect(codeOf(otp.body)).toBe('OTP_INVALID');
    });

    it('KIT-R09 kitchen paused: skipped for a new order; its users keep working its job; assign refused KITCHEN_PAUSED', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const kept = await mAConfirmed('kit-r09-kept');
      const keptJob = await jobOf(kept.order.id);
      await advance(kept, 'meat_sent', cook);
      await journey.prisma.kitchen.update({
        where: { id: s.k1.id },
        data: { status: 'paused' },
      });
      const fresh = await mAConfirmed('kit-r09-new');
      const freshJob = await jobOf(fresh.order.id);
      expect(freshJob.kitchen?.id).toBe(s.k2.id);
      await kitchenAction(keptJob.id, 'received', cook).expect(200);
      expect(await adminJob(keptJob.id)).toMatchObject({
        status: 'received',
        kitchen: { id: s.k1.id },
      });
      const res = await assign(freshJob.id, s.k1.id).expect(409);
      expect(codeOf(res.body)).toBe('KITCHEN_PAUSED');
    });

    it('KIT-R10 second kitchen: KITCHEN_ACCESS_ALREADY_HELD at K2, STAFF_ALREADY_EXISTS at K1 again', async () => {
      const s = await scene();
      const phone = journey.vendors.phone('kit-r10');
      await invite(s.k1.id, phone).expect(201);
      const held = await invite(s.k2.id, phone).expect(409);
      expect(codeOf(held.body)).toBe('KITCHEN_ACCESS_ALREADY_HELD');
      const again = await invite(s.k1.id, phone).expect(409);
      expect(codeOf(again.body)).toBe('STAFF_ALREADY_EXISTS');
    });
  });

  // --------------------------------------------------------------- flag off

  describe('flag kitchens off', () => {
    async function off(work: () => Promise<void>) {
      await journey.setFlags({ kitchens: false });
      await invalidate();
      try {
        await work();
      } finally {
        await journey.setFlags({ kitchens: true });
        await invalidate();
      }
    }

    it('KIT-F01 API off: every kitchens route is FEATURE_DISABLED', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const id = randomUUID();
      await off(async () => {
        const calls: [string, () => request.Test][] = [
          [
            '/v1/kitchen/jobs',
            () =>
              http()
                .get('/v1/kitchen/jobs')
                .set(...as(cook)),
          ],
          [
            `/v1/kitchen/jobs/${id}/ready`,
            () => kitchenAction(id, 'ready', cook),
          ],
          [
            '/v1/admin/kitchens',
            () =>
              http()
                .get('/v1/admin/kitchens')
                .set(...as(admin)),
          ],
          [
            '/v1/admin/dishes',
            () =>
              http()
                .get('/v1/admin/dishes')
                .set(...as(admin)),
          ],
          [
            '/v1/admin/cooking-jobs',
            () =>
              http()
                .get('/v1/admin/cooking-jobs')
                .set(...as(admin)),
          ],
          [
            `/v1/admin/products/${p1}/cooking`,
            () =>
              http()
                .put(`/v1/admin/products/${p1}/cooking`)
                .set(...as(admin))
                .send({
                  cookOptions: [{ dishId: dm, extraPriceHalalas: DM_EXTRA }],
                }),
          ],
          ['/v1/public/dishes', () => http().get('/v1/public/dishes')],
        ];
        for (const [path, call] of calls) {
          const res = await call();
          expect([path, res.status, res.body]).toEqual([
            path,
            404,
            expect.objectContaining({
              code: 'FEATURE_DISABLED',
              details: { feature: 'kitchens' },
            }),
          ]);
        }
      });
    });

    it('KIT-F02 catalog off: P2 is NOT_FOUND and the dish filter finds nothing', async () => {
      await scene();
      await off(async () => {
        const res = await http().get(`/v1/public/products/${p2}`).expect(404);
        expect(codeOf(res.body)).toBe('NOT_FOUND');
        const list = await http()
          .get('/v1/public/products')
          .query({ dishId: dp })
          .expect(200);
        expect((list.body as { items: unknown[] }).items).toEqual([]);
      });
    });

    it('KIT-F03 cook option off: P1 at 120 000 with no cooking fields; a cook line FEATURE_DISABLED', async () => {
      await scene();
      await off(async () => {
        const res = await http().get(`/v1/public/products/${p1}`).expect(200);
        expect(res.body).toMatchObject({
          cookOptions: [],
          servesPeople: null,
          cookReadyDate: null,
          readyInMinutes: null,
          cookAvailability: null,
          sizes: [expect.objectContaining({ priceHalalas: P1_PRICE })],
        });
        const customer = await journey.customer('kit-f03');
        const added = await add(customer, mALine()).expect(404);
        expect(codeOf(added.body)).toBe('FEATURE_DISABLED');
      });
    });

    it('KIT-F04 cart in flight: the cook line turns unavailable, no checkout, no order', async () => {
      await scene();
      const customer = await cartWith('kit-f04', [mALine()]);
      await off(async () => {
        const body = await cart(customer);
        expect(body.canCheckout).toBe(false);
        expect(body.lines).toEqual([
          expect.objectContaining({ isAvailable: false }),
        ]);
        expect(body.issues).toEqual([
          expect.objectContaining({ code: 'ITEM_UNAVAILABLE' }),
        ]);
        const res = await placeCall(customer, { paymentMethod: 'cod' });
        expect(res.status).toBeGreaterThanOrEqual(400);
        const list = await http()
          .get('/v1/customer/orders')
          .set(...as(customer))
          .expect(200);
        expect((list.body as { items: unknown[] }).items).toEqual([]);
      });
    });

    it('KIT-F05 order in flight: kitchen routes off, the order shows no job but keeps its cook, the admin cancel works', async () => {
      const s = await scene();
      const cook = await cookOf(s.k1);
      const placed = await mB('kit-f05');
      await advance(placed, 'cooking', cook);
      const cooked = await mAConfirmed('kit-f05-cook');
      await off(async () => {
        const board = await http()
          .get('/v1/kitchen/jobs')
          .set(...as(cook))
          .expect(404);
        expect(codeOf(board.body)).toBe('FEATURE_DISABLED');
        expect(
          (await order('customer', placed.customer, placed.order.id))
            .cookingJob,
        ).toBeNull();
        const cookItem = (
          await order('customer', cooked.customer, cooked.order.id)
        ).items[0];
        expect(cookItem?.cook?.id).toBe(dm);
        expect(await attention()).toBe(0);
        const res = await adminCancel(placed.order.id, {
          refundHalalas: 34_900,
        }).expect(200);
        expect(refundsOf(res.body as OrderBody)).toEqual([
          ['original', 34_900],
        ]);
      });
    });

    it('KIT-F09 sign out with the flag off: me answers kitchen null; logout-all ends the sessions', async () => {
      const s = await scene();
      const cook = await journey.kitchenUser(s.k1.id);
      await off(async () => {
        const me = await http()
          .get('/v1/kitchen/me')
          .set(...as(cook))
          .expect(200);
        expect(me.body).toMatchObject({ kitchen: null });
        const out = await http()
          .post('/v1/kitchen/auth/logout-all')
          .set(...as(cook));
        expect(out.status).toBeLessThan(300);
        await journey.vendors.refresh(cook.refreshToken).expect(401);
      });
    });
  });
});
