import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { Money } from '@common/money/money';
import { CLOCK } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { ProcessFinanceFeedUseCase } from '@modules/finance/application/process-finance-feed.use-case';
import { SchedulePayoutsUseCase } from '@modules/finance/application/schedule-payouts.use-case';
import { WEEKDAYS } from '@modules/finance/domain/weekdays.constants';
import { RefundOrderUseCase } from '@modules/refunds';
import { ApplyOrderPointsUseCase } from '@modules/loyalty/application/apply-order-points.use-case';
import { ProcessOrderPointsFeedUseCase } from '@modules/loyalty/application/process-order-points-feed.use-case';
import { OutboxOrderPointsFeed } from '@modules/loyalty/infrastructure/outbox-order-points-feed';
import { OutboxStore } from '@infra/database/outbox-store';
import { createHttpApp } from './support/create-http-app';
import { TestClock } from './support/test-clock';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type EntryBody = {
  kind: string;
  orderId: string | null;
  salesHalalas: number;
  commissionHalalas: number;
  netHalalas: number;
  balanceAfterHalalas: number;
  settled: boolean;
};

/**
 * Finance end to end (FIN-API-1): an order collected through the real transition route
 * reaches the store's ledger through the outbox with Jazlah's commission; a wallet
 * refund through the refunds module takes its share back; both once however often the
 * feed runs. Then the admin and vendor routes; a weekly payout scheduled on the payout
 * day, marked paid and written to the ledger, which settles the entries it covers (FIN-API-2);
 * the reports; the `finance` flag and permission, and the audited settings. The flag sits on the shared settings row and the settings row
 * is this suite's alone, so it runs in the serial phase and puts both back.
 */
