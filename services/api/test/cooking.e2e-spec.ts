import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { ErrorResponseBody } from '@common/filters/error-response-body.interface';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

const ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';

/**
 * The KIT-API-2 contract skeleton (kitchens.md §5.7, §5.8): an admin and a kitchen route
 * need their audience's token and answer NOT_IMPLEMENTED naming the task. It writes no
 * settings (the skeleton checks no flag), so it runs in the parallel phase; the logic
 * replaces it with the cooking jobs' own tests.
 */
describe('Cooking jobs contract (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let admin: TestUser;
  let kitchen: TestUser;
  let kitchenId: string;
  const run = randomUUID().slice(0, 8);

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    app = await createHttpApp({
      overrides: [{ provide: SMS_PORTS, useValue: [sms] }],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, new FakeStorageProvider());
    admin = await journey.admin();
    kitchenId = (
      await prisma.kitchen.create({
        data: {
          nameAr: `مطبخ عقد ${run}`,
          nameEn: `Contract kitchen ${run}`,
          city: 'الرياض',
          address: 'حي الملقا',
          latitude: 24.8,
          longitude: 46.6,
          dailyCapacity: 10,
        },
      })
    ).id;
    const phone = journey.phone('cooking-kitchen');
    const user = await prisma.user.create({ data: { phone } });
    await prisma.userAccess.create({
      data: { userId: user.id, audience: 'kitchen', kitchenId },
    });
    kitchen = await journey.signIn(phone, 'kitchen');
  });

  afterAll(async () => {
    if (app === undefined) return;
    await journey.cleanUp();
    await prisma.kitchen.deleteMany({ where: { id: kitchenId } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;

  it.each([
    ['admin', `/v1/admin/cooking-jobs/${ID}`],
    ['kitchen', `/v1/kitchen/jobs/${ID}`],
  ] as const)(
    'answers NOT_IMPLEMENTED on the %s route, and 401 without a token',
    async (audience, path) => {
      await http().get(path).expect(401);
      const answer = await http()
        .get(path)
        .set('Authorization', as(audience === 'admin' ? admin : kitchen))
        .expect(501);
      const body = answer.body as ErrorResponseBody;
      expect(body.code).toBe('NOT_IMPLEMENTED');
      expect(body.details).toEqual({ task: 'KIT-API-2' });
    },
  );
});
