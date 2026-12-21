import { Controller, Get, Logger, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AdminAccess } from '../auth/admin-access.type';
import type { AdminAccessReader } from '../auth/admin-access-reader.interface';
import type { AuthenticatedUser } from '../auth/authenticated-user.type';
import { Public } from '../decorators/public.decorator';
import { RequirePermission } from '../decorators/require-permission.decorator';
import { ErrorCode } from '../errors/error-code.enum';
import { AdminPermissionGuard } from './admin-permission.guard';

@Controller('admin')
@RequirePermission('orders')
class AdminOrdersController {
  @Get('orders')
  list(): void {}

  @Get('audit-log')
  @RequirePermission('audit')
  audit(): void {}

  @Get('open')
  @Public()
  open(): void {}

  @Get('reschedule')
  @RequirePermission('orders', 'delivery')
  reschedule(): void {}
}

@Controller('admin/media')
class AdminMediaController {
  @Get()
  upload(): void {}
}

@Controller('customer/orders')
class CustomerController {
  @Get()
  list(): void {}
}

const ADMIN: AuthenticatedUser = {
  userId: 'admin-1',
  sessionId: 'session-1',
  audience: 'admin',
  organisationId: null,
};

const reader = (access: AdminAccess | null): AdminAccessReader => ({
  accessOf: () => Promise.resolve(access),
});

async function run(
  controller: new () => object,
  method: string,
  user: AuthenticatedUser | undefined,
  access: AdminAccessReader | undefined,
): Promise<{ allowed: boolean } | { code: unknown }> {
  const context = {
    getHandler: () => (controller.prototype as Record<string, unknown>)[method],
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
  return new AdminPermissionGuard(new Reflector(), access)
    .canActivate(context)
    .then(
      (allowed) => ({ allowed }),
      (error: unknown) => ({
        code:
          typeof error === 'object' && error !== null && 'code' in error
            ? error.code
            : error,
        ...(typeof error === 'object' &&
        error !== null &&
        'details' in error &&
        error.details !== undefined
          ? { details: error.details }
          : {}),
      }),
    );
}

describe('AdminPermissionGuard', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const ordersOnly = reader({ isOwner: false, permissions: ['orders'] });

  it('lets a role with the area through', async () => {
    await expect(
      run(AdminOrdersController, 'list', ADMIN, ordersOnly),
    ).resolves.toEqual({ allowed: true });
  });

  it('refuses a role without the area, the method’s area winning over the class’s', async () => {
    await expect(
      run(AdminOrdersController, 'audit', ADMIN, ordersOnly),
    ).resolves.toEqual({
      code: ErrorCode.PERMISSION_DENIED,
      details: { permission: 'audit' },
    });
  });

  it('lets a role with any one of several areas through, and refuses one with none (`details.permission` the first)', async () => {
    const deliveryOnly = reader({ isOwner: false, permissions: ['delivery'] });
    const marketingOnly = reader({
      isOwner: false,
      permissions: ['marketing'],
    });
    for (const access of [ordersOnly, deliveryOnly]) {
      await expect(
        run(AdminOrdersController, 'reschedule', ADMIN, access),
      ).resolves.toEqual({ allowed: true });
    }
    await expect(
      run(AdminOrdersController, 'reschedule', ADMIN, marketingOnly),
    ).resolves.toEqual({
      code: ErrorCode.PERMISSION_DENIED,
      details: { permission: 'orders' },
    });
  });

  it('lets any active staff member open a route without an area', async () => {
    await expect(
      run(
        AdminMediaController,
        'upload',
        ADMIN,
        reader({ isOwner: false, permissions: [] }),
      ),
    ).resolves.toEqual({ allowed: true });
  });

  it('refuses a user who is not an active staff member, even without an area', async () => {
    await expect(
      run(AdminMediaController, 'upload', ADMIN, reader(null)),
    ).resolves.toEqual({ code: ErrorCode.PERMISSION_DENIED });
  });

  it('denies every admin route while no reader is bound', async () => {
    await expect(
      run(AdminMediaController, 'upload', ADMIN, undefined),
    ).resolves.toEqual({ code: ErrorCode.FORBIDDEN });
  });

  it('leaves other audiences and public admin routes alone', async () => {
    await expect(
      run(CustomerController, 'list', undefined, reader(null)),
    ).resolves.toEqual({ allowed: true });
    await expect(
      run(AdminOrdersController, 'open', undefined, reader(null)),
    ).resolves.toEqual({ allowed: true });
  });
});
