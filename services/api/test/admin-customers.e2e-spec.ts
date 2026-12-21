import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { PrismaService } from '@infra/database/prisma.service';
import type { OrderStatus } from '@infra/database/generated/prisma/enums';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { Money } from '@common/money/money';
import { RecordWalletMovementUseCase } from '@modules/wallet';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

type Summary = {
  id: string;
  name: string | null;
  phone: string;
  status: 'active' | 'blocked';
  ordersCount: number;
  totalSpentHalalas: number;
  lastOrderAt: string | null;
  createdAt: string;
};

type Customer = Summary & {
  email: string | null;
  walletBalanceHalalas: number;
  marketingConsent: boolean;
  blockedReason: string | null;
  blockedAt: string | null;
};

type CustomerPage = { items: Summary[]; nextCursor: string | null };

/**
 * The admin customers list, detail and blocking (ADM-API-2, issue #112) on the real
 * database. Other suites create customers at the same time, so every list here searches
 * for this suite's own names (a tag) or phones.
 */
describe('Admin customers (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let owner: TestUser;
  let vendorId: string;
  let alice: TestUser;
  let bob: TestUser;
  // Letters only: a digit in a search term also matches phones.
  const tag = `C${Date.now()
    .toString(36)
    .replace(/\d/gu, (digit) => 'ghijklmnop'.charAt(Number(digit)))
    .toUpperCase()}`;
  let delivered: string;
  let counter = 0;

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    const storage = new FakeStorageProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: storage },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, storage);
    const vendor = await journey.approvedVendor('admin-customers');
    admin = vendor.admin;
    owner = vendor.owner;
    vendorId = vendor.vendorId;
    alice = await journey.customer('admin-customers-a');
    bob = await journey.customer('admin-customers-b');
    await prisma.customerProfile.create({
      data: {
        userId: alice.userId,
        fullName: `Alice ${tag}`,
        email: 'alice@example.com',
      },
    });
    await prisma.customerProfile.create({
      data: { userId: bob.userId, fullName: `Bob ${tag}` },
    });

    // Alice: one delivered order, 30.00 of it refunded in two parts (a pending card
    // refund and a failed one do not count yet); one cancelled and refunded in full
    // (placed, but no sale); one never paid (not placed).
    delivered = await save(alice, 'delivered', '2026-12-01T09:00:00Z');
    await refund(delivered, 10_000);
    await refund(delivered, 20_000);
    await refund(delivered, 5_000, 'pending');
    await refund(delivered, 7_000, 'failed');
    const cancelled = await save(alice, 'cancelled', '2026-12-02T09:00:00Z');
    await refund(cancelled, 100_000);
    await save(alice, 'pending_payment', '2026-12-03T09:00:00Z');
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await prisma.orderRefund.deleteMany({ where: { order: { vendorId } } });
    await prisma.order.deleteMany({ where: { vendorId } });
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: { in: [alice.userId, bob.userId] } } },
    });
    await prisma.wallet.deleteMany({
      where: { userId: { in: [alice.userId, bob.userId] } },
    });
    await prisma.customerProfile.deleteMany({
      where: { userId: { in: [alice.userId, bob.userId] } },
    });
    await journey.cleanUp();
    await app.close();
  });

  /** Saves an order of 1,000.00 for the customer, placed at `placed` (UTC). */
  async function save(
    customer: TestUser,
    status: OrderStatus,
    placed: string,
  ): Promise<string> {
    counter += 1;
    const order = await prisma.order.create({
      data: {
        number: `JZ-E2E-${tag}-${counter}`,
        userId: customer.userId,
        vendorId,
        status,
        orderType: 'ready_meat',
        fulfilmentMethod: 'pickup',
        fulfilmentDate: new Date('2026-12-05T00:00:00Z'),
        paymentMethod: 'mada',
        subtotalHalalas: 100_000n,
        vatHalalas: 0n,
        totalHalalas: 100_000n,
        deliveryFeeHalalas: 0,
        commissionBasisPoints: 1250,
        customerName: 'Alice',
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
        createdAt: new Date(placed),
      },
    });
    return order.id;
  }

  /** A refund of one of Alice's orders (`order_refunds`), to the wallet, `succeeded` unless said. */
  async function refund(
    orderId: string,
    halalas: number,
    status: 'succeeded' | 'pending' | 'failed' = 'succeeded',
  ) {
    await prisma.orderRefund.create({
      data: {
        orderId,
        userId: alice.userId,
        amountHalalas: BigInt(halalas),
        destination: 'wallet',
        status,
        reason: 'e2e',
      },
    });
  }

  const authorised = <T extends { set(name: string, value: string): T }>(
    req: T,
    user: TestUser | null,
  ): T =>
    user === null
      ? req
      : req.set('Authorization', `Bearer ${user.accessToken}`);
  const get = (path: string, user: TestUser | null, query = {}) =>
    authorised(journey.http.get(path).query(query), user);
  const post = (path: string, user: TestUser | null, body?: object) =>
    authorised(journey.http.post(path), user).send(body);
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;
  const list = async (query: Record<string, string | number>) =>
    (await get('/v1/admin/customers', admin, query).expect(200))
      .body as CustomerPage;

  it('lists customers matching a name, newest first, with their orders net of refunds', async () => {
    const page = await list({ q: tag.toLowerCase() });

    expect(page.items.map((item) => item.id)).toEqual([
      bob.userId,
      alice.userId,
    ]);
    expect(page.nextCursor).toBeNull();
    expect(page.items[1]).toEqual({
      id: alice.userId,
      name: `Alice ${tag}`,
      phone: alice.phone,
      status: 'active',
      // The cancelled order was placed; the unpaid one was not.
      ordersCount: 2,
      // 1,000.00 delivered, less 300.00 refunded; the cancelled order and its refund are not sales.
      totalSpentHalalas: 70_000,
      lastOrderAt: '2026-12-02T09:00:00.000Z',
      createdAt: expect.any(String) as string,
    });
    expect(page.items[0]).toMatchObject({
      id: bob.userId,
      ordersCount: 0,
      totalSpentHalalas: 0,
      lastOrderAt: null,
    });
  });

  it('lowers what a customer spent once another refund of their sale succeeds', async () => {
    const spent = async () =>
      (
        (await get(`/v1/admin/customers/${alice.userId}`, admin).expect(200))
          .body as Customer
      ).totalSpentHalalas;
    expect(await spent()).toBe(70_000);

    const extra = await prisma.orderRefund.create({
      data: {
        orderId: delivered,
        userId: alice.userId,
        amountHalalas: 12_345n,
        destination: 'wallet',
        status: 'succeeded',
        reason: 'e2e',
      },
    });
    try {
      expect(await spent()).toBe(57_655);
    } finally {
      await prisma.orderRefund.delete({ where: { id: extra.id } });
    }
  });

  it('pages with the cursor', async () => {
    const first = await list({ q: tag, limit: 1 });
    expect(first.items.map((item) => item.id)).toEqual([bob.userId]);
    expect(first.nextCursor).not.toBeNull();

    const second = await list({
      q: tag,
      limit: 1,
      cursor: first.nextCursor ?? '',
    });
    expect(second.items.map((item) => item.id)).toEqual([alice.userId]);
    expect(second.nextCursor).toBeNull();
  });

  it('finds a customer by their mobile typed in the local form', async () => {
    const local = `0${alice.phone.slice(4)}`;
    const page = await list({ q: local });
    expect(page.items.map((item) => item.id)).toEqual([alice.userId]);
    // The same digits typed on an Arabic keyboard (A-19).
    const arabic = local.replace(
      /\d/gu,
      (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)],
    );
    const typed = await list({ q: arabic });
    expect(typed.items.map((item) => item.id)).toEqual([alice.userId]);
  });

  it('leaves staff out of the list and the detail', async () => {
    const page = await list({ q: owner.phone.slice(4) });
    expect(page.items).toEqual([]);

    const res = await get(`/v1/admin/customers/${owner.userId}`, admin).expect(
      404,
    );
    expect(codeOf(res.body)).toBe('NOT_FOUND');
  });

  it('shows one customer with their email, consent and wallet', async () => {
    await app.get(RecordWalletMovementUseCase).execute({
      userId: alice.userId,
      kind: 'admin_credit',
      amount: Money.of(12_345),
      referenceType: 'e2e',
      referenceId: `admin-customers-${alice.userId}`,
      orderId: null,
      actorId: null,
      note: null,
    });
    const res = await get(`/v1/admin/customers/${alice.userId}`, admin).expect(
      200,
    );
    expect(res.body).toMatchObject({
      id: alice.userId,
      email: 'alice@example.com',
      walletBalanceHalalas: 12_345,
      marketingConsent: false,
      blockedReason: null,
      blockedAt: null,
      ordersCount: 2,
      totalSpentHalalas: 70_000,
    } satisfies Partial<Customer>);
  });

  it('blocks a customer with a reason, refuses their refresh, audits once, and unblocks them', async () => {
    const blocked = await post(
      `/v1/admin/customers/${bob.userId}/block`,
      admin,
      { reason: '  إساءة استخدام  ' },
    ).expect(200);
    const body = blocked.body as Customer;
    expect(body).toMatchObject({
      status: 'blocked',
      blockedReason: 'إساءة استخدام',
    });
    expect(body.blockedAt).not.toBeNull();

    // Blocking again changes nothing.
    const again = await post(`/v1/admin/customers/${bob.userId}/block`, admin, {
      reason: 'another',
    }).expect(200);
    expect(again.body).toEqual(blocked.body);

    const refused = await journey.refresh(bob.refreshToken).expect(403);
    expect(codeOf(refused.body)).toBe('ACCOUNT_DISABLED');

    // Every customer route refuses the access token Bob already holds (A-24).
    const document = JSON.parse(
      readFileSync(join(__dirname, '..', 'openapi.json'), 'utf8'),
    ) as { paths: Record<string, Record<string, unknown>> };
    const answers: string[] = [];
    for (const [path, operations] of Object.entries(document.paths)) {
      if (!path.startsWith('/v1/customer/')) continue;
      const url = path.replace(
        /\{\w+\}/gu,
        '00000000-0000-4000-8000-000000000000',
      );
      for (const method of Object.keys(operations)) {
        const res = await journey.http[method as 'get'](url)
          .set('Authorization', `Bearer ${bob.accessToken}`)
          .send({});
        answers.push(`${method} ${path} ${res.status} ${codeOf(res.body)}`);
      }
    }
    expect(answers.length).toBeGreaterThan(40);
    expect(
      answers.filter((answer) => !answer.endsWith(' 403 ACCOUNT_DISABLED')),
    ).toEqual([]);

    const onlyBlocked = await list({ q: tag, status: 'blocked' });
    expect(onlyBlocked.items.map((item) => item.id)).toEqual([bob.userId]);
    const onlyActive = await list({ q: tag, status: 'active' });
    expect(onlyActive.items.map((item) => item.id)).toEqual([alice.userId]);

    const unblocked = await post(
      `/v1/admin/customers/${bob.userId}/unblock`,
      admin,
    ).expect(200);
    expect(unblocked.body).toMatchObject({
      status: 'active',
      blockedReason: null,
      blockedAt: null,
    });

    const entries = await prisma.auditLog.findMany({
      where: { entityId: bob.userId },
      orderBy: { createdAt: 'asc' },
    });
    expect(
      entries.map(({ action, actorId, metadata, before, after }) => ({
        action,
        actorId,
        metadata,
        before,
        after,
      })),
    ).toEqual([
      {
        action: 'customers.customer.blocked',
        actorId: admin.userId,
        metadata: { reason: 'إساءة استخدام' },
        before: { status: 'active', blockedReason: null },
        after: { status: 'blocked', blockedReason: 'إساءة استخدام' },
      },
      {
        action: 'customers.customer.unblocked',
        actorId: admin.userId,
        metadata: {},
        before: { status: 'blocked', blockedReason: 'إساءة استخدام' },
        after: { status: 'active', blockedReason: null },
      },
    ]);
    expect(entries.every((entry) => entry.entityLabel !== null)).toBe(true);
  });

  it('refuses a block without a reason, and an unknown or malformed id', async () => {
    const noReason = await post(
      `/v1/admin/customers/${alice.userId}/block`,
      admin,
      {},
    ).expect(400);
    expect(codeOf(noReason.body)).toBe('VALIDATION_FAILED');

    const unknown = await post(
      '/v1/admin/customers/00000000-0000-4000-8000-000000000000/unblock',
      admin,
    ).expect(404);
    expect(codeOf(unknown.body)).toBe('NOT_FOUND');

    await get('/v1/admin/customers/not-a-uuid', admin).expect(400);
    await get('/v1/admin/customers', admin, { status: 'gone' }).expect(400);
  });

  it('is for admins only', async () => {
    await get('/v1/admin/customers', null).expect(401);
    await get('/v1/admin/customers', alice).expect(403);
    await post(`/v1/admin/customers/${bob.userId}/block`, owner, {
      reason: 'x',
    }).expect(403);
  });
});
