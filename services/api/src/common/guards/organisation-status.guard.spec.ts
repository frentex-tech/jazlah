import { Controller, Get, Logger, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedUser } from '../auth/authenticated-user.type';
import type { CustomerStatusChecker } from '../auth/customer-status-checker.interface';
import type { KitchenAccessChecker } from '../auth/kitchen-access-checker.interface';
import type { VendorStatusChecker } from '../auth/vendor-status-checker.interface';
import { Public } from '../decorators/public.decorator';
import { ErrorCode } from '../errors/error-code.enum';
import { OrganisationStatusGuard } from './organisation-status.guard';

const ACTIVE_VENDOR = '00000000-0000-4000-8000-00000000000a';
const SUSPENDED_VENDOR = '00000000-0000-4000-8000-00000000000b';

@Controller('vendor/profile')
class VendorController {
  @Get()
  read(): void {}

  @Get('open')
  @Public()
  open(): void {}
}

@Controller('customer/orders')
class CustomerController {
  @Get()
  list(): void {}
}

@Controller('kitchen/jobs')
class KitchenController {
  @Get()
  list(): void {}
}

const KITCHEN_ID = '00000000-0000-4000-8000-00000000000c';
const kitchenUser = (organisationId: string | null): AuthenticatedUser => ({
  userId: 'user-3',
  sessionId: 'session-3',
  audience: 'kitchen',
  organisationId,
});

const vendorUser = (organisationId: string | null): AuthenticatedUser => ({
  userId: 'user-1',
  sessionId: 'session-1',
  audience: 'vendor',
  organisationId,
});

const CUSTOMER: AuthenticatedUser = {
  userId: 'user-2',
  sessionId: 'session-2',
  audience: 'customer',
  organisationId: null,
};

/** A checker that knows one suspended vendor, and records what it was asked. */
function checker(): VendorStatusChecker & { asked: string[] } {
  const asked: string[] = [];
  return {
    asked,
    isSuspended: (vendorId) => {
      asked.push(vendorId);
      return Promise.resolve(vendorId === SUSPENDED_VENDOR);
    },
  };
}

async function run(
  controller: new () => object,
  method: string,
  user: AuthenticatedUser | undefined,
  vendors: VendorStatusChecker | undefined,
  customers?: CustomerStatusChecker,
  kitchens?: KitchenAccessChecker,
): Promise<{ allowed: boolean } | { code: unknown }> {
  const context = {
    getHandler: () => (controller.prototype as Record<string, unknown>)[method],
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
  const guard = new OrganisationStatusGuard(
    new Reflector(),
    vendors,
    customers,
    kitchens,
  );
  return guard.canActivate(context).then(
    (allowed) => ({ allowed }),
    (error: unknown) => ({
      code:
        typeof error === 'object' && error !== null && 'code' in error
          ? error.code
          : error,
    }),
  );
}

describe('OrganisationStatusGuard', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lets an active vendor through, asking about its own organisation', async () => {
    const vendors = checker();

    await expect(
      run(VendorController, 'read', vendorUser(ACTIVE_VENDOR), vendors),
    ).resolves.toEqual({ allowed: true });
    expect(vendors.asked).toEqual([ACTIVE_VENDOR]);
  });

  it('refuses a suspended vendor with VENDOR_SUSPENDED', async () => {
    await expect(
      run(VendorController, 'read', vendorUser(SUSPENDED_VENDOR), checker()),
    ).resolves.toEqual({ code: ErrorCode.VENDOR_SUSPENDED });
  });

  it('leaves other audiences alone and asks nothing', async () => {
    const vendors = checker();

    await expect(
      run(CustomerController, 'list', CUSTOMER, vendors),
    ).resolves.toEqual({ allowed: true });
    await expect(
      run(CustomerController, 'list', CUSTOMER, undefined),
    ).resolves.toEqual({ allowed: true });
    expect(vendors.asked).toEqual([]);
  });

  it('denies every vendor route while no checker is bound', async () => {
    await expect(
      run(VendorController, 'read', vendorUser(ACTIVE_VENDOR), undefined),
    ).resolves.toEqual({ code: ErrorCode.FORBIDDEN });
  });

  it('denies a vendor route marked @Public(), even for an active vendor', async () => {
    await expect(
      run(VendorController, 'open', vendorUser(ACTIVE_VENDOR), checker()),
    ).resolves.toEqual({ code: ErrorCode.FORBIDDEN });
    await expect(
      run(VendorController, 'open', undefined, checker()),
    ).resolves.toEqual({ code: ErrorCode.FORBIDDEN });
  });

  it('denies a vendor route reached without a vendor organisation', async () => {
    await expect(
      run(VendorController, 'read', vendorUser(null), checker()),
    ).resolves.toEqual({ code: ErrorCode.FORBIDDEN });
    await expect(
      run(VendorController, 'read', CUSTOMER, checker()),
    ).resolves.toEqual({ code: ErrorCode.FORBIDDEN });
  });

  it('refuses a blocked customer on a customer route, and lets an active one through', async () => {
    const blocked: CustomerStatusChecker = {
      isBlocked: (userId) => Promise.resolve(userId === CUSTOMER.userId),
    };
    const active: CustomerStatusChecker = {
      isBlocked: () => Promise.resolve(false),
    };

    expect(
      await run(CustomerController, 'list', CUSTOMER, checker(), blocked),
    ).toEqual({ code: ErrorCode.ACCOUNT_DISABLED });
    expect(
      await run(CustomerController, 'list', CUSTOMER, checker(), active),
    ).toEqual({ allowed: true });
    expect(
      await run(CustomerController, 'list', undefined, checker(), blocked),
    ).toEqual({ allowed: true });
  });

  it('refuses a deactivated kitchen user on a kitchen route at once, and lets an active one through', async () => {
    const access = (active: boolean): KitchenAccessChecker => ({
      isActive: (userId, kitchenId) =>
        Promise.resolve(
          active && userId === 'user-3' && kitchenId === KITCHEN_ID,
        ),
    });

    expect(
      await run(
        KitchenController,
        'list',
        kitchenUser(KITCHEN_ID),
        checker(),
        undefined,
        access(false),
      ),
    ).toEqual({ code: ErrorCode.ACCOUNT_DISABLED });
    expect(
      await run(
        KitchenController,
        'list',
        kitchenUser(null),
        checker(),
        undefined,
        access(true),
      ),
    ).toEqual({ code: ErrorCode.ACCOUNT_DISABLED });
    expect(
      await run(
        KitchenController,
        'list',
        kitchenUser(KITCHEN_ID),
        checker(),
        undefined,
        access(true),
      ),
    ).toEqual({ allowed: true });
    expect(
      await run(
        KitchenController,
        'list',
        undefined,
        checker(),
        undefined,
        access(false),
      ),
    ).toEqual({ allowed: true });
  });
});
