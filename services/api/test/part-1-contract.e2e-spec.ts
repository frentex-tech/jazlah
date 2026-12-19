import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { UsersService } from '@modules/users';
import { AuthClient, type SignedInBody } from './support/auth-client';
import { createHttpApp } from './support/create-http-app';
import { testPhone } from './support/test-phone';

/**
 * What is left of the Part 1 (v1.1) contract once every task landed with its own e2e
 * tests: the admin board validates its date, and `GET /v1/admin/me` answers an owner.
 */
describe('Part 1 contract (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: SignedInBody;
  const phones: string[] = [];

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    app = await createHttpApp({
      overrides: [{ provide: SMS_PORTS, useValue: [sms] }],
    });
    prisma = app.get(PrismaService);
    const auth = new AuthClient(app, sms);
    const adminPhone = testPhone('part1-contract-admin');
    phones.push(adminPhone);
    await app.get(UsersService).grantAdminAccess(adminPhone);
    admin = await auth.signIn(adminPhone, 'admin');
  });

  afterAll(async () => {
    if (app === undefined) {
      return;
    }
    const users = await prisma.user.findMany({
      where: { phone: { in: phones } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
    await prisma.otpChallenge.deleteMany({ where: { phone: { in: phones } } });
    await prisma.userAccess.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.consentRecord.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const token = (user: SignedInBody): [string, string] => [
    'Authorization',
    `Bearer ${user.accessToken}`,
  ];
  it('validates input before answering', async () => {
    const board = await http()
      .get('/v1/admin/orders/board?date=18-12-2026')
      .set(...token(admin))
      .expect(400);

    expect(board.body).toMatchObject({ details: [{ field: 'date' }] });
  });

  it('answers an admin granted by `pnpm admin:create` as an owner with every area', async () => {
    const res = await http()
      .get('/v1/admin/me')
      .set(...token(admin))
      .expect(200);

    expect(res.body).toMatchObject({ isOwner: true });
    expect((res.body as { permissions: string[] }).permissions).toContain(
      'staff',
    );
  });
});