describe('Finance (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let owner: TestUser;
  let customer: TestUser;
  let vendorId: string;
  let orderId: string;
  const laterOrderIds: string[] = [];
  let savedFeatures: unknown = {};
  let savedSettings: unknown;
  const clock = new TestClock();
  const tag = randomUUID().slice(0, 8);

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: CLOCK, useValue: clock },
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, storage);
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    savedSettings = await prisma.financeSettings.findUnique({
      where: { singleton: true },
    });
    await setFlag(true);
    const vendor = await journey.approvedVendor('finance');
    admin = vendor.admin;
    owner = vendor.owner;
    vendorId = vendor.vendorId;
    customer = await journey.customer('finance');
  });

  afterAll(async () => {
    if (app === undefined) return;
    // The ledger is insert-only in the application; a test removes its own rows.
    await prisma.vendorPayout.deleteMany({ where: { vendorId } });
    await prisma.vendorLedgerEntry.deleteMany({
      where: { account: { vendorId } },
    });
    await prisma.vendorAccount.deleteMany({ where: { vendorId } });
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: customer?.userId } },
    });
    await prisma.pointsTransaction.deleteMany({
      where: { userId: customer?.userId },
    });
    await prisma.pointsAccount.deleteMany({
      where: { userId: customer?.userId },
    });
    await prisma.wallet.deleteMany({ where: { userId: customer?.userId } });
    await prisma.paymentLedgerEntry.deleteMany({
      where: { payment: { order: { vendorId } } },
    });
    await prisma.orderRefund.deleteMany({ where: { order: { vendorId } } });
    await prisma.payment.deleteMany({ where: { order: { vendorId } } });
    for (const id of [orderId, ...laterOrderIds]) {
      await prisma.outboxEvent.deleteMany({
        where: { payload: { path: ['orderId'], equals: id ?? '' } },
      });
    }
    // The hourly run caps payouts as the system (no actor).
    await prisma.auditLog.deleteMany({
      where: {
        action: 'finance.payout.capped',
        metadata: { path: ['vendorId'], equals: vendorId ?? '' },
      },
    });
    await prisma.auditLog.deleteMany({
      where: {
        actorId: admin?.userId,
        OR: [
          { action: { startsWith: 'finance.' } },
          { action: { startsWith: 'refunds.' } },
          { action: { startsWith: 'orders.' } },
        ],
      },
    });
    await prisma.order.deleteMany({ where: { vendorId } });
    await prisma.financeSettings.deleteMany({});
    if (savedSettings !== null)
      await prisma.financeSettings.create({
        data: savedSettings as Parameters<
          typeof prisma.financeSettings.create
        >[0]['data'],
      });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await journey.cleanUp();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = jsonb_set("features", '{finance}', ${on ? 'true' : 'false'}::jsonb)
    WHERE "singleton"`;
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;
  const runFeed = () => app.get(ProcessFinanceFeedUseCase).execute();
  /** Loyalty's feed, as its job runs it, over this suite's order only (entries other suites left stay theirs). */
  const runPointsFeed = () => {
    const store = app.get(OutboxStore);
    const ours = {
      pending: async () =>
        (await store.pending('loyalty.order-points')).filter(
          (row) => (row.payload as { orderId?: string }).orderId === orderId,
        ),
      complete: (id: string) => store.complete(id),
    } as unknown as OutboxStore;
    return new ProcessOrderPointsFeedUseCase(
      new OutboxOrderPointsFeed(ours),
      app.get(ApplyOrderPointsUseCase),
    ).execute();
  };
  const entries = async () =>
    (
      (
        await http()
          .get('/v1/vendor/earnings/entries')
          .set('Authorization', as(owner))
          .expect(200)
      ).body as { items: EntryBody[] }
    ).items;

  /** A pickup order of the customer, ready: 736.00 SAR of items (640.00 without VAT), 12.5%. */
  async function readyOrder(suffix = ''): Promise<string> {
    const saved = await prisma.order.create({
      data: {
        number: `JZ-FIN-${tag}${suffix}`,
        userId: customer.userId,
        vendorId,
        status: 'ready',
        orderType: 'ready_meat',
        fulfilmentMethod: 'pickup',
        fulfilmentDate: new Date('2026-12-20T00:00:00Z'),
        paymentMethod: 'mada',
        subtotalHalalas: 73_600n,
        vatHalalas: 9_600n,
        totalHalalas: 73_600n,
        deliveryFeeHalalas: 0,
        commissionBasisPoints: 1250,
        customerName: 'Customer',
        customerPhone: customer.phone,
        vendorSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          phone: null,
          location: null,
          city: null,
        },
        pickupSnapshot: {
          name: { ar: 'متجر', en: 'Store' },
          address: null,
          location: null,
          phone: null,
          hours: null,
        },
        history: { create: [{ toStatus: 'ready', actorType: 'vendor' }] },
      },
    });
    await prisma.payment.create({
      data: {
        orderId: saved.id,
        provider: 'fake',
        method: 'mada',
        amountHalalas: 73_600n,
        status: 'captured',
        providerRef: `finance-${tag}${suffix}`,
        idempotencyKey: randomUUID(),
      },
    });
    return saved.id;
  }

  it('records a collected order’s sale and Jazlah’s commission, once', async () => {
    orderId = await readyOrder();
    await http()
      .post(`/v1/admin/orders/${orderId}/transition`)
      .set('Authorization', as(admin))
      .send({ to: 'collected' })
      .expect(200);

    await runFeed();
    await runFeed();

    // 64000 × 12.5% = 8000.
    expect(await entries()).toEqual([
      expect.objectContaining({
        kind: 'sale',
        orderId,
        salesHalalas: 64_000,
        commissionHalalas: -8_000,
        netHalalas: 56_000,
        balanceAfterHalalas: 56_000,
        settled: false,
      }),
    ]);
  });

  it('takes a refund’s share back, once', async () => {
    await app.get(RefundOrderUseCase).execute({
      orderId,
      amount: Money.of(11_500),
      destination: 'wallet',
      reason: 'قطعة ناقصة',
      actorId: null,
      idempotencyKey: `finance-${tag}`,
    });

    await runFeed();
    await runFeed();

    const [refund, sale] = await entries();
    expect(sale?.kind).toBe('sale');
    // 10000 without VAT, 1250 of commission given back.
    expect(refund).toMatchObject({
      kind: 'refund',
      orderId,
      salesHalalas: -10_000,
      commissionHalalas: 1_250,
      netHalalas: -8_750,
      balanceAfterHalalas: 47_250,
    });
  });

  it('takes back the points the refund reaches of what the collected order earned, once', async () => {
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = jsonb_set("features", '{loyalty}', 'true'::jsonb)
      WHERE "singleton"`;
    await runPointsFeed();
    await runPointsFeed();

    const rows = await prisma.pointsTransaction.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
    });
    const earned = rows[0]?.points ?? 0;
    expect(earned).toBeGreaterThan(0);
    // 11,500 of the 73,600 of items refunded, rounded down.
    expect(rows.map((row) => [row.type, row.points])).toEqual([
      ['earn', earned],
      ['reversal', -Math.floor((11_500 * earned) / 73_600)],
    ]);
    expect(rows[1]?.idempotencyKey).toMatch(/^reversal:refund:/);
  });

  it('answers the store’s earnings and the admin’s totals and balances', async () => {
    // Riyadh days around now, so the entries just recorded are inside whatever the UTC date.
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const earnings = await http()
      .get('/v1/vendor/earnings')
      .query({ from: day(-1), to: day(1) })
      .set('Authorization', as(owner))
      .expect(200);
    expect(earnings.body).toMatchObject({
      balanceHalalas: 47_250,
      commissionBasisPoints: 1250,
      current: {
        salesHalalas: 54_000,
        commissionHalalas: 6_750,
        netHalalas: 47_250,
        completedOrders: 1,
      },
      nextPayout: { amountHalalas: 47_250 },
    });

    const balances = await http()
      .get('/v1/admin/finance/balances')
      .query({ status: 'ready', limit: 50 })
      .set('Authorization', as(admin))
      .expect(200);
    expect(
      (balances.body as { items: { vendorId: string }[] }).items,
    ).toContainEqual(
      expect.objectContaining({
        vendorId,
        salesHalalas: 54_000,
        commissionHalalas: 6_750,
        balanceHalalas: 47_250,
        status: 'ready',
      }),
    );

    const summary = await http()
      .get('/v1/admin/finance/summary')
      .query({ from: day(-1), to: day(1) })
      .set('Authorization', as(admin))
      .expect(200);
    expect(
      (summary.body as { vendorDuesHalalas: number }).vendorDuesHalalas,
    ).toBeGreaterThanOrEqual(47_250);

    const drill = await http()
      .get(`/v1/admin/finance/vendors/${vendorId}/entries`)
      .set('Authorization', as(admin))
      .expect(200);
    expect((drill.body as { items: unknown[] }).items).toHaveLength(2);
    await http()
      .get(`/v1/admin/finance/vendors/${randomUUID()}/entries`)
      .set('Authorization', as(admin))
      .expect(404);
  });

  it('exports the store’s entries of at most 31 days as CSV, oldest first', async () => {
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const response = await http()
      .get('/v1/vendor/earnings/export')
      .query({ from: day(-1), to: day(1) })
      .set('Authorization', as(owner))
      .expect(200);
    const body = response.body as { fileName: string; content: string };
    expect(body.fileName).toBe(`jazlah-earnings-${day(-1)}-${day(1)}.csv`);
    const [header, sale, refund, end] = body.content.split('\r\n');
    expect(header).toBe(
      '\uFEFFالوقت,النوع,رقم الطلب,المرجع,المبيعات (ر.س),العمولة (ر.س),الصافي (ر.س),الرصيد بعدها (ر.س),مسوّاة',
    );
    expect(sale).toMatch(
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2},بيع,.*,640\.00,-80\.00,560\.00,560\.00,لا$/,
    );
    expect(refund).toMatch(/,استرداد,.*,-100\.00,12\.50,-87\.50,472\.50,لا$/);
    expect(end).toBe('');
    const english = await http()
      .get('/v1/vendor/earnings/export')
      .query({ from: day(-1), to: day(1), lang: 'en' })
      .set('Authorization', as(owner))
      .expect(200);
    const [enHeader, enSale] = (
      english.body as { content: string }
    ).content.split('\r\n');
    expect(enHeader?.startsWith('\uFEFFTime,Kind,Order number,')).toBe(true);
    expect(enSale).toMatch(/,Sale,.*,640\.00,-80\.00,560\.00,560\.00,No$/);

    // 31 days with both counted pass, 32 fail (QA M-14).
    await http()
      .get('/v1/vendor/earnings/export')
      .query({ from: '2026-11-01', to: '2026-12-01' })
      .set('Authorization', as(owner))
      .expect(200);
    const tooLong = await http()
      .get('/v1/vendor/earnings/export')
      .query({ from: '2026-11-01', to: '2026-12-02' })
      .set('Authorization', as(owner))
      .expect(400);
    expect(tooLong.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await http()
      .get('/v1/vendor/earnings/export')
      .query({ from: day(-1), to: day(1) })
      .set('Authorization', as(admin))
      .expect(403);
    await http()
      .get('/v1/vendor/earnings/export')
      .query({ from: day(-1), to: day(1) })
      .expect(401);
  });

  it('settles only the paid payout’s period: not a sale on its payout day before its run (QA R-M-3)', async () => {
    // As the hourly run on the payout day, after the sale and the refund, would make it.
    const today = RiyadhCalendar.dateOf(clock.now());
    const made = await prisma.vendorPayout.create({
      data: {
        vendorId,
        amountHalalas: 1n,
        status: 'paid',
        periodStart: new Date(`${RiyadhCalendar.addDays(today, -7)}T00:00:00Z`),
        periodEnd: new Date(`${RiyadhCalendar.addDays(today, -1)}T00:00:00Z`),
        scheduledFor: new Date(`${today}T00:00:00Z`),
        transferRef: 'TRX-FIN-R-M-3',
        paidAt: new Date(),
        paidById: admin.userId,
      },
    });
    try {
      expect((await entries()).map((entry) => entry.settled)).toEqual([
        false,
        false,
      ]);
    } finally {
      await prisma.vendorPayout.delete({ where: { id: made.id } });
    }
  });

  it('schedules a payout on the payout day; marking it paid settles the entries', async () => {
    // The run at 00:05 Riyadh (21:05 UTC, still the day before in UTC) on the payout
    // day schedules this store's balance for that Riyadh day. The entries were recorded
    // today, so the payout day is tomorrow: a payout settles the week up to its day (M-7).
    const today = RiyadhCalendar.dateOf(clock.now());
    const day = RiyadhCalendar.addDays(today, 1);
    await prisma.financeSettings.upsert({
      where: { singleton: true },
      create: {
        defaultCommissionBasisPoints: 1200,
        payoutDay: WEEKDAYS[RiyadhCalendar.dayOfWeek(day)],
      },
      update: { payoutDay: WEEKDAYS[RiyadhCalendar.dayOfWeek(day)] },
    });
    clock.set(new Date(`${day}T00:05:00+03:00`));
    try {
      await app.get(SchedulePayoutsUseCase).execute();
      await app.get(SchedulePayoutsUseCase).execute();
    } finally {
      clock.set(new Date());
    }

    const listed = await http()
      .get('/v1/admin/payouts')
      .query({ vendorId, status: 'scheduled' })
      .set('Authorization', as(admin))
      .expect(200);
    const items = (listed.body as { items: { id: string }[] }).items;
    expect(items).toEqual([
      expect.objectContaining({
        vendorId,
        amountHalalas: 47_250,
        status: 'scheduled',
        scheduledFor: day,
        // The store's first payout starts at its first entry (QA R-M-4).
        periodStart: today,
        periodEnd: RiyadhCalendar.addDays(day, -1),
        transferRef: null,
        paidBy: null,
      }),
    ]);
    const payoutId = items[0].id;
    // QA R-M-4: the store's earnings in the payout's period net to the payout.
    const period = await http()
      .get('/v1/vendor/earnings/export')
      .query({ from: today, to: RiyadhCalendar.addDays(day, -1), lang: 'en' })
      .set('Authorization', as(owner))
      .expect(200);
    const rows = (period.body as { content: string }).content
      .split('\r\n')
      .slice(1, -1);
    expect(
      rows.reduce(
        (sum, row) => sum + Number(row.split(',')[6]?.replace('.', '')),
        0,
      ),
    ).toBe(47_250);

    await http()
      .post(`/v1/admin/payouts/${payoutId}/mark-paid`)
      .set('Authorization', as(admin))
      .send({
        transferRef: 'TRX-FIN-1',
        paidAt: new Date(Date.now() + 86_400_000).toISOString(),
      })
      .expect(400);
    const paid = await http()
      .post(`/v1/admin/payouts/${payoutId}/mark-paid`)
      .set('Authorization', as(admin))
      .send({ transferRef: 'TRX-FIN-1', paidAt: new Date().toISOString() })
      .expect(200);
    expect(paid.body).toMatchObject({
      id: payoutId,
      status: 'paid',
      transferRef: 'TRX-FIN-1',
      paidBy: { id: admin.userId },
    });
    const again = await http()
      .post(`/v1/admin/payouts/${payoutId}/mark-paid`)
      .set('Authorization', as(admin))
      .send({ transferRef: 'TRX-FIN-2', paidAt: new Date().toISOString() })
      .expect(409);
    expect(again.body).toMatchObject({
      code: 'PAYOUT_NOT_PAYABLE',
      details: { status: 'paid' },
    });
    await http()
      .post(`/v1/admin/payouts/${randomUUID()}/mark-paid`)
      .set('Authorization', as(admin))
      .send({ transferRef: 'TRX-FIN-3', paidAt: new Date().toISOString() })
      .expect(404);

    const [payout, ...rest] = await entries();
    expect(payout).toMatchObject({
      kind: 'payout',
      netHalalas: -47_250,
      balanceAfterHalalas: 0,
      settled: true,
    });
    expect(rest.map((entry) => entry.settled)).toEqual([true, true]);

    const mine = await http()
      .get('/v1/vendor/payouts')
      .set('Authorization', as(owner))
      .expect(200);
    expect((mine.body as { items: unknown[] }).items).toEqual([
      expect.objectContaining({ id: payoutId, status: 'paid' }),
    ]);
    expect(
      await prisma.auditLog.count({
        where: { action: 'finance.payout.paid', actorId: admin.userId },
      }),
    ).toBe(1);
  });

  it('exports the paid payout of at most 31 days as CSV, by store', async () => {
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const range = { from: day(-14), to: day(1) };
    const response = await http()
      .get('/v1/admin/payouts/export')
      .query({ ...range, vendorId, status: 'paid' })
      .set('Authorization', as(admin))
      .expect(200);
    const body = response.body as { fileName: string; content: string };
    expect(body.fileName).toBe(`jazlah-payouts-${range.from}-${range.to}.csv`);
    const [header, row, end] = body.content.split('\r\n');
    expect(header).toBe(
      '\uFEFFرقم التحويل,المتجر,معرّف المتجر,بداية الفترة,نهاية الفترة,موعد التحويل,المبلغ (ر.س),الحالة,آخر 4 من الآيبان,مرجع التحويل,وقت التحويل,حوّله',
    );
    expect(row).toContain(`,${vendorId},`);
    // paidBy is the admin's staff name; this admin has none (before #618 it stays empty).
    expect(row).toMatch(
      /,472\.50,تم التحويل,[^,]*,TRX-FIN-1,\d{4}-\d{2}-\d{2} \d{2}:\d{2},[^,]*$/,
    );
    expect(end).toBe('');

    const none = await http()
      .get('/v1/admin/payouts/export')
      .query({ ...range, vendorId, status: 'scheduled' })
      .set('Authorization', as(admin))
      .expect(200);
    expect(
      (none.body as { content: string }).content.split('\r\n'),
    ).toHaveLength(2);
    const tooLong = await http()
      .get('/v1/admin/payouts/export')
      .query({ from: '2026-11-01', to: '2026-12-02' }) // 32 days
      .set('Authorization', as(admin))
      .expect(400);
    expect(tooLong.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    await http()
      .get('/v1/admin/payouts/export')
      .query(range)
      .set('Authorization', as(owner))
      .expect(403);
    await http().get('/v1/admin/payouts/export').query(range).expect(401);
  });

  it('answers the sales, VAT and cash on delivery reports', async () => {
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const range = { from: day(-1), to: day(1) };
    const byVendor = await http()
      .get('/v1/admin/reports/sales')
      .query({ ...range, groupBy: 'vendor' })
      .set('Authorization', as(admin))
      .expect(200);
    expect((byVendor.body as { rows: { key: string }[] }).rows).toContainEqual(
      expect.objectContaining({
        key: vendorId,
        orders: 1,
        salesHalalas: 54_000,
        commissionHalalas: 6_750,
      }),
    );
    const byDay = await http()
      .get('/v1/admin/reports/sales')
      .query({ ...range, groupBy: 'day' })
      .set('Authorization', as(admin))
      .expect(200);
    expect((byDay.body as { rows: unknown[] }).rows).toHaveLength(3);

    const vat = await http()
      .get('/v1/admin/reports/vat')
      .query(range)
      .set('Authorization', as(admin))
      .expect(200);
    expect((vat.body as { rows: unknown[] }).rows).toHaveLength(3);
    expect(vat.body).toMatchObject({ orders: expect.any(Number) as number });
    expect(
      (vat.body as { vatHalalas: number }).vatHalalas,
    ).toBeGreaterThanOrEqual(9_600);

    const cod = await http()
      .get('/v1/admin/reports/cod')
      .query(range)
      .set('Authorization', as(admin))
      .expect(200);
    const totals = cod.body as {
      collectedHalalas: number;
      settledHalalas: number;
      pendingHalalas: number;
    };
    expect(totals.pendingHalalas).toBe(
      totals.collectedHalalas - totals.settledHalalas,
    );
    await http()
      .get('/v1/admin/reports/sales')
      .query(range)
      .set('Authorization', as(admin))
      .expect(400);
  });

  it('exports the sales and VAT reports as CSV, with their total rows', async () => {
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const range = { from: day(-1), to: day(1) };
    const report = await http()
      .get('/v1/admin/reports/sales')
      .query({ ...range, groupBy: 'vendor' })
      .set('Authorization', as(admin))
      .expect(200);
    const total = (
      report.body as {
        total: {
          orders: number;
          salesHalalas: number;
          commissionHalalas: number;
        };
      }
    ).total;
    const sales = await http()
      .get('/v1/admin/reports/sales/export')
      .query({ ...range, groupBy: 'vendor' })
      .set('Authorization', as(admin))
      .expect(200);
    const salesBody = sales.body as { fileName: string; content: string };
    expect(salesBody.fileName).toBe(
      `jazlah-sales-vendor-${range.from}-${range.to}.csv`,
    );
    const salesLines = salesBody.content.split('\r\n');
    expect(salesLines[0]).toBe(
      '\uFEFFاليوم أو المتجر,البائع,الطلبات,المبيعات (ر.س),العمولة (ر.س)',
    );
    expect(salesLines).toContainEqual(
      expect.stringMatching(
        new RegExp(`^${vendorId},[^,]+,1,540\\.00,67\\.50$`),
      ),
    );
    const sar = (halalas: number) => (halalas / 100).toFixed(2);
    expect(salesLines.at(-2)).toBe(
      `الإجمالي,,${total.orders},${sar(total.salesHalalas)},${sar(total.commissionHalalas)}`,
    );
    await http()
      .get('/v1/admin/reports/sales/export')
      .query(range)
      .set('Authorization', as(admin))
      .expect(400);

    const vat = await http()
      .get('/v1/admin/reports/vat/export')
      .query(range)
      .set('Authorization', as(admin))
      .expect(200);
    const vatBody = vat.body as { fileName: string; content: string };
    expect(vatBody.fileName).toBe(`jazlah-vat-${range.from}-${range.to}.csv`);
    const vatLines = vatBody.content.split('\r\n');
    expect(vatLines[0]).toBe(
      '\uFEFFاليوم,الطلبات,الإجمالي شامل الضريبة (ر.س),ضريبة القيمة المضافة (ر.س),المسترد شامل الضريبة (ر.س),ضريبة المسترد (ر.س),صافي الضريبة (ر.س)',
    );
    expect(vatLines.slice(1, 4).map((line) => line.slice(0, 10))).toEqual([
      day(-1),
      day(0),
      day(1),
    ]);
    expect(vatLines[4]).toMatch(/^الإجمالي,\d+(,-?\d+\.\d{2}){5}$/);
    expect(vatLines[5]).toBe('');
    await http()
      .get('/v1/admin/reports/vat/export')
      .query(range)
      .set('Authorization', as(owner))
      .expect(403);
  });

  it('takes the refunds made in the days off the output VAT, to the halala (QA M-8)', async () => {
    const today = RiyadhCalendar.dateOf(new Date());
    const range = { from: today, to: today };
    type Vat = {
      rows: { date: string; refundedHalalas: number; netVatHalalas: number }[];
      vatHalalas: number;
      refundedHalalas: number;
      refundedVatHalalas: number;
      netVatHalalas: number;
    };
    const report = async () =>
      (
        await http()
          .get('/v1/admin/reports/vat')
          .query(range)
          .set('Authorization', as(admin))
          .expect(200)
      ).body as Vat;
    const before = await report();
    // The 115.00 refund of the collected order (earlier test) is today's: 15.00 VAT.
    expect(before.refundedHalalas).toBeGreaterThanOrEqual(11_500);
    expect(before.refundedVatHalalas).toBeGreaterThanOrEqual(1_500);

    // Another refund of the collected order counts (23.00 → 3.00 VAT); a failed one and
    // one of an order never handed over do not. Rows only: the ledger is left alone.
    const notHandedOver = await readyOrder('-VAT');
    laterOrderIds.push(notHandedOver);
    const refund = (
      id: string,
      amountHalalas: bigint,
      status: 'succeeded' | 'failed',
    ) =>
      prisma.orderRefund.create({
        data: {
          orderId: id,
          userId: customer.userId,
          amountHalalas,
          destination: 'wallet',
          status,
          reason: 'e2e VAT',
        },
      });
    const made = [
      await refund(orderId, 2_300n, 'succeeded'),
      await refund(orderId, 4_600n, 'failed'),
      await refund(notHandedOver, 5_750n, 'succeeded'),
    ];
    try {
      const after = await report();
      expect(after.refundedHalalas - before.refundedHalalas).toBe(2_300);
      expect(after.refundedVatHalalas - before.refundedVatHalalas).toBe(300);
      expect(after.netVatHalalas).toBe(
        after.vatHalalas - after.refundedVatHalalas,
      );
      expect(after.rows).toEqual([
        expect.objectContaining({
          date: today,
          refundedHalalas: after.refundedHalalas,
          netVatHalalas: after.netVatHalalas,
        }),
      ]);

      const csv = await http()
        .get('/v1/admin/reports/vat/export')
        .query({ ...range, lang: 'en' })
        .set('Authorization', as(admin))
        .expect(200);
      const [header, row, totalRow] = (
        csv.body as { content: string }
      ).content.split('\r\n');
      const sar = (halalas: number) => (halalas / 100).toFixed(2);
      expect(header).toBe(
        '\uFEFFDay,Orders,Total incl. VAT (SAR),VAT (SAR),Refunded incl. VAT (SAR),Refunds VAT (SAR),Net VAT (SAR)',
      );
      expect(row?.startsWith(`${today},`)).toBe(true);
      expect(
        totalRow?.endsWith(
          `,${sar(after.refundedHalalas)},${sar(after.refundedVatHalalas)},${sar(after.netVatHalalas)}`,
        ),
      ).toBe(true);
    } finally {
      await prisma.orderRefund.deleteMany({
        where: { id: { in: made.map((row) => row.id) } },
      });
    }
  });

  it('refuses the routes while the flag is off, but not the settings', async () => {
    await setFlag(false);
    try {
      const response = await http()
        .get('/v1/vendor/earnings/entries')
        .set('Authorization', as(owner))
        .expect(404);
      expect(response.body).toMatchObject({ code: 'FEATURE_DISABLED' });
      await http()
        .get('/v1/vendor/earnings/export')
        .query({ from: '2026-12-01', to: '2026-12-02' })
        .set('Authorization', as(owner))
        .expect(404);
      await http()
        .get('/v1/admin/finance/balances')
        .set('Authorization', as(admin))
        .expect(404);
      await http()
        .get('/v1/admin/payouts')
        .set('Authorization', as(admin))
        .expect(404);
      for (const path of [
        '/v1/admin/payouts/export',
        '/v1/admin/reports/sales/export',
        '/v1/admin/reports/vat/export',
      ]) {
        await http()
          .get(path)
          .query({ from: '2026-12-01', to: '2026-12-02', groupBy: 'day' })
          .set('Authorization', as(admin))
          .expect(404);
      }
      await http()
        .get('/v1/admin/finance/settings')
        .set('Authorization', as(admin))
        .expect(200);
    } finally {
      await setFlag(true);
    }
  });

  it('refuses another audience and invalid input', async () => {
    await http()
      .get('/v1/admin/finance/balances')
      .set('Authorization', as(owner))
      .expect(403);
    await http()
      .get('/v1/admin/finance/summary')
      .query({ from: '2026-12-20', to: 'tomorrow' })
      .set('Authorization', as(admin))
      .expect(400);
    await http().get('/v1/vendor/earnings').expect(401);
  });

  it('saves the settings, audited, and refuses a rate above 100%', async () => {
    await http()
      .put('/v1/admin/finance/settings')
      .set('Authorization', as(admin))
      .send({ defaultCommissionBasisPoints: 10_001, payoutDay: 'sunday' })
      .expect(400);
    const saved = await http()
      .put('/v1/admin/finance/settings')
      .set('Authorization', as(admin))
      .send({
        defaultCommissionBasisPoints: 1000,
        payoutDay: 'thursday',
        minPayoutHalalas: 15_000,
      })
      .expect(200);
    expect(saved.body).toEqual({
      defaultCommissionBasisPoints: 1000,
      payoutDay: 'thursday',
      minPayoutHalalas: 15_000,
    });
    const kept = await http()
      .put('/v1/admin/finance/settings')
      .set('Authorization', as(admin))
      .send({ defaultCommissionBasisPoints: 1000, payoutDay: 'thursday' })
      .expect(200);
    expect(kept.body).toEqual({
      defaultCommissionBasisPoints: 1000,
      payoutDay: 'thursday',
      minPayoutHalalas: 15_000,
    });
    const read = await http()
      .get('/v1/admin/finance/settings')
      .set('Authorization', as(admin))
      .expect(200);
    expect(read.body).toEqual(kept.body);
    expect(
      await prisma.auditLog.count({
        where: { action: 'finance.settings.updated', actorId: admin.userId },
      }),
    ).toBe(2);
  });

  it('leaves the run day’s entries to next week, and keeps unpaid payouts within the balance (QA M-7, M-6, M-16)', async () => {
    await setFlag(true);
    const today = RiyadhCalendar.dateOf(clock.now());
    const setPayoutDay = (day: string) =>
      prisma.financeSettings.update({
        where: { singleton: true },
        data: { payoutDay: WEEKDAYS[RiyadhCalendar.dayOfWeek(day)] },
      });
    const runAt = async (instant: Date) => {
      clock.set(instant);
      try {
        await app.get(SchedulePayoutsUseCase).execute();
      } finally {
        clock.set(new Date());
      }
    };
    const refund = async (id: string, halalas: number, key: string) => {
      await app.get(RefundOrderUseCase).execute({
        orderId: id,
        amount: Money.of(halalas),
        destination: 'wallet',
        reason: 'قطعة ناقصة',
        actorId: null,
        idempotencyKey: `finance-${tag}-${key}`,
      });
      await runFeed();
    };
    const scheduledPayouts = async () =>
      (
        (
          await http()
            .get('/v1/admin/payouts')
            .query({ vendorId, status: 'scheduled' })
            .set('Authorization', as(admin))
            .expect(200)
        ).body as { items: { id: string; amountHalalas: number }[] }
      ).items;

    const second = await readyOrder('-2');
    laterOrderIds.push(second);
    await http()
      .post(`/v1/admin/orders/${second}/transition`)
      .set('Authorization', as(admin))
      .send({ to: 'collected' })
      .expect(200);
    await runFeed();
    // 56000 after the first payout settled everything before.
    expect((await entries())[0]?.balanceAfterHalalas).toBe(56_000);

    // M-7: a payout day of today settles up to last night; the sale is today's.
    await setPayoutDay(today);
    // R-M-5: before the run, the next payout shows what the run pays: nothing today, so next week.
    const before = await http()
      .get('/v1/vendor/earnings')
      .query({ from: today, to: today })
      .set('Authorization', as(owner))
      .expect(200);
    expect((before.body as { nextPayout: unknown }).nextPayout).toMatchObject({
      date: RiyadhCalendar.addDays(today, 7),
      amountHalalas: 56_000,
    });
    await runAt(new Date(`${today}T00:05:00+03:00`));
    expect(await scheduledPayouts()).toEqual([]);

    // Two days on, the week holds the sale: 56000.
    const later = RiyadhCalendar.addDays(today, 2);
    await setPayoutDay(later);
    await runAt(new Date(`${later}T00:05:00+03:00`));
    const [payout] = await scheduledPayouts();
    expect(payout?.amountHalalas).toBe(56_000);

    // M-6: a refund of 115.00 (−8750 net) drops the balance to 47250; the next hourly run caps the payout.
    await refund(second, 11_500, 'cap-1');
    await runAt(new Date());
    expect((await scheduledPayouts())[0]?.amountHalalas).toBe(47_250);
    const capped = await prisma.auditLog.findFirst({
      where: { action: 'finance.payout.capped', entityId: payout?.id },
    });
    expect(capped).toMatchObject({
      actorId: null,
      before: { amountHalalas: '56000' },
      after: { amountHalalas: '47250' },
    });

    // Another 57.50 (−4375 net) before the transfer: mark-paid pays the 42875 left, to the halala.
    await refund(second, 5_750, 'cap-2');
    const paid = await http()
      .post(`/v1/admin/payouts/${payout?.id}/mark-paid`)
      .set('Authorization', as(admin))
      .send({ transferRef: 'TRX-FIN-CAP', paidAt: new Date().toISOString() })
      .expect(200);
    expect(paid.body).toMatchObject({ amountHalalas: 42_875, status: 'paid' });
    const [payoutEntry] = await entries();
    expect(payoutEntry).toMatchObject({
      kind: 'payout',
      netHalalas: -42_875,
      balanceAfterHalalas: 0,
    });
    expect(
      await prisma.auditLog.count({
        where: {
          action: 'finance.payout.capped',
          entityId: payout?.id,
          actorId: admin.userId,
        },
      }),
    ).toBe(1);

    // M-16: today's payout made, what is due now shows next week's payout day.
    await setPayoutDay(today);
    await prisma.vendorPayout.create({
      data: {
        vendorId,
        amountHalalas: 1n,
        status: 'paid',
        periodStart: new Date(`${RiyadhCalendar.addDays(today, -7)}T00:00:00Z`),
        periodEnd: new Date(`${RiyadhCalendar.addDays(today, -1)}T00:00:00Z`),
        scheduledFor: new Date(`${today}T00:00:00Z`),
        transferRef: 'TRX-FIN-TODAY',
        paidAt: new Date(),
        paidById: admin.userId,
      },
    });
    const third = await readyOrder('-3');
    laterOrderIds.push(third);
    await http()
      .post(`/v1/admin/orders/${third}/transition`)
      .set('Authorization', as(admin))
      .send({ to: 'collected' })
      .expect(200);
    await runFeed();
    const earnings = await http()
      .get('/v1/vendor/earnings')
      .query({ from: today, to: today })
      .set('Authorization', as(owner))
      .expect(200);
    expect((earnings.body as { nextPayout: unknown }).nextPayout).toMatchObject(
      {
        date: RiyadhCalendar.addDays(today, 7),
        amountHalalas: 56_000,
      },
    );
  });
});
