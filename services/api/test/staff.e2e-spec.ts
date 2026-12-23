import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { ADMIN_PERMISSIONS } from '@common/auth/admin-permissions.constants';
import { PrismaService } from '@infra/database/prisma.service';
import { SMS_PORTS } from '@integrations/sms';
import { FakeSmsProvider } from '@integrations/sms/testing';
import { STORAGE_PORT } from '@integrations/storage';
import { FakeStorageProvider } from '@integrations/storage/testing';
import { createHttpApp } from './support/create-http-app';
import { VendorJourney, type TestUser } from './support/vendor-journey';

/** Fills every path parameter: the guard refuses before anything reads it. */
const ANY_ID = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';

type RoleBody = {
  id: string;
  isOwner: boolean;
  permissions: string[];
  staffCount: number;
};
type StaffBody = {
  id: string;
  name: string;
  phone: string;
  role: { id: string };
  isActive: boolean;
};
type AuditBody = {
  id: string;
  number: string;
  actor: { id: string; name: string | null } | null;
  action: string;
  entity: { type: string; id: string; label: string | null };
  ip: string | null;
};
type AuditDetailBody = AuditBody & {
  before: { key: string; label: string; value: string | null }[] | null;
  after: { key: string; label: string; value: string | null }[] | null;
};

/**
 * Staff, roles, permissions and the audit log end to end (ADM-API-1): the `staffRoles`
 * flag, a role that allows only `orders` (its routes open, others PERMISSION_DENIED, and
 * `me` saying so), the owner role locked, no change to yourself, deactivation refusing
 * every admin route at once, and the audit entries with their snapshots. The admin
 * granted by the journey has no staff row, so it is an owner. The flag is on the shared
 * settings row, so the suite runs in the serial phase and puts it back.
 */
