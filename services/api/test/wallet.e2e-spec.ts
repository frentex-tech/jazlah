import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { UsersService } from '@modules/users';
import { AuthClient, type SignedInBody } from './support/auth-client';
import { createHttpApp } from './support/create-http-app';
import { testPhone } from './support/test-phone';

const UNKNOWN_ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';

/**
 * The wallet (WAL-API-1): balance, history and admin adjustments, behind the `wallet`
 * flag. Writes `operations_settings.features`, so it runs in the serial settings phase
 * (test/jest-e2e-settings.json) and puts the flags back after.
 */
describe('Wallet (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let customer: SignedInBody;
  let admin: SignedInBody;
  let savedFeatures: string;
  const phones: string[] = [];

  const http = () => request(app.getHttpServer());
  const bearer = (user: SignedInBody): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;
  const setWallet = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = "features" || jsonb_build_object('wallet', ${on}::boolean)
    WHERE "singleton"`;
  const adjust = (
    body: object,
    key: string | null = randomUUID(),
    customerId = customer.principal.userId,
  ) => {
    const call = http()
      .post(`/v1/admin/customers/${customerId}/wallet/adjustments`)
      .set(...bearer(admin));
    if (key !== null) {
      call.set('Idempotency-Key', key);
    }
    return call.send(body);
  };
  const balanceOf = async () =>
    (
      await http()
        .get('/v1/customer/wallet')
        .set(...bearer(customer))
        .expect(200)
    ).body as { balanceHalalas: number };

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    app = await createHttpApp({
      overrides: [{ provide: SMS_PORTS, useValue: [sms] }],
    });
    prisma = app.get(PrismaService);
    const auth = new AuthClient(app, sms);
    const customerPhone = testPhone('wallet-customer');
    const adminPhone = testPhone('wallet-admin');
    phones.push(customerPhone, adminPhone);
    customer = await auth.signIn(customerPhone);
    await app.get(UsersService).grantAdminAccess(adminPhone);
    admin = await auth.signIn(adminPhone, 'admin');
    const settings = await prisma.operationsSettings.findUnique({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = JSON.stringify(settings?.features ?? {});
    await setWallet(true);
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    await prisma.$executeRaw`
      UPDATE "operations_settings" SET "features" = ${savedFeatures}::jsonb
      WHERE "singleton"`;
    const users = await prisma.user.findMany({
      where: { phone: { in: phones } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
    await prisma.walletTransaction.deleteMany({
      where: { wallet: { userId: { in: userIds } } },
    });
    await prisma.wallet.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.auditLog.deleteMany({ where: { entityId: { in: userIds } } });
    await prisma.otpChallenge.deleteMany({ where: { phone: { in: phones } } });
    await prisma.userAccess.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.consentRecord.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  it('answers FEATURE_DISABLED on every wallet route while the flag is off', async () => {
    await setWallet(false);
    try {
      const mine = await http()
        .get('/v1/customer/wallet')
        .set(...bearer(customer))
        .expect(404);
      const theirs = await adjust({
        type: 'credit',
        amountHalalas: 100,
        reason: 'تجربة',
      }).expect(404);

      expect(codeOf(mine.body)).toBe('FEATURE_DISABLED');
      expect(codeOf(theirs.body)).toBe('FEATURE_DISABLED');
    } finally {
      await setWallet(true);
    }
  });

  it('starts at zero with an empty history', async () => {
    expect(await balanceOf()).toEqual({ balanceHalalas: 0 });
    const history = await http()
      .get('/v1/customer/wallet/transactions')
      .set(...bearer(customer))
      .expect(200);

    expect(history.body).toEqual({ items: [], nextCursor: null });
  });

  it('credits once per Idempotency-Key, with the reason in the history and the audit log', async () => {
    const key = randomUUID();
    const body = {
      type: 'credit',
      amountHalalas: 5000,
      reason: 'تعويض عن تأخير',
    };

    const first = await adjust(body, key).expect(201);
    const retry = await adjust(body, key).expect(201);

    expect(first.body).toEqual({ balanceHalalas: 5000 });
    expect(retry.body).toEqual({ balanceHalalas: 5000 });
    expect(await balanceOf()).toEqual({ balanceHalalas: 5000 });
    const history = await http()
      .get(
        `/v1/admin/customers/${customer.principal.userId}/wallet/transactions`,
      )
      .set(...bearer(admin))
      .expect(200);
    expect(history.body).toMatchObject({
      items: [
        {
          kind: 'admin_credit',
          amountHalalas: 5000,
          balanceAfterHalalas: 5000,
          orderId: null,
          note: 'تعويض عن تأخير',
        },
      ],
      nextCursor: null,
    });
    const audited = await prisma.auditLog.findMany({
      where: {
        entityId: customer.principal.userId,
        action: 'wallet.wallet.adjusted',
      },
    });
    expect(audited).toHaveLength(1);
    expect(audited[0]).toMatchObject({
      actorId: admin.principal.userId,
      metadata: { type: 'credit', amountHalalas: 5000 },
    });
  });

  it('refuses the same Idempotency-Key with another body (IDEMPOTENCY_KEY_REUSED, 422), moving nothing', async () => {
    const key = randomUUID();
    const before = (await balanceOf()).balanceHalalas;
    await adjust(
      { type: 'credit', amountHalalas: 111, reason: 'تجربة' },
      key,
    ).expect(201);

    const reused = await adjust(
      { type: 'credit', amountHalalas: 999, reason: 'تجربة' },
      key,
    ).expect(422);

    expect((reused.body as { code: string }).code).toBe(
      'IDEMPOTENCY_KEY_REUSED',
    );
    expect(await balanceOf()).toEqual({ balanceHalalas: before + 111 });
  });

  it('refuses an adjustment without a reason or Idempotency-Key with VALIDATION_FAILED', async () => {
    const noReason = await adjust({
      type: 'credit',
      amountHalalas: 100,
    }).expect(400);
    const noKey = await adjust(
      { type: 'credit', amountHalalas: 100, reason: 'تجربة' },
      null,
    ).expect(400);

    expect(codeOf(noReason.body)).toBe('VALIDATION_FAILED');
    expect(codeOf(noKey.body)).toBe('VALIDATION_FAILED');
  });

  it('refuses a debit beyond the balance with WALLET_INSUFFICIENT and the balance', async () => {
    const { balanceHalalas } = await balanceOf();

    const res = await adjust({
      type: 'debit',
      amountHalalas: balanceHalalas + 1,
      reason: 'تجربة',
    }).expect(409);

    expect(res.body).toMatchObject({
      code: 'WALLET_INSUFFICIENT',
      details: { balanceHalalas },
    });
  });

  it('never overdraws under debits at once, and the balance equals the sum of its entries', async () => {
    const { balanceHalalas } = await balanceOf();
    const debit = 2000;
    const fits = Math.floor(balanceHalalas / debit);

    const results = await Promise.all(
      Array.from({ length: fits + 2 }, () =>
        adjust({ type: 'debit', amountHalalas: debit, reason: 'تجربة' }),
      ),
    );

    expect(results.filter((res) => res.status === 201)).toHaveLength(fits);
    expect(
      results
        .filter((res) => res.status !== 201)
        .map((res) => codeOf(res.body)),
    ).toEqual(Array.from({ length: 2 }, () => 'WALLET_INSUFFICIENT'));
    const wallet = await prisma.wallet.findUnique({
      where: { userId: customer.principal.userId },
      select: {
        balanceHalalas: true,
        transactions: { select: { amountHalalas: true } },
      },
    });
    const sum = (wallet?.transactions ?? []).reduce(
      (total, entry) => total + entry.amountHalalas,
      0,
    );
    expect(wallet?.balanceHalalas).toBe(balanceHalalas - fits * debit);
    expect(sum).toBe(wallet?.balanceHalalas);
  });

  it('answers NOT_FOUND for an unknown customer', async () => {
    const wallet = await http()
      .get(`/v1/admin/customers/${UNKNOWN_ID}/wallet`)
      .set(...bearer(admin))
      .expect(404);
    const adjusted = await adjust(
      { type: 'credit', amountHalalas: 100, reason: 'تجربة' },
      randomUUID(),
      UNKNOWN_ID,
    ).expect(404);

    expect(codeOf(wallet.body)).toBe('NOT_FOUND');
    expect(codeOf(adjusted.body)).toBe('NOT_FOUND');
  });

  it('refuses an adjustment for someone who is not a customer, an admin themselves included', async () => {
    const adjusted = await adjust(
      { type: 'credit', amountHalalas: 100_000, reason: 'تجربة' },
      randomUUID(),
      admin.principal.userId,
    ).expect(404);

    expect(codeOf(adjusted.body)).toBe('NOT_FOUND');
    expect(
      await prisma.wallet.count({ where: { userId: admin.principal.userId } }),
    ).toBe(0);
  });

  it('keeps each side to its own audience', async () => {
    const unsigned = await http().get('/v1/customer/wallet').expect(401);
    const customerAsAdmin = await http()
      .get(`/v1/admin/customers/${customer.principal.userId}/wallet`)
      .set(...bearer(customer))
      .expect(403);

    expect(codeOf(unsigned.body)).toBe('UNAUTHORIZED');
    expect(codeOf(customerAsAdmin.body)).toBe('FORBIDDEN');
  });
});
