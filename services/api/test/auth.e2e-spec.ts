import { testRegistrationNumber } from './support/test-registration-number';
import type { INestApplication } from '@nestjs/common';
import request, { type Response, type Test } from 'supertest';
import type { App } from 'supertest/types';
import type { Redis } from 'ioredis';
import { ERROR_MESSAGES } from '@common/errors/error-messages.constants';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { authConfig } from '@config/auth.config';
import { smsConfig } from '@config/sms.config';
import { rateLimitConfig } from '@config/rate-limit.config';
import { redisConfig } from '@config/redis.config';
import type { RedisConfig } from '@config/redis-config.type';
import { RedisService } from '@infra/redis/redis.service';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS, SmsError } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { CLOCK } from '@modules/auth/domain/ports/clock.port';
import {
  OTP_CODES,
  type OtpCodes,
} from '@modules/auth/domain/ports/otp-codes.port';
import { AuthClient, type SignedInBody } from './support/auth-client';
import { createHttpApp } from './support/create-http-app';
import type { HttpAppOptions } from './support/http-app-options.type';
import { holdRowLock } from './support/row-lock';
import { TestClock } from './support/test-clock';
import { testPhone } from './support/test-phone';

/**
 * Signing in end to end: the real application, database and Redis, with the fake sms
 * provider as the phone and a clock the tests move. Each test uses its own phone
 * numbers (testPhone) and client address, so nothing is shared between tests.
 */
/** A request sent now, its response read later; `done` once it has answered. */
function sent(test: Test): { done: boolean; response: Promise<Response> } {
  const tracked = {
    done: false,
    response: test.then((res) => {
      tracked.done = true;
      return res;
    }),
  };
  return tracked;
}