describe('Staff and roles (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let journey: VendorJourney;
  let owner: TestUser;
  let savedFeatures: unknown = {};
  const roleIds: string[] = [];

  beforeAll(async () => {
    const sms = new FakeSmsProvider();
    app = await createHttpApp({
      overrides: [
        { provide: SMS_PORTS, useValue: [sms] },
        { provide: STORAGE_PORT, useValue: new FakeStorageProvider() },
      ],
    });
    prisma = app.get(PrismaService);
    journey = new VendorJourney(app, sms, new FakeStorageProvider());
    const settings = await prisma.operationsSettings.findFirst({
      where: { singleton: true },
      select: { features: true },
    });
    savedFeatures = settings?.features ?? {};
    await setFlag(true);
    owner = await journey.admin();
  });

  afterAll(async () => {
    if (app === undefined) return;
    await prisma.auditLog.deleteMany({
      where: { action: { startsWith: 'staff.' }, actorId: owner?.userId },
    });
    await journey.cleanUp();
    await prisma.staffRole.deleteMany({ where: { id: { in: roleIds } } });
    await prisma.$executeRaw`
      UPDATE "operations_settings"
      SET "features" = ${JSON.stringify(savedFeatures)}::jsonb
      WHERE "singleton"`;
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const setFlag = (on: boolean) => prisma.$executeRaw`
    UPDATE "operations_settings"
    SET "features" = jsonb_set("features", '{staffRoles}', ${on ? 'true' : 'false'}::jsonb)
    WHERE "singleton"`;
  const as = (user: TestUser) => `Bearer ${user.accessToken}`;

  async function addRole(permissions: string[]): Promise<RoleBody> {
    const response = await http()
      .post('/v1/admin/roles')
      .set('Authorization', as(owner))
      .send({ name: { ar: 'مشرف طلبات', en: 'Orders desk' }, permissions })
      .expect(201);
    const role = response.body as RoleBody;
    roleIds.push(role.id);
    return role;
  }

  async function addStaff(roleId: string): Promise<{
    staff: StaffBody;
    user: TestUser;
  }> {
    const phone = journey.phone('staff');
    const response = await http()
      .post('/v1/admin/staff')
      .set('Authorization', as(owner))
      .send({ name: 'سارة', phone, roleId })
      .expect(201);
    return {
      staff: response.body as StaffBody,
      user: await journey.signIn(phone, 'admin'),
    };
  }

  it('answers FEATURE_DISABLED while the flag is off', async () => {
    await setFlag(false);
    try {
      const response = await http()
        .get('/v1/admin/roles')
        .set('Authorization', as(owner))
        .expect(404);
      expect(response.body).toMatchObject({ code: 'FEATURE_DISABLED' });
    } finally {
      await setFlag(true);
    }
  });

  it('still lists staff, deactivates them and shows the audit log while the flag is off (A-21)', async () => {
    const role = await addRole(['orders']);
    const { staff } = await addStaff(role.id);
    await setFlag(false);
    try {
      await http()
        .get('/v1/admin/staff')
        .set('Authorization', as(owner))
        .expect(200);
      await http()
        .patch(`/v1/admin/staff/${staff.id}`)
        .set('Authorization', as(owner))
        .send({ isActive: false })
        .expect(200);
      const roleChange = await http()
        .patch(`/v1/admin/staff/${staff.id}`)
        .set('Authorization', as(owner))
        .send({ roleId: role.id })
        .expect(404);
      expect(roleChange.body).toMatchObject({ code: 'FEATURE_DISABLED' });
      const log = await http()
        .get('/v1/admin/audit-log')
        .set('Authorization', as(owner))
        .expect(200);
      const [entry] = (log.body as { items: { id: string }[] }).items;
      await http()
        .get(`/v1/admin/audit-log/${entry.id}`)
        .set('Authorization', as(owner))
        .expect(200);
      await http()
        .post('/v1/admin/staff')
        .set('Authorization', as(owner))
        .send({ name: 'سارة', phone: journey.phone('staff'), roleId: role.id })
        .expect(404);
    } finally {
      await setFlag(true);
    }
  });

  it('lists the owner role first, with every area, and refuses to change it', async () => {
    const response = await http()
      .get('/v1/admin/roles')
      .set('Authorization', as(owner))
      .expect(200);
    const [first] = (response.body as { items: RoleBody[] }).items;
    expect(first).toMatchObject({ isOwner: true });
    // Every area, whatever areas are added later.
    expect([...(first?.permissions ?? [])].sort()).toEqual(
      [...ADMIN_PERMISSIONS].sort(),
    );

    const locked = await http()
      .patch(`/v1/admin/roles/${first?.id}`)
      .set('Authorization', as(owner))
      .send({ permissions: ['orders'] })
      .expect(409);
    expect(locked.body).toMatchObject({ code: 'ROLE_LOCKED' });
  });

  it('gives a staff member exactly the areas of their role, from their next request', async () => {
    const role = await addRole(['orders']);
    const { staff, user } = await addStaff(role.id);
    expect(staff).toMatchObject({
      name: 'سارة',
      role: { id: role.id },
      isActive: true,
    });
    expect(staff.phone).toContain('*');

    const me = await http()
      .get('/v1/admin/me')
      .set('Authorization', as(user))
      .expect(200);
    const platform = await prisma.vendor.findFirst({
      where: { isPlatform: true },
      select: { id: true },
    });
    expect(me.body).toMatchObject({
      isOwner: false,
      permissions: ['orders'],
      // U-21: the platform store without the vendors area
      platformVendorId: platform?.id ?? null,
    });
    await http()
      .get('/v1/admin/orders')
      .set('Authorization', as(user))
      .expect(200);
    const denied = await http()
      .get('/v1/admin/customers')
      .set('Authorization', as(user))
      .expect(403);
    expect(denied.body).toMatchObject({
      code: 'PERMISSION_DENIED',
      details: { permission: 'customers' },
    });
    await http()
      .get('/v1/admin/staff')
      .set('Authorization', as(user))
      .expect(403);

    await http()
      .patch(`/v1/admin/roles/${role.id}`)
      .set('Authorization', as(owner))
      .send({ permissions: ['orders', 'customers'] })
      .expect(200);
    await http()
      .get('/v1/admin/customers')
      .set('Authorization', as(user))
      .expect(200);
  });

  it('adds a role with no areas, which allows nothing until areas are given (U-20)', async () => {
    const empty = await addRole([]);
    expect(empty).toMatchObject({ permissions: [], isOwner: false });
    const { user } = await addStaff(empty.id);
    await http()
      .get('/v1/admin/orders')
      .set('Authorization', as(user))
      .expect(403);
    await http()
      .patch(`/v1/admin/roles/${empty.id}`)
      .set('Authorization', as(owner))
      .send({ permissions: ['orders'] })
      .expect(200);
    await http()
      .get('/v1/admin/orders')
      .set('Authorization', as(user))
      .expect(200);
  });

  it('refuses a second staff member on the same mobile', async () => {
    const role = await addRole(['orders']);
    const phone = journey.phone('twice');
    const body = { name: 'خالد', phone, roleId: role.id };
    await http()
      .post('/v1/admin/staff')
      .set('Authorization', as(owner))
      .send(body)
      .expect(201);

    const again = await http()
      .post('/v1/admin/staff')
      .set('Authorization', as(owner))
      .send(body)
      .expect(409);
    expect(again.body).toMatchObject({ code: 'STAFF_ALREADY_EXISTS' });
  });

  it('refuses a staff manager raising their own role or granting areas they lack', async () => {
    const own = await addRole(['staff']);
    // Not above the manager: changing it is fine, giving it an area they lack is not.
    const other = await addRole(['staff']);
    const finance = await addRole(['finance']);
    const { user: manager } = await addStaff(own.id);

    const raise = await http()
      .patch(`/v1/admin/roles/${own.id}`)
      .set('Authorization', as(manager))
      .send({ permissions: ['staff', 'finance', 'settings'] })
      .expect(409);
    expect(raise.body).toMatchObject({ code: 'ROLE_SELF_CHANGE' });

    for (const [method, path, body] of [
      [
        'patch',
        `/v1/admin/roles/${other.id}`,
        { permissions: ['staff', 'finance'] },
      ],
      [
        'post',
        '/v1/admin/roles',
        { name: { ar: 'مالية', en: 'Finance' }, permissions: ['finance'] },
      ],
      [
        'post',
        '/v1/admin/staff',
        { name: 'خالد', phone: journey.phone('grant'), roleId: finance.id },
      ],
    ] as const) {
      const response = await http()
        [method](path)
        .set('Authorization', as(manager))
        .send(body)
        .expect(403);
      expect(response.body).toMatchObject({ code: 'PERMISSION_NOT_HELD' });
    }

    const roles = await prisma.staffRole.findMany({
      where: { id: { in: [own.id, other.id] } },
      select: { permissions: true },
      orderBy: { createdAt: 'asc' },
    });
    expect(roles.map((role) => role.permissions)).toEqual([
      ['staff'],
      ['staff'],
    ]);
    // Within what they hold, they still manage roles.
    const mine = await addRole(['staff']);
    await http()
      .patch(`/v1/admin/roles/${mine.id}`)
      .set('Authorization', as(manager))
      .send({ name: { ar: 'إدارة الموظفين', en: 'Staff desk' } })
      .expect(200);
  });

  it('refuses a manager adding an owner without a staff row as staff, and the owner stays one (A-1)', async () => {
    const own = await addRole(['staff', 'orders']);
    const orders = await addRole(['orders']);
    const { user: manager } = await addStaff(own.id);

    const byManager = await http()
      .post('/v1/admin/staff')
      .set('Authorization', as(manager))
      .send({ name: 'مالك', phone: owner.phone, roleId: orders.id })
      .expect(409);
    expect(byManager.body).toMatchObject({ code: 'ROLE_LOCKED' });
    const byOwner = await http()
      .post('/v1/admin/staff')
      .set('Authorization', as(owner))
      .send({ name: 'مالك', phone: owner.phone, roleId: orders.id })
      .expect(409);
    expect(byOwner.body).toMatchObject({ code: 'STAFF_ALREADY_EXISTS' });

    expect(
      await prisma.staffMember.count({ where: { userId: owner.userId } }),
    ).toBe(0);
    const me = await http()
      .get('/v1/admin/me')
      .set('Authorization', as(owner))
      .expect(200);
    expect(me.body).toMatchObject({ isOwner: true });
  });

  it('refuses a manager changing the role of staff above them, or cutting down a role above them, with TARGET_ABOVE_YOU (A-2, A-3, R-A-1)', async () => {
    const own = await addRole(['staff', 'orders']);
    const above = await addRole(['staff', 'finance']);
    const orders = await addRole(['orders']);
    const { user: manager } = await addStaff(own.id);
    const { staff: senior } = await addStaff(above.id);

    const demote = await http()
      .patch(`/v1/admin/staff/${senior.id}`)
      .set('Authorization', as(manager))
      .send({ roleId: orders.id })
      .expect(403);
    expect(demote.body).toMatchObject({
      code: 'TARGET_ABOVE_YOU',
      message: 'ما تقدر تعدّل على شخص أو دور عنده صلاحيات أكثر منك',
    });
    const deactivate = await http()
      .patch(`/v1/admin/staff/${senior.id}`)
      .set('Authorization', as(manager))
      .send({ isActive: false })
      .expect(403);
    expect(deactivate.body).toMatchObject({ code: 'TARGET_ABOVE_YOU' });
    const cut = await http()
      .patch(`/v1/admin/roles/${above.id}`)
      .set('Authorization', as(manager))
      .send({ permissions: ['staff'] })
      .expect(403);
    expect(cut.body).toMatchObject({ code: 'TARGET_ABOVE_YOU' });
    const rename = await http()
      .patch(`/v1/admin/roles/${above.id}`)
      .set('Authorization', as(manager))
      .send({ name: { ar: 'مالية', en: 'Finance' } })
      .expect(403);
    expect(rename.body).toMatchObject({ code: 'TARGET_ABOVE_YOU' });
    // Giving a role with an area they lack is still PERMISSION_NOT_HELD.
    const raise = await http()
      .patch(`/v1/admin/roles/${orders.id}`)
      .set('Authorization', as(manager))
      .send({ permissions: ['orders', 'finance'] })
      .expect(403);
    expect(raise.body).toMatchObject({ code: 'PERMISSION_NOT_HELD' });
    expect(
      await prisma.staffMember.findUnique({
        where: { userId: senior.id },
        select: { deactivatedAt: true },
      }),
    ).toEqual({ deactivatedAt: null });

    expect(
      await prisma.staffMember.findUnique({
        where: { userId: senior.id },
        select: { roleId: true },
      }),
    ).toEqual({ roleId: above.id });
    expect(
      (
        await prisma.staffRole.findUnique({
          where: { id: above.id },
          select: { permissions: true },
        })
      )?.permissions,
    ).toEqual(['staff', 'finance']);
  });

  it('keeps old tokens dead after a deactivated staff member is reactivated (A-5)', async () => {
    const role = await addRole(['orders']);
    const { staff, user } = await addStaff(role.id);
    for (const isActive of [false, true]) {
      await http()
        .patch(`/v1/admin/staff/${staff.id}`)
        .set('Authorization', as(owner))
        .send({ isActive })
        .expect(200);
    }

    await http().get('/v1/admin/me').set('Authorization', as(user)).expect(401);
    await journey.refresh(user.refreshToken).expect(401);
    // Past the resend wait of the first code: drop it rather than wait a minute.
    await prisma.otpChallenge.deleteMany({ where: { phone: user.phone } });
    const again = await journey.signIn(user.phone, 'admin');
    await http()
      .get('/v1/admin/orders')
      .set('Authorization', as(again))
      .expect(200);
  });

  it('sends a staff mobile a customer code like any number, and refuses it at verify with ACCOUNT_IS_STAFF (A-11, R-A-3)', async () => {
    // journey.verify asks for the code first and expects 200, as for any number.
    const response = await journey.verify(owner.phone, 'customer');
    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({
      code: 'ACCOUNT_IS_STAFF',
      message: 'الرقم مسجّل كموظف، استخدم رقم ثاني للطلب',
    });
  });

  it('refuses a deactivated staff mobile in the customer app too (R-A-2)', async () => {
    const role = await addRole(['orders']);
    const { staff, user } = await addStaff(role.id);
    await http()
      .patch(`/v1/admin/staff/${staff.id}`)
      .set('Authorization', as(owner))
      .send({ isActive: false })
      .expect(200);

    const response = await journey.verify(user.phone, 'customer');
    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: 'ACCOUNT_IS_STAFF' });
    expect(
      await prisma.authSession.count({
        where: { userId: staff.id, audience: 'customer' },
      }),
    ).toBe(0);
  });

  it('refuses reactivating staff whose mobile signed in to the customer app with STAFF_PHONE_IS_CUSTOMER (R-A-2)', async () => {
    const role = await addRole(['orders']);
    const { staff } = await addStaff(role.id);
    await http()
      .patch(`/v1/admin/staff/${staff.id}`)
      .set('Authorization', as(owner))
      .send({ isActive: false })
      .expect(200);
    // A customer session from before deactivated staff were refused in the customer app.
    await prisma.authSession.create({
      data: {
        userId: staff.id,
        audience: 'customer',
        devicePlatform: 'ios',
        lastUsedAt: new Date(),
        revokedAt: new Date(),
        revocationReason: 'access_lost',
      },
    });

    const response = await http()
      .patch(`/v1/admin/staff/${staff.id}`)
      .set('Authorization', as(owner))
      .send({ isActive: true })
      .expect(409);
    expect(response.body).toMatchObject({ code: 'STAFF_PHONE_IS_CUSTOMER' });
    expect(
      await prisma.staffMember.findUnique({
        where: { userId: staff.id },
        select: { deactivatedAt: true },
      }),
    ).not.toEqual({ deactivatedAt: null });
  });

  it('pages staff and roles 100 at a time, as the dashboard asks, and no more', async () => {
    for (const path of ['/v1/admin/staff', '/v1/admin/roles']) {
      await http()
        .get(path)
        .query({ limit: 100 })
        .set('Authorization', as(owner))
        .expect(200);
      const tooMany = await http()
        .get(path)
        .query({ limit: 101 })
        .set('Authorization', as(owner))
        .expect(400);
      expect(tooMany.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    }
  });

  it('refuses a customer’s mobile as staff, and the customer stays listed', async () => {
    const customer = await journey.customer('staff-customer');
    const role = await addRole(['orders']);

    const response = await http()
      .post('/v1/admin/staff')
      .set('Authorization', as(owner))
      .send({ name: 'عميل', phone: customer.phone, roleId: role.id })
      .expect(409);
    expect(response.body).toMatchObject({ code: 'STAFF_PHONE_IS_CUSTOMER' });

    await http()
      .get(`/v1/admin/customers/${customer.userId}`)
      .set('Authorization', as(owner))
      .expect(200);
    expect(
      await prisma.userAccess.count({ where: { userId: customer.userId } }),
    ).toBe(0);
  });

  it('refuses a change to yourself, with a message for what was changed (R-A-1)', async () => {
    const response = await http()
      .patch(`/v1/admin/staff/${owner.userId}`)
      .set('Authorization', as(owner))
      .send({ isActive: false })
      .expect(409);
    expect(response.body).toMatchObject({
      code: 'STAFF_SELF_CHANGE',
      message: 'ما تقدر توقف حسابك بنفسك',
    });
    const role = await addRole(['orders']);
    const ownRole = await http()
      .patch(`/v1/admin/staff/${owner.userId}`)
      .set('Authorization', as(owner))
      .send({ roleId: role.id })
      .expect(409);
    expect(ownRole.body).toMatchObject({
      code: 'STAFF_SELF_ROLE_CHANGE',
      message: 'ما تقدر تغيّر دورك بنفسك',
    });
  });

  it('shuts a deactivated staff member out of every admin route at once', async () => {
    const role = await addRole(['orders']);
    const { staff, user } = await addStaff(role.id);

    const changed = await http()
      .patch(`/v1/admin/staff/${staff.id}`)
      .set('Authorization', as(owner))
      .send({ isActive: false })
      .expect(200);
    expect(changed.body).toMatchObject({ isActive: false });

    // Their session ended with the deactivation, so the token is no longer accepted.
    await http().get('/v1/admin/me').set('Authorization', as(user)).expect(401);
    await http()
      .get('/v1/admin/orders')
      .set('Authorization', as(user))
      .expect(401);
    await journey.refresh(user.refreshToken).expect(401);
  });

  it('records each change with its snapshots, and finds it by number and name', async () => {
    const role = await addRole(['orders']);
    await http()
      .patch(`/v1/admin/roles/${role.id}`)
      .set('Authorization', as(owner))
      .send({ permissions: ['orders', 'finance'] })
      .expect(200);

    const list = await http()
      .get('/v1/admin/audit-log')
      .query({ actorId: owner.userId, action: 'staff.role.changed' })
      .set('Authorization', as(owner))
      .expect(200);
    const entry = (list.body as { items: AuditBody[] }).items.find(
      (item) => item.entity.id === role.id,
    );
    expect(entry).toMatchObject({
      // The owner from admin:create has no staff row: named by their phone.
      actor: { id: owner.userId, name: owner.phone },
      entity: { type: 'staff_role', label: 'مشرف طلبات' },
    });
    expect(entry?.number).toMatch(/^A-\d+$/);

    const detail = await http()
      .get(`/v1/admin/audit-log/${entry?.id}`)
      .set('Authorization', as(owner))
      .set('Accept-Language', 'en')
      .expect(200);
    const body = detail.body as AuditDetailBody;
    expect(body.before).toContainEqual({
      key: 'permissions',
      label: 'Areas',
      value: 'orders',
    });
    expect(body.after).toContainEqual({
      key: 'permissions',
      label: 'Areas',
      value: 'orders, finance',
    });

    const byNumber = await http()
      .get('/v1/admin/audit-log')
      .query({ q: entry?.number })
      .set('Authorization', as(owner))
      .expect(200);
    expect(
      (byNumber.body as { items: AuditBody[] }).items.map((item) => item.id),
    ).toEqual([entry?.id]);

    // A range that ends before it starts (A-25).
    const backwards = await http()
      .get('/v1/admin/audit-log')
      .query({ from: '2026-12-10', to: '2026-12-01' })
      .set('Authorization', as(owner))
      .expect(400);
    expect(backwards.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'to', constraints: ['afterFrom'] }],
    });
    await http()
      .get('/v1/admin/audit-log')
      .query({ from: '2026-12-01', to: '2026-12-01' })
      .set('Authorization', as(owner))
      .expect(200);
  });

  it('refuses the last active owner being deactivated or demoted', async () => {
    const roles = await http()
      .get('/v1/admin/roles')
      .set('Authorization', as(owner))
      .expect(200);
    const ownerRole = (roles.body as { items: RoleBody[] }).items[0];
    // The journey's admin has no staff row, so this is the only owner the rule counts.
    const { staff } = await addStaff(ownerRole?.id ?? '');
    const other = await addRole(['orders']);

    for (const change of [{ isActive: false }, { roleId: other.id }]) {
      const response = await http()
        .patch(`/v1/admin/staff/${staff.id}`)
        .set('Authorization', as(owner))
        .send(change)
        .expect(409);
      expect(response.body).toMatchObject({ code: 'ROLE_LOCKED' });
    }
  });

  it('refuses every admin endpoint with an area to a role without it', async () => {
    // A role with only `kitchens` opens the kitchens routes (KIT-API-1) and no other area's.
    const role = await addRole(['kitchens']);
    const { user } = await addStaff(role.id);
    const document = JSON.parse(
      readFileSync(join(__dirname, '..', 'openapi.json'), 'utf8'),
    ) as { paths: Record<string, Record<string, unknown>> };
    const open = new Set([
      'get /v1/admin/me',
      'post /v1/admin/auth/logout-all',
      'post /v1/admin/media/uploads',
      'post /v1/admin/media/{id}/confirm',
    ]);
    const kitchensArea =
      /^\/v1\/admin\/(kitchens|dishes|cooking-jobs)(\/|$)|^\/v1\/admin\/products\/\{id\}\/cooking$/;
    const routes = Object.entries(document.paths).flatMap(([path, methods]) =>
      path.startsWith('/v1/admin/') && !kitchensArea.test(path)
        ? Object.keys(methods).map((method) => `${method} ${path}`)
        : [],
    );
    expect(routes.length).toBeGreaterThan(50);

    const allowed: string[] = [];
    for (const route of routes.filter((item) => !open.has(item))) {
      const [method = '', path = ''] = route.split(' ');
      const url = path.replace(/\{[^}]+\}/g, ANY_ID);
      const response = await http()
        [method as 'get' | 'post' | 'put' | 'patch' | 'delete'](url)
        .set('Authorization', as(user))
        .send({});
      if (
        response.status !== 403 ||
        (response.body as { code?: string }).code !== 'PERMISSION_DENIED'
      ) {
        allowed.push(`${route}: ${response.status}`);
      }
    }
    expect(allowed).toEqual([]);
  });
});
