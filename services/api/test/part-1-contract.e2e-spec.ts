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

const ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';

/**
 * The Part 1 (v1.1) contract routes before their tasks land: each needs its audience's
 * token, validates its input, and answers NOT_IMPLEMENTED (501) naming its task.
 * Each task replaces its rows here with its own e2e tests.
 */
describe('Part 1 contract (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let customer: SignedInBody;
  let admin: SignedInBody;
  const phones: string[] = [];

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    app = await createHttpApp({
      overrides: [{ provide: SMS_PORTS, useValue: [sms] }],
    });
    prisma = app.get(PrismaService);
    const auth = new AuthClient(app, sms);
    const customerPhone = testPhone('part1-contract-customer');
    const adminPhone = testPhone('part1-contract-admin');
    phones.push(customerPhone, adminPhone);
    customer = await auth.signIn(customerPhone);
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
  const codeOf = (body: unknown) => (body as ErrorResponseBody).code;

  const D = '2026-12-01';
  const valid = { reason: 'changed_mind', refundTo: 'wallet' };
  const adminCancel = { reason: 'العميل طلب الإلغاء', refundTo: 'wallet' };
  const KEY = '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90';
  const routes: [
    string,
    'get' | 'post' | 'patch' | 'delete',
    string,
    object | undefined,
    string,
  ][] = [
    [
      'customer',
      'post',
      `/v1/customer/orders/${ID}/cancel`,
      valid,
      'CAN-API-1',
    ],
    [
      'customer',
      'get',
      `/v1/customer/orders/${ID}/cancellation-quote`,
      undefined,
      'CAN-API-1',
    ],
    [
      'customer',
      'post',
      `/v1/customer/orders/${ID}/complaints`,
      {
        type: 'product_quality',
        description: 'اللحم وصل وفيه ريحة',
        mediaIds: [],
      },
      'CAN-API-1',
    ],
    ['customer', 'get', '/v1/customer/complaints', undefined, 'CAN-API-1'],
    [
      'customer',
      'get',
      `/v1/customer/complaints/${ID}`,
      undefined,
      'CAN-API-1',
    ],
    [
      'admin',
      'get',
      '/v1/admin/complaints?status=pending',
      undefined,
      'CAN-API-1',
    ],
    ['admin', 'get', `/v1/admin/complaints/${ID}`, undefined, 'CAN-API-1'],
    [
      'admin',
      'post',
      `/v1/admin/complaints/${ID}/resolve`,
      { refundHalalas: 0, replyToCustomer: 'نعتذر منك' },
      'CAN-API-1',
    ],
    [
      'admin',
      'post',
      `/v1/admin/complaints/${ID}/reject`,
      { replyToCustomer: 'نعتذر منك' },
      'CAN-API-1',
    ],
    [
      'admin',
      'post',
      `/v1/admin/complaints/${ID}/assign`,
      { staffUserId: null },
      'CAN-API-1',
    ],
    [
      'admin',
      'patch',
      `/v1/admin/complaints/${ID}`,
      { priority: 'urgent' },
      'CAN-API-1',
    ],
    [
      'admin',
      'post',
      `/v1/admin/orders/${ID}/cancel`,
      adminCancel,
      'CAN-API-1',
    ],
    [
      'admin',
      'get',
      `/v1/admin/orders/board?date=${D}`,
      undefined,
      'ADM-DSH-2',
    ],
    [
      'admin',
      'get',
      `/v1/admin/orders/export?from=${D}&to=${D}`,
      undefined,
      'ADM-DSH-2',
    ],
    ['admin', 'get', '/v1/admin/staff', undefined, 'ADM-API-1'],
    [
      'admin',
      'post',
      '/v1/admin/staff',
      { name: 'سارة', phone: '0500000001', roleId: ID },
      'ADM-API-1',
    ],
    [
      'admin',
      'patch',
      `/v1/admin/staff/${ID}`,
      { isActive: false },
      'ADM-API-1',
    ],
    ['admin', 'get', '/v1/admin/roles', undefined, 'ADM-API-1'],
    [
      'admin',
      'post',
      '/v1/admin/roles',
      { name: { ar: 'خدمة العملاء', en: 'Support' }, permissions: ['orders'] },
      'ADM-API-1',
    ],
    [
      'admin',
      'patch',
      `/v1/admin/roles/${ID}`,
      { permissions: ['orders', 'customers'] },
      'ADM-API-1',
    ],
    ['admin', 'get', '/v1/admin/audit-log', undefined, 'ADM-API-1'],
    ['admin', 'get', `/v1/admin/audit-log/${ID}`, undefined, 'ADM-API-1'],
    [
      'admin',
      'get',
      '/v1/admin/customers?status=blocked',
      undefined,
      'ADM-API-2',
    ],
    ['admin', 'get', `/v1/admin/customers/${ID}`, undefined, 'ADM-API-2'],
    [
      'admin',
      'post',
      `/v1/admin/customers/${ID}/block`,
      { reason: 'إساءة استخدام' },
      'ADM-API-2',
    ],
    [
      'admin',
      'post',
      `/v1/admin/customers/${ID}/unblock`,
      undefined,
      'ADM-API-2',
    ],
    [
      'admin',
      'get',
      `/v1/admin/dashboard/kpis?from=${D}&to=${D}`,
      undefined,
      'ADM-API-2',
    ],
    [
      'admin',
      'get',
      `/v1/admin/customers/${ID}/wallet/transactions`,
      undefined,
      'WAL-API-1',
    ],
    ['admin', 'get', '/v1/admin/campaigns', undefined, 'NOT-API-1'],
    [
      'admin',
      'post',
      '/v1/admin/campaigns',
      {
        titleAr: 'عرض',
        titleEn: 'Offer',
        bodyAr: 'خصم',
        bodyEn: 'Discount',
        segment: { kind: 'all' },
      },
      'NOT-API-1',
    ],
    [
      'admin',
      'post',
      '/v1/admin/campaigns/audience-preview',
      { segment: { kind: 'never_ordered' } },
      'NOT-API-1',
    ],
    ['admin', 'get', `/v1/admin/campaigns/${ID}`, undefined, 'NOT-API-1'],
    [
      'admin',
      'post',
      `/v1/admin/campaigns/${ID}/cancel`,
      undefined,
      'NOT-API-1',
    ],
  ];

  it.each(routes)(
    '%s %s %s answers NOT_IMPLEMENTED',
    async (who, method, path, body, task) => {
      const call = http()
        [method](path)
        .set(...token(who === 'admin' ? admin : customer))
        .set('Idempotency-Key', KEY);
      const res = await (body === undefined ? call : call.send(body)).expect(
        501,
      );

      expect(res.body).toMatchObject({
        code: 'NOT_IMPLEMENTED',
        details: { task },
      });
    },
  );

  it.each(routes)(
    '%s %s %s refuses no token and the other audience',
    async (who, method, path, body) => {
      const other = who === 'admin' ? customer : admin;
      const unsigned = await http()[method](path).expect(401);
      const call = http()
        [method](path)
        .set(...token(other));
      const wrong = await (body === undefined ? call : call.send(body)).expect(
        403,
      );

      expect(codeOf(unsigned.body)).toBe('UNAUTHORIZED');
      expect(codeOf(wrong.body)).toBe('FORBIDDEN');
    },
  );

  it('validates input before answering', async () => {
    const res = await http()
      .post(`/v1/customer/orders/${ID}/cancel`)
      .set(...token(customer))
      .set('Idempotency-Key', KEY)
      .send({ reason: 'changed_mind', refundTo: 'cash' })
      .expect(400);
    const board = await http()
      .get('/v1/admin/orders/board?date=18-12-2026')
      .set(...token(admin))
      .expect(400);

    expect(res.body).toMatchObject({ details: [{ field: 'refundTo' }] });
    expect(board.body).toMatchObject({ details: [{ field: 'date' }] });
  });

  it('answers every admin as an owner with every area until roles exist', async () => {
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