describe('Authentication (e2e)', () => {
  const apps: INestApplication<App>[] = [];
  const phones: string[] = [];
  /** Users this file deleted: a tombstone has no phone, so they are found by id. */
  const deletedUserIds: string[] = [];
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let sms: FakeSmsProvider;
  let clock: TestClock;
  let client: AuthClient;

  /** An application with its own fake phone and clock. */
  async function start(options: HttpAppOptions = {}) {
    const fake = new FakeSmsProvider();
    const testClock = new TestClock();
    const started: INestApplication<App> = await createHttpApp({
      ...options,
      overrides: [
        { provide: SMS_PORTS, useValue: [fake] },
        { provide: CLOCK, useValue: testClock },
        ...(options.overrides ?? []),
      ],
    });
    apps.push(started);
    return {
      app: started,
      sms: fake,
      clock: testClock,
      client: new AuthClient(started, fake),
    };
  }

  /** A phone of this test, remembered so its rows are deleted afterwards. */
  function phone(label = ''): string {
    const number = testPhone(label);
    phones.push(number);
    return number;
  }

  /** The vendor rows this file created, deleted after the users' access. */
  const organisations: { vendorId: string; applicationId: string }[] = [];
  /** The kitchens this file created, deleted after the users' access. */
  const kitchenIds: string[] = [];

  /**
   * A vendor for a vendor access to point at (user_access.organisation_id references
   * vendors; a kitchen access names a kitchen instead), with the approved
   * application a vendor row requires. Straight in the database: this file tests
   * signing in, not the review.
   */
  async function organisation(applicantId: string): Promise<string> {
    const business = {
      nameAr: 'منظمة اختبار',
      nameEn: 'Test organisation',
      commercialRegistrationNumber: testRegistrationNumber(),
      ibanEncrypted: 'not-a-real-ciphertext',
      ibanKeyId: 'test',
      ibanLast4: '0000',
      accountHolderName: 'Test',
      latitude: 24.7,
      longitude: 46.7,
    };
    const application = await prisma.vendorApplication.create({
      data: {
        ...business,
        applicantId,
        status: 'approved',
        reviewedById: applicantId,
        reviewedAt: new Date(),
      },
    });
    const vendor = await prisma.vendor.create({
      data: {
        ...business,
        commissionBasisPoints: 0,
        applicationId: application.id,
      },
    });
    organisations.push({ vendorId: vendor.id, applicationId: application.id });
    return vendor.id;
  }

  /** Grants staff access straight in the database: no endpoint does it yet. */
  async function grant(
    number: string,
    audience: 'vendor' | 'kitchen' | 'admin',
  ): Promise<{ userId: string; organisationId: string | null }> {
    const user = await prisma.user.upsert({
      where: { phone: number },
      create: { phone: number },
      update: {},
    });
    if (audience === 'kitchen') {
      // A kitchen access names its kitchen (kitchen_id), which is its organisation (#126).
      const kitchen = await prisma.kitchen.create({
        data: {
          nameAr: `مطبخ اختبار ${number}`,
          nameEn: `Test kitchen ${number}`,
          city: 'الرياض',
          address: 'عنوان اختبار',
          latitude: 24.7,
          longitude: 46.7,
          dailyCapacity: 10,
        },
      });
      kitchenIds.push(kitchen.id);
      await prisma.userAccess.create({
        data: { userId: user.id, audience, kitchenId: kitchen.id },
      });
      return { userId: user.id, organisationId: kitchen.id };
    }
    const organisationId =
      audience === 'admin' ? null : await organisation(user.id);
    await prisma.userAccess.create({
      data: { userId: user.id, audience, organisationId },
    });
    return { userId: user.id, organisationId };
  }

  beforeAll(async () => {
    ({ app, sms, clock, client } = await start());
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prisma !== undefined) {
      await prisma.otpChallenge.deleteMany({
        where: { phone: { in: phones } },
      });
      const userIds = [
        ...(
          await prisma.user.findMany({
            where: { phone: { in: phones } },
            select: { id: true },
          })
        ).map((user) => user.id),
        ...deletedUserIds,
      ];
      await prisma.order.deleteMany({
        where: {
          OR: [
            { userId: { in: userIds } },
            { vendorId: { in: organisations.map((each) => each.vendorId) } },
          ],
        },
      });
      // Access rows first: they hold the vendors (Restrict), which hold the
      // applications, which hold their applicants. Sessions, refresh tokens, profiles
      // and addresses go with their user (cascade); consent history restricts it.
      await prisma.userAccess.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.kitchen.deleteMany({ where: { id: { in: kitchenIds } } });
      await prisma.vendor.deleteMany({
        where: { id: { in: organisations.map((each) => each.vendorId) } },
      });
      await prisma.vendorApplication.deleteMany({
        where: { id: { in: organisations.map((each) => each.applicationId) } },
      });
      await prisma.auditLog.deleteMany({
        where: { entityId: { in: userIds } },
      });
      await prisma.consentRecord.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await Promise.all(apps.map((each) => each.close()));
  });

  describe('a customer signing in', () => {
    it('requests a code, verifies it, and is then known on a customer route', async () => {
      const number = phone();

      const requested = await client.requestCode(number).expect(200);
      expect(requested.body).toEqual({
        expiresInSeconds: 300,
        resendAfterSeconds: 60,
      });
      expect(client.messagesTo(number)).toHaveLength(1);

      const verified = await client
        .verify(number, await client.codeFor(number), 'customer', {
          deviceName: 'Test phone',
        })
        .expect(200);
      const body = verified.body as SignedInBody;
      expect(body.accessTokenExpiresInSeconds).toBe(900);
      expect(body.refreshTokenExpiresInSeconds).toBe(2_592_000);
      expect(body.principal).toEqual({
        userId: body.principal.userId,
        phone: `+966*******${number.slice(-2)}`,
        audience: 'customer',
        organisationId: null,
        sessionId: body.principal.sessionId,
      });
      expect(body.profileComplete).toBe(false);

      // The customer's own `me` shows the phone in full, with the profile.
      const me = await client.me('customer', body.accessToken).expect(200);
      expect(me.body).toEqual({
        ...body.principal,
        phone: number,
        fullName: null,
        email: null,
        preferredLanguage: 'ar',
        profileComplete: false,
        marketingConsent: { granted: false, changedAt: null },
      });

      const session = await prisma.authSession.findUniqueOrThrow({
        where: { id: body.principal.sessionId },
      });
      expect(session).toMatchObject({
        audience: 'customer',
        organisationId: null,
        deviceName: 'Test phone',
        devicePlatform: 'ios',
        revokedAt: null,
      });
    });

    it('stores neither the code nor the refresh token', async () => {
      const number = phone();
      await client.requestCode(number).expect(200);
      const code = await client.codeFor(number);
      const { refreshToken, principal } = (
        await client.verify(number, code).expect(200)
      ).body as SignedInBody;

      const challenge = await prisma.otpChallenge.findFirstOrThrow({
        where: { phone: number },
      });
      const tokens = await prisma.refreshToken.findMany({
        where: { sessionId: principal.sessionId },
      });

      expect(challenge.codeHash).toMatch(/^[0-9a-f]{64}$/);
      expect(JSON.stringify(challenge)).not.toContain(code);
      expect(tokens).toHaveLength(1);
      expect(JSON.stringify(tokens)).not.toContain(refreshToken);
    });

    it('accepts the phone and the code in Arabic digits', async () => {
      const number = phone();
      const arabic = (text: string) =>
        text.replace(/\d/g, (digit) =>
          String.fromCharCode(0x0660 + Number(digit)),
        );
      await client.requestCode(arabic(`0${number.slice(4)}`)).expect(200);

      const res = await client
        .verify(number, arabic(await client.codeFor(number)))
        .expect(200);

      expect((res.body as SignedInBody).principal.audience).toBe('customer');
    });

    it('sends the message in English when English is asked', async () => {
      const number = phone();

      await client.requestCode(number).set('Accept-Language', 'en').expect(200);

      expect(client.messagesTo(number)[0]).toMatch(
        /^Your JAZLA verification code: \d{6}$/,
      );
    });

    it.each([
      ['a landline', { phone: '0112345678', audience: 'customer' }, 'phone'],
      [
        'an unknown audience',
        { phone: '0512345678', audience: 'root' },
        'audience',
      ],
      ['no audience', { phone: '0512345678' }, 'audience'],
    ])(
      'refuses %s with VALIDATION_FAILED and sends nothing',
      async (_l, body, field) => {
        const before = sms.sent.length;
        const res = await request(app.getHttpServer())
          .post('/v1/public/auth/otp/request')
          .send(body)
          .expect(400);

        const error = res.body as ErrorResponseBody;
        expect(error.code).toBe('VALIDATION_FAILED');
        expect(JSON.stringify(error.details)).toContain(`"field":"${field}"`);
        expect(sms.sent).toHaveLength(before);
      },
    );
  });

  describe('the code', () => {
    it('a wrong code is OTP_INVALID; after the fifth attempt even the right code is OTP_EXPIRED', async () => {
      const number = phone();
      await client.requestCode(number).expect(200);
      const code = await client.codeFor(number);
      const wrong = code === '000000' ? '000001' : '000000';

      for (let attempt = 0; attempt < 5; attempt += 1) {
        const res = await client.verify(number, wrong).expect(422);
        expect((res.body as ErrorResponseBody).code).toBe('OTP_INVALID');
      }
      const res = await client.verify(number, code).expect(410);

      expect((res.body as ErrorResponseBody).code).toBe('OTP_EXPIRED');
      expect(
        await prisma.user.findUnique({ where: { phone: number } }),
      ).toBeNull();
    });

    it('holds the attempt limit when the guesses arrive at once', async () => {
      const number = phone();
      await client.requestCode(number).expect(200);
      const code = await client.codeFor(number);
      const guesses = Array.from({ length: 12 }, (_, i) =>
        String(i).padStart(6, '0'),
      ).filter((guess) => guess !== code);

      const statuses = (
        await Promise.all(guesses.map((guess) => client.verify(number, guess)))
      ).map((res) => res.status);

      expect(statuses.filter((status) => status === 422)).toHaveLength(5);
      expect(statuses.filter((status) => status === 410)).toHaveLength(
        guesses.length - 5,
      );
      const challenge = await prisma.otpChallenge.findFirstOrThrow({
        where: { phone: number },
      });
      expect(challenge.attempts).toBe(5);
    });

    it('works once', async () => {
      const number = phone();
      await client.requestCode(number).expect(200);
      const code = await client.codeFor(number);
      await client.verify(number, code).expect(200);

      const res = await client.verify(number, code).expect(410);

      expect((res.body as ErrorResponseBody).code).toBe('OTP_EXPIRED');
    });

    it('expires', async () => {
      const number = phone();
      await client.requestCode(number).expect(200);
      const code = await client.codeFor(number);
      clock.advanceSeconds(301);

      const res = await client.verify(number, code).expect(410);

      expect((res.body as ErrorResponseBody).code).toBe('OTP_EXPIRED');
    });

    it('a resend inside the wait is RATE_LIMITED with Retry-After; after it, the new code replaces the old', async () => {
      const number = phone();
      await client.requestCode(number).expect(200);
      const first = await client.codeFor(number);

      const early = await client
        .requestCode(number)
        .set('Accept-Language', 'en')
        .expect(429);
      expect(early.body).toMatchObject({
        code: 'RATE_LIMITED',
        message: ERROR_MESSAGES.RATE_LIMITED.en,
      });
      const retryAfter = Number(early.headers['retry-after']);
      expect(retryAfter).toBeGreaterThan(50);
      expect(retryAfter).toBeLessThanOrEqual(60);
      expect(client.messagesTo(number)).toHaveLength(1);

      clock.advanceSeconds(61);
      await client.requestCode(number).expect(200);
      const second = await client.codeFor(number);
      if (second !== first) {
        await client.verify(number, first).expect(422);
      }
      await client.verify(number, second).expect(200);
    });
  });

  describe('rate limits', () => {
    it('the fourth request for one phone and audience is RATE_LIMITED, whatever the address; another audience still passes', async () => {
      const number = phone();
      const from = (audience: string, address: string) =>
        client.requestCode(number, audience).set('X-Forwarded-For', address);

      for (const address of [
        '2001:db8:aa::1',
        '2001:db8:aa::2',
        '2001:db8:aa::3',
      ]) {
        await from('customer', address).expect(200);
        // Past the resend wait, so the phone's own limit is what refuses next.
        clock.advanceSeconds(61);
      }
      const res = await from('customer', '2001:db8:aa::4').expect(429);

      expect((res.body as ErrorResponseBody).code).toBe('RATE_LIMITED');
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
      expect(client.messagesTo(number)).toHaveLength(3);
      // Each audience counts on its own: abuse of one cannot lock the phone out of another.
      await from('vendor', '2001:db8:aa::5').expect(200);
    });

    it('stores no phone number in a rate limit key', async () => {
      const number = phone();
      await client.requestCode(number).expect(200);

      const { keyPrefix } = app.get<RedisConfig>(redisConfig.KEY);
      const keys = await app
        .get(RedisService)
        .keys(`${keyPrefix}:rate-limit:*`);

      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) {
        expect(key).toMatch(/:rate-limit:\{[0-9a-f]{64}\}:(hits|blocked)$/);
        expect(key).not.toContain(number.slice(1));
      }
    });

    it('takes the address limits from configuration: over them is RATE_LIMITED with the limit in the headers', async () => {
      const limited = await start({
        rateLimit: {
          ...rateLimitConfig(),
          configured: {
            ...rateLimitConfig().configured,
            otpRequestAddress: { limit: 2, windowMs: 600_000 },
            otpVerifyAddress: { limit: 1, windowMs: 600_000 },
          },
        },
      });

      const first = await limited.client.requestCode(phone('a')).expect(200);
      expect(first.headers['x-ratelimit-limit']).toBe('2');
      await limited.client.requestCode(phone('b')).expect(200);
      const third = await limited.client.requestCode(phone('c')).expect(429);
      expect((third.body as ErrorResponseBody).code).toBe('RATE_LIMITED');
      expect(limited.client.messagesTo(phone('c'))).toEqual([]);

      await limited.client.verify(phone('a'), '000000').expect(422);
      await limited.client.verify(phone('a'), '000000').expect(429);
    });

    it('answers 503 and sends nothing while the rate limit storage is unavailable', async () => {
      const down = await start({
        rateLimitRedis: { status: 'reconnecting' } as unknown as Redis,
      });
      const number = phone();

      const requested = await down.client.requestCode(number).expect(503);
      const verified = await down.client.verify(number, '000000').expect(503);

      expect((requested.body as ErrorResponseBody).code).toBe(
        'SERVICE_UNAVAILABLE',
      );
      expect((verified.body as ErrorResponseBody).code).toBe(
        'SERVICE_UNAVAILABLE',
      );
      expect(down.sms.sent).toEqual([]);
      expect(
        await prisma.otpChallenge.count({ where: { phone: number } }),
      ).toBe(0);
    });
  });

  describe('when the SMS cannot be sent', () => {
    it('a customer request answers 503 and leaves no challenge, so a retry goes at once', async () => {
      const number = phone();
      sms.failNext(new SmsError('unavailable'));

      const res = await client.requestCode(number).expect(503);

      expect((res.body as ErrorResponseBody).code).toBe('SERVICE_UNAVAILABLE');
      expect(
        await prisma.otpChallenge.count({ where: { phone: number } }),
      ).toBe(0);
      await client.requestCode(number).expect(200);
    });
  });

  describe('staff audiences', () => {
    it('a request for a phone without access is indistinguishable from a real one and sends nothing', async () => {
      const staff = phone('staff');
      const stranger = phone('stranger');
      await grant(staff, 'vendor');

      const real = await client.requestCode(staff, 'vendor').expect(200);
      const fake = await client.requestCode(stranger, 'vendor').expect(200);
      await client.codeFor(staff);

      expect(fake.body).toEqual(real.body);
      expect(client.messagesTo(stranger)).toEqual([]);
      expect(
        await prisma.user.findUnique({ where: { phone: stranger } }),
      ).toBeNull();

      const rows = await prisma.otpChallenge.findMany({
        where: { phone: { in: [staff, stranger] } },
      });
      expect(rows).toHaveLength(2);
      for (const row of rows) {
        expect(row.codeHash).toMatch(/^[0-9a-f]{64}$/);
        expect(row.attempts).toBe(0);
      }

      // The same resend wait.
      const realAgain = await client.requestCode(staff, 'vendor').expect(429);
      const fakeAgain = await client
        .requestCode(stranger, 'vendor')
        .expect(429);
      expect((fakeAgain.body as ErrorResponseBody).code).toBe(
        (realAgain.body as ErrorResponseBody).code,
      );
      expect(fakeAgain.headers['retry-after']).toBeDefined();

      // The same answers to a wrong code, attempt by attempt, then the same lock.
      const code = await client.codeFor(staff);
      const wrong = code === '000000' ? '000001' : '000000';
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const realRes = await client.verify(staff, wrong, 'vendor');
        const fakeRes = await client.verify(stranger, wrong, 'vendor');
        expect(fakeRes.status).toBe(422);
        expect(fakeRes.status).toBe(realRes.status);
        const fakeBody = fakeRes.body as ErrorResponseBody;
        const realBody = realRes.body as ErrorResponseBody;
        expect(Object.keys(fakeBody)).toEqual(Object.keys(realBody));
        expect(fakeBody.code).toBe(realBody.code);
        expect(fakeBody.message).toBe(realBody.message);
      }
      expect((await client.verify(stranger, wrong, 'vendor')).status).toBe(410);
      expect((await client.verify(staff, wrong, 'vendor')).status).toBe(410);
    });

    it('answers a staff request before its SMS is sent', async () => {
      const staff = phone();
      await grant(staff, 'admin');
      let release: () => void = () => undefined;
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      const send = sms.send.bind(sms);
      const spy = jest
        .spyOn(sms, 'send')
        .mockImplementation(async (message, signal) => {
          await held;
          return send(message, signal);
        });
      try {
        await client.requestCode(staff, 'admin').expect(200);

        expect(client.messagesTo(staff)).toEqual([]);
        release();
        expect(await client.codeFor(staff)).toMatch(/^\d{6}$/);
      } finally {
        release();
        spy.mockRestore();
      }
    });

    it('signs staff in with their organisation, and a customer code does not open a staff session', async () => {
      const staff = phone();
      const { organisationId } = await grant(staff, 'vendor');

      // A customer code for the same phone, then a vendor challenge: the customer code
      // is refused for the vendor audience as a wrong code, and opens nothing. The two
      // codes are fixed and different, so the refusal is always checked.
      const generate = jest
        .spyOn(app.get<OtpCodes>(OTP_CODES), 'generate')
        .mockReturnValueOnce('111111')
        .mockReturnValueOnce('222222');
      try {
        await client.requestCode(staff, 'customer').expect(200);
        expect(await client.codeFor(staff)).toBe('111111');
        await client.requestCode(staff, 'vendor').expect(200);
        expect(await client.codeFor(staff)).toBe('222222');
      } finally {
        generate.mockRestore();
      }
      const refused = await client
        .verify(staff, '111111', 'vendor')
        .expect(422);
      expect((refused.body as ErrorResponseBody).code).toBe('OTP_INVALID');
      clock.advanceSeconds(61);

      const vendor = await client.signIn(staff, 'vendor');

      expect(vendor.principal).toMatchObject({
        audience: 'vendor',
        organisationId,
      });
      await client.me('vendor', vendor.accessToken).expect(200);
    });

    it('refuses a customer token on admin routes for a user who also holds admin access', async () => {
      const number = phone();
      // A customer made an admin later: their customer session ends at its next refresh (ACCOUNT_IS_STAFF).
      const customer = await client.signIn(number, 'customer');
      await grant(number, 'admin');
      const asAdmin = await client
        .me('admin', customer.accessToken)
        .expect(403);
      expect((asAdmin.body as ErrorResponseBody).code).toBe('FORBIDDEN');
      await client.logoutAll('admin', customer.accessToken).expect(403);

      const admin = await client.signIn(number, 'admin');
      expect(admin.principal.userId).toBe(customer.principal.userId);
      await client.me('admin', admin.accessToken).expect(200);
      await client.me('customer', admin.accessToken).expect(403);
      await client.refresh(customer.refreshToken).expect(401);
      await client.refresh(admin.refreshToken).expect(200);
    });

    it('ends a staff session at refresh once the access is deactivated', async () => {
      const staff = phone();
      const { userId } = await grant(staff, 'kitchen');
      const kitchen = await client.signIn(staff, 'kitchen');
      await prisma.userAccess.updateMany({
        where: { userId, audience: 'kitchen' },
        data: { deactivatedAt: new Date() },
      });

      const res = await client.refresh(kitchen.refreshToken).expect(401);

      expect((res.body as ErrorResponseBody).code).toBe(
        'REFRESH_TOKEN_INVALID',
      );
      const session = await prisma.authSession.findUniqueOrThrow({
        where: { id: kitchen.principal.sessionId },
      });
      expect(session.revocationReason).toBe('access_lost');
      // And a new request is now the unverifiable kind: nothing is sent.
      clock.advanceSeconds(61);
      const sentBefore = client.messagesTo(staff).length;
      await client.requestCode(staff, 'kitchen').expect(200);
      expect(client.messagesTo(staff)).toHaveLength(sentBefore);
    });
  });

  describe('refresh', () => {
    it('rotates: a new pair, and the access token expires into ACCESS_TOKEN_EXPIRED', async () => {
      const first = await client.signIn(phone());
      clock.advanceSeconds(901);

      const expired = await client
        .me('customer', first.accessToken)
        .expect(401);
      expect((expired.body as ErrorResponseBody).code).toBe(
        'ACCESS_TOKEN_EXPIRED',
      );

      const second = (await client.refresh(first.refreshToken).expect(200))
        .body as SignedInBody;
      expect(second.refreshToken).not.toBe(first.refreshToken);
      await client.me('customer', second.accessToken).expect(200);
      const session = await prisma.authSession.findUniqueOrThrow({
        where: { id: first.principal.sessionId },
      });
      expect(session.lastUsedAt.getTime()).toBeGreaterThan(
        session.createdAt.getTime(),
      );
    });

    it('detects reuse: the old token again revokes the session, the new token with it', async () => {
      const first = await client.signIn(phone());
      const second = (await client.refresh(first.refreshToken).expect(200))
        .body as SignedInBody;

      const reused = await client.refresh(first.refreshToken).expect(401);
      expect((reused.body as ErrorResponseBody).code).toBe(
        'REFRESH_TOKEN_INVALID',
      );
      await client.refresh(second.refreshToken).expect(401);

      const session = await prisma.authSession.findUniqueOrThrow({
        where: { id: first.principal.sessionId },
      });
      expect(session.revocationReason).toBe('reuse_detected');
    });

    it('lets one of two simultaneous refreshes of the same token win at most, and revokes the session', async () => {
      const first = await client.signIn(phone());

      const statuses = (
        await Promise.all([
          client.refresh(first.refreshToken),
          client.refresh(first.refreshToken),
        ])
      ).map((res) => res.status);

      expect(
        statuses.filter((status) => status === 200).length,
      ).toBeLessThanOrEqual(1);
      expect(statuses).toContain(401);
      const session = await prisma.authSession.findUniqueOrThrow({
        where: { id: first.principal.sessionId },
      });
      expect(session.revocationReason).toBe('reuse_detected');
      expect(
        await prisma.refreshToken.count({
          where: { sessionId: session.id, usedAt: null },
        }),
      ).toBeLessThanOrEqual(1);
    });

    it('refuses an unknown token and a malformed body', async () => {
      const unknown = await client.refresh('x'.repeat(43)).expect(401);
      expect((unknown.body as ErrorResponseBody).code).toBe(
        'REFRESH_TOKEN_INVALID',
      );
      const invalid = await client.refresh('short').expect(400);
      expect((invalid.body as ErrorResponseBody).code).toBe(
        'VALIDATION_FAILED',
      );
    });
  });

  describe('signing out', () => {
    it('logout ends that session only, and answers 204 for anything', async () => {
      const number = phone();
      const first = await client.signIn(number);
      clock.advanceSeconds(61);
      const second = await client.signIn(number);

      await client.logout(first.refreshToken).expect(204);
      await client.logout(first.refreshToken).expect(204);
      await client.logout('y'.repeat(43)).expect(204);

      await client.refresh(first.refreshToken).expect(401);
      await client.refresh(second.refreshToken).expect(200);
    });

    it('logout-all ends every session of the audience, not those of another audience', async () => {
      const number = phone();
      await grant(number, 'vendor');
      const first = await client.signIn(number);
      clock.advanceSeconds(61);
      const second = await client.signIn(number);
      const admin = await client.signIn(number, 'vendor');

      await client.logoutAll('customer', second.accessToken).expect(204);

      await client.refresh(first.refreshToken).expect(401);
      await client.refresh(second.refreshToken).expect(401);
      await client.refresh(admin.refreshToken).expect(200);
      const sessions = await prisma.authSession.findMany({
        where: { userId: first.principal.userId, audience: 'customer' },
      });
      expect(sessions.map((session) => session.revocationReason)).toEqual([
        'logout_all',
        'logout_all',
      ]);
      // The accepted window: the access token itself works until it expires.
      await client.me('customer', second.accessToken).expect(200);
      clock.advanceSeconds(901);
      await client.me('customer', second.accessToken).expect(401);
    });

    it('logout-all needs a sign-in', async () => {
      const res = await client.logoutAll('customer', 'not-a-token').expect(401);

      expect((res.body as ErrorResponseBody).code).toBe('UNAUTHORIZED');
    });
  });

  describe('a disabled user', () => {
    it('cannot verify, cannot refresh, and is told so on me', async () => {
      const number = phone();
      const signedIn = await client.signIn(number);
      await prisma.user.update({
        where: { phone: number },
        data: { disabledAt: new Date() },
      });

      const me = await client.me('customer', signedIn.accessToken).expect(403);
      expect((me.body as ErrorResponseBody).code).toBe('ACCOUNT_DISABLED');

      const refreshed = await client.refresh(signedIn.refreshToken).expect(403);
      expect((refreshed.body as ErrorResponseBody).code).toBe(
        'ACCOUNT_DISABLED',
      );
      const session = await prisma.authSession.findUniqueOrThrow({
        where: { id: signedIn.principal.sessionId },
      });
      expect(session.revocationReason).toBe('access_lost');

      clock.advanceSeconds(61);
      await client.requestCode(number).expect(200);
      const code = await client.codeFor(number);
      const wrong = code === '000000' ? '000001' : '000000';
      await client.verify(number, wrong).expect(422);
      const verified = await client.verify(number, code).expect(403);
      expect((verified.body as ErrorResponseBody).code).toBe(
        'ACCOUNT_DISABLED',
      );
      expect(
        await prisma.authSession.count({
          where: { userId: signedIn.principal.userId },
        }),
      ).toBe(1);
    });
  });

  describe('the profile at sign-in', () => {
    it('says the profile is complete once the customer has a name, and null for staff', async () => {
      const number = phone();
      const first = await client.signIn(number);
      await request(app.getHttpServer())
        .patch('/v1/customer/profile')
        .set('Authorization', `Bearer ${first.accessToken}`)
        .send({ fullName: 'محمد العتيبي' })
        .expect(200);
      clock.advanceSeconds(61);

      const second = await client.signIn(number);
      const staff = phone('staff');
      await grant(staff, 'admin');
      const admin = await client.signIn(staff, 'admin');

      expect(first.profileComplete).toBe(false);
      expect(second.profileComplete).toBe(true);
      expect(admin.profileComplete).toBeNull();
      expect(
        (await client.me('customer', second.accessToken).expect(200)).body,
      ).toMatchObject({ fullName: 'محمد العتيبي', profileComplete: true });
    });
  });

  describe('deleting the account', () => {
    const http = () => request(app.getHttpServer());
    const bearer = (token: string): [string, string] => [
      'Authorization',
      `Bearer ${token}`,
    ];

    /** A signed-in customer whose account a test deletes (cleaned up by id). */
    async function customer(label = ''): Promise<SignedInBody> {
      const signedIn = await client.signIn(phone(label));
      deletedUserIds.push(signedIn.principal.userId);
      return signedIn;
    }

    it('removes everything personal, keeps the consent history ended withdrawn, and audits the reason', async () => {
      const signedIn = await customer();
      const { userId } = signedIn.principal;
      const number = (
        await prisma.user.findUniqueOrThrow({
          where: { id: userId },
        })
      ).phone;
      await http()
        .patch('/v1/customer/profile')
        .set(...bearer(signedIn.accessToken))
        .send({ fullName: 'محمد العتيبي', email: 'mohammed@example.com' })
        .expect(200);
      await http()
        .put('/v1/customer/profile/marketing-consent')
        .set(...bearer(signedIn.accessToken))
        .send({ granted: true })
        .expect(200);
      await http()
        .post('/v1/customer/addresses')
        .set(...bearer(signedIn.accessToken))
        .send({
          label: 'البيت',
          location: { latitude: 24.7136, longitude: 46.6753 },
        })
        .expect(201);

      await client.deleteAccount(signedIn.accessToken, 'privacy').expect(204);

      const user = await prisma.user.findUniqueOrThrow({
        where: { id: userId },
      });
      expect(user.phone).toBeNull();
      expect(user.deletedAt).toBeInstanceOf(Date);
      expect(await prisma.customerProfile.count({ where: { userId } })).toBe(0);
      expect(await prisma.customerAddress.count({ where: { userId } })).toBe(0);
      expect(await prisma.authSession.count({ where: { userId } })).toBe(0);
      expect(
        await prisma.refreshToken.count({
          where: { sessionId: signedIn.principal.sessionId },
        }),
      ).toBe(0);
      expect(
        await prisma.otpChallenge.count({ where: { phone: number ?? '' } }),
      ).toBe(0);
      expect(
        (
          await prisma.consentRecord.findMany({
            where: { userId },
            orderBy: { sequence: 'asc' },
          })
        ).map(({ granted, sequence, source }) => ({
          granted,
          sequence,
          source,
        })),
      ).toEqual([
        { granted: true, sequence: 1, source: 'customer' },
        { granted: false, sequence: 2, source: 'account_deletion' },
      ]);
      expect(
        await prisma.auditLog.findMany({
          where: { entityId: userId },
          select: { actorId: true, action: true, entity: true, metadata: true },
        }),
      ).toEqual([
        {
          actorId: userId,
          action: 'auth.account.deleted',
          entity: 'user',
          metadata: { reason: 'privacy' },
        },
      ]);
    });

    it("fails the deleted customer's old refresh token, and refuses the old access token", async () => {
      const signedIn = await customer();
      await client.deleteAccount(signedIn.accessToken).expect(204);

      const refreshed = await client.refresh(signedIn.refreshToken).expect(401);
      const me = await client.me('customer', signedIn.accessToken).expect(401);
      const save = await http()
        .patch('/v1/customer/profile')
        .set(...bearer(signedIn.accessToken))
        .send({ fullName: 'محمد' })
        .expect(401);
      const again = await client
        .deleteAccount(signedIn.accessToken)
        .expect(401);

      expect((refreshed.body as ErrorResponseBody).code).toBe(
        'REFRESH_TOKEN_INVALID',
      );
      for (const res of [me, save, again]) {
        expect((res.body as ErrorResponseBody).code).toBe('UNAUTHORIZED');
      }
    });

    it('lets the same phone sign up again as a new user with no old data', async () => {
      const number = phone();
      const old = await client.signIn(number);
      deletedUserIds.push(old.principal.userId);
      await http()
        .patch('/v1/customer/profile')
        .set(...bearer(old.accessToken))
        .send({ fullName: 'محمد العتيبي' })
        .expect(200);
      await http()
        .put('/v1/customer/profile/marketing-consent')
        .set(...bearer(old.accessToken))
        .send({ granted: true })
        .expect(200);
      await http()
        .post('/v1/customer/addresses')
        .set(...bearer(old.accessToken))
        .send({
          label: 'البيت',
          location: { latitude: 24.7136, longitude: 46.6753 },
        })
        .expect(201);
      await client.deleteAccount(old.accessToken).expect(204);

      const fresh = await client.signIn(number);

      expect(fresh.principal.userId).not.toBe(old.principal.userId);
      expect(fresh.profileComplete).toBe(false);
      expect(
        (await client.me('customer', fresh.accessToken).expect(200)).body,
      ).toMatchObject({
        phone: number,
        fullName: null,
        marketingConsent: { granted: false, changedAt: null },
      });
      expect(
        (
          await http()
            .get('/v1/customer/addresses')
            .set(...bearer(fresh.accessToken))
            .expect(200)
        ).body,
      ).toEqual({ items: [] });
    });

    it('refuses a sign-in older than ten minutes with RECENT_SIGN_IN_REQUIRED, and deletes after a new sign-in', async () => {
      const number = phone();
      const old = await client.signIn(number);
      deletedUserIds.push(old.principal.userId);
      clock.advanceSeconds(601);

      const refused = await client.deleteAccount(old.accessToken).expect(403);

      expect((refused.body as ErrorResponseBody).code).toBe(
        'RECENT_SIGN_IN_REQUIRED',
      );
      expect(
        (
          await prisma.user.findUniqueOrThrow({
            where: { id: old.principal.userId },
          })
        ).phone,
      ).toBe(number);

      const fresh = await client.signIn(number);
      await client.deleteAccount(fresh.accessToken).expect(204);
    });

    it('refuses a user with vendor access with ACCOUNT_HAS_STAFF_ACCESS, and deletes once the access is removed', async () => {
      const number = phone();
      const { userId } = await grant(number, 'vendor');
      deletedUserIds.push(userId);
      const signedIn = await client.signIn(number);

      const refused = await client
        .deleteAccount(signedIn.accessToken)
        .expect(409);
      expect((refused.body as ErrorResponseBody).code).toBe(
        'ACCOUNT_HAS_STAFF_ACCESS',
      );
      expect(
        (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).phone,
      ).toBe(number);

      await prisma.userAccess.updateMany({
        where: { userId },
        data: { deactivatedAt: new Date() },
      });
      await client.deleteAccount(signedIn.accessToken).expect(204);
    });

    it('refuses account deletion while an order is non-final, and deletes once it is final', async () => {
      const signedIn = await customer('active-order');
      const { userId } = signedIn.principal;
      const vendorId = await organisation(userId);
      const user = await prisma.user.findUniqueOrThrow({
        where: { id: userId },
      });
      const order = await prisma.order.create({
        data: {
          number: `JZ-E2E-ACTIVE-${userId.slice(-8)}`,
          userId,
          vendorId,
          status: 'new',
          orderType: 'ready_meat',
          fulfilmentMethod: 'pickup',
          fulfilmentDate: new Date('2026-12-01T00:00:00Z'),
          paymentMethod: 'cod',
          subtotalHalalas: 97_000n,
          vatHalalas: 12_652n,
          totalHalalas: 97_000n,
          deliveryFeeHalalas: 0,
          commissionBasisPoints: 0,
          customerName: 'Test Customer',
          customerPhone: user.phone ?? '+966500000000',
          vendorSnapshot: {
            name: { ar: 'متجر', en: 'Test Store' },
            phone: null,
            location: null,
            city: null,
          },
          pickupSnapshot: {
            name: { ar: 'متجر', en: 'Test Store' },
            address: null,
            location: null,
            phone: null,
            hours: null,
          },
          history: {
            create: {
              fromStatus: null,
              toStatus: 'new',
              actorType: 'customer',
              actorId: userId,
            },
          },
        },
      });

      const refused = await client
        .deleteAccount(signedIn.accessToken)
        .expect(409);

      expect((refused.body as ErrorResponseBody).code).toBe(
        'ACCOUNT_HAS_ACTIVE_ORDERS',
      );
      expect(
        (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).phone,
      ).toBe(user.phone);
      expect(
        await prisma.order.findUnique({ where: { id: order.id } }),
      ).not.toBe(null);

      // The order reaching a final state frees the account: an admin rejects the order
      // through the real transition route, and the same session may then delete it.
      const staff = phone('active-order-admin');
      await grant(staff, 'admin');
      const admin = await client.signIn(staff, 'admin');
      await http()
        .post(`/v1/admin/orders/${order.id}/transition`)
        .set(...bearer(admin.accessToken))
        .send({ to: 'cancelled', note: 'المتجر مغلق اليوم' })
        .expect(200);

      await client.deleteAccount(signedIn.accessToken).expect(204);
      expect(
        await prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      ).toMatchObject({ phone: null });
    });

    it('refuses a disabled user with ACCOUNT_DISABLED', async () => {
      const signedIn = await customer();
      await prisma.user.update({
        where: { id: signedIn.principal.userId },
        data: { disabledAt: new Date() },
      });

      const refused = await client
        .deleteAccount(signedIn.accessToken)
        .expect(403);

      expect((refused.body as ErrorResponseBody).code).toBe('ACCOUNT_DISABLED');
    });

    it('refuses a reason outside the list with VALIDATION_FAILED', async () => {
      const signedIn = await customer();

      const refused = await client
        .deleteAccount(signedIn.accessToken, 'my name is Mohammed')
        .expect(400);

      expect((refused.body as ErrorResponseBody).code).toBe(
        'VALIDATION_FAILED',
      );
    });

    it('signs in a new user, never into the deleted account, when a sign-in waited on the deletion', async () => {
      const number = phone();
      const old = await client.signIn(number);
      deletedUserIds.push(old.principal.userId);
      clock.advanceSeconds(61);
      await client.requestCode(number).expect(200);
      const code = await client.codeFor(number);

      // The deletion, then the sign-in, queue behind a lock on the user's row; the
      // sign-in has found the old account by then.
      const lock = await holdRowLock(prisma, 'users', old.principal.userId);
      let deletion!: ReturnType<typeof sent>;
      let signIn!: ReturnType<typeof sent>;
      try {
        deletion = sent(client.deleteAccount(old.accessToken));
        await lock.waitForWaiters(1, () => deletion.done);
        signIn = sent(client.verify(number, code));
        await lock.waitForWaiters(2, () => signIn.done);
      } finally {
        await lock.release();
      }
      const deleted = await deletion.response;
      const signedIn = await signIn.response;

      expect(deleted.status).toBe(204);
      expect(signedIn.status).toBe(200);
      const fresh = (signedIn.body as SignedInBody).principal.userId;
      expect(fresh).not.toBe(old.principal.userId);
      expect(
        await prisma.authSession.count({
          where: { userId: old.principal.userId },
        }),
      ).toBe(0);
      expect(await prisma.authSession.count({ where: { userId: fresh } })).toBe(
        1,
      );
    });

    it('refuses a profile save that waited on the deletion', async () => {
      const signedIn = await customer();
      const { userId } = signedIn.principal;

      const lock = await holdRowLock(prisma, 'users', userId);
      let deletion!: ReturnType<typeof sent>;
      let save!: ReturnType<typeof sent>;
      try {
        deletion = sent(client.deleteAccount(signedIn.accessToken));
        await lock.waitForWaiters(1, () => deletion.done);
        save = sent(
          http()
            .patch('/v1/customer/profile')
            .set(...bearer(signedIn.accessToken))
            .send({ fullName: 'محمد' }),
        );
        await lock.waitForWaiters(2, () => save.done);
      } finally {
        await lock.release();
      }

      expect((await deletion.response).status).toBe(204);
      const saved = await save.response;
      expect(saved.status).toBe(401);
      expect((saved.body as ErrorResponseBody).code).toBe('UNAUTHORIZED');
      expect(await prisma.customerProfile.count({ where: { userId } })).toBe(0);
    });
  });

  describe('a review account', () => {
    it('signs in with its fixed code and never triggers an SMS', async () => {
      const number = phone();
      const review = await start({
        overrides: [
          {
            provide: authConfig.KEY,
            useValue: {
              ...authConfig(),
              reviewAccounts: [{ phone: number, code: '135790' }],
            },
          },
        ],
      });

      await review.client.requestCode(number).expect(200);
      await review.client.verify(number, '135791').expect(422);
      const res = await review.client.verify(number, '135790').expect(200);

      expect((res.body as SignedInBody).principal.audience).toBe('customer');
      expect(review.sms.sent).toEqual([]);
      // Another phone on the same application still gets a real code.
      const other = phone('other');
      await review.client.requestCode(other).expect(200);
      expect(review.client.messagesTo(other)).toHaveLength(1);
    });
  });

  describe('signing key rotation', () => {
    it('accepts a token of the previous key after a rotation, and rejects it once that key is gone', async () => {
      const old = await client.signIn(phone());
      const current = authConfig().accessTokenKey;
      const next = { id: 'next', secret: `${current.secret}-rotated` };
      const rotated = await start({
        overrides: [
          {
            provide: authConfig.KEY,
            useValue: {
              ...authConfig(),
              accessTokenKey: next,
              previousAccessTokenKey: current,
            },
          },
        ],
      });
      const retired = await start({
        overrides: [
          {
            provide: authConfig.KEY,
            useValue: {
              ...authConfig(),
              accessTokenKey: next,
              previousAccessTokenKey: undefined,
            },
          },
        ],
      });

      await rotated.client.me('customer', old.accessToken).expect(200);
      const fresh = (await rotated.client.refresh(old.refreshToken).expect(200))
        .body as SignedInBody;
      await rotated.client.me('customer', fresh.accessToken).expect(200);
      // Nobody was signed out by the rotation; the old application no longer knows the new key.
      await client.me('customer', fresh.accessToken).expect(401);
      await retired.client.me('customer', old.accessToken).expect(401);
      await retired.client.me('customer', fresh.accessToken).expect(200);
    });
  });

  describe('Twilio Verify OTP (HTTP mocked)', () => {
    const TWILIO_VERIFY_SMS = {
      accountSid: `AC${'0'.repeat(32)}`,
      authToken: '0'.repeat(32),
      messagingServiceSid: undefined,
      verifyServiceSid: `VA${'1'.repeat(32)}`,
      endpoint: 'https://api.twilio.com/2010-04-01',
      verifyEndpoint: 'https://verify.twilio.com/v2',
    };

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('requests and verifies a customer OTP via Twilio Verify without devCode', async () => {
      const verifyApp = await start({
        overrides: [
          {
            provide: authConfig.KEY,
            useValue: { ...authConfig(), otpDelivery: 'twilio_verify' },
          },
          {
            provide: smsConfig.KEY,
            useValue: { ...smsConfig(), twilio: TWILIO_VERIFY_SMS },
          },
        ],
      });
      const customerPhone = phone('twilio-verify');
      const http = jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({ sid: `VE${'2'.repeat(32)}`, status: 'pending' }),
            { status: 201 },
          ),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ status: 'pending', valid: false }), {
            status: 200,
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ status: 'approved', valid: true }), {
            status: 200,
          }),
        );

      const requested = await request(verifyApp.app.getHttpServer())
        .post('/v1/public/auth/otp/request')
        .set('Accept-Language', 'ar')
        .send({ phone: customerPhone, audience: 'customer' })
        .expect(200);

      expect(requested.body).not.toHaveProperty('devCode');
      expect(http).toHaveBeenCalledTimes(1);

      const wrong = await request(verifyApp.app.getHttpServer())
        .post('/v1/public/auth/otp/verify')
        .send({
          phone: customerPhone,
          audience: 'customer',
          code: '000000',
          devicePlatform: 'android',
        })
        .expect(422);

      expect((wrong.body as ErrorResponseBody).code).toBe('OTP_INVALID');

      const ok = await request(verifyApp.app.getHttpServer())
        .post('/v1/public/auth/otp/verify')
        .send({
          phone: customerPhone,
          audience: 'customer',
          code: '123456',
          devicePlatform: 'android',
        })
        .expect(200);

      expect((ok.body as SignedInBody).accessToken).toEqual(expect.any(String));
      expect(http).toHaveBeenCalledTimes(3);
    });
  });
});
