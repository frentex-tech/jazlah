import { Controller, Get, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeatureFlag } from './feature-flag.type';
import { FeatureGuard } from './feature.guard';
import type { FeatureFlagsService } from './feature-flags.service';
import { RequireFeature } from './require-feature.decorator';

@Controller('customer/wallet')
@RequireFeature('wallet')
class WalletController {
  @Get()
  read(): void {}

  @Get('points')
  @RequireFeature('loyalty')
  points(): void {}
}

@Controller('customer/profile')
class ProfileController {
  @Get()
  read(): void {}
}

async function run(
  controller: new () => object,
  method: string,
  on: readonly FeatureFlag[],
): Promise<{ allowed: boolean } | { code: unknown }> {
  const context = {
    getHandler: () => (controller.prototype as Record<string, unknown>)[method],
    getClass: () => controller,
  } as unknown as ExecutionContext;
  const flags = {
    assertEnabled: (flag: FeatureFlag) =>
      on.includes(flag)
        ? Promise.resolve()
        : Promise.reject(
            Object.assign(new Error(), { code: ErrorCode.FEATURE_DISABLED }),
          ),
  } as unknown as FeatureFlagsService;
  return new FeatureGuard(new Reflector(), flags).canActivate(context).then(
    (allowed) => ({ allowed }),
    (error: unknown) => ({ code: (error as { code: unknown }).code }),
  );
}

describe('FeatureGuard', () => {
  it('refuses a controller’s routes while its flag is off', async () => {
    await expect(run(WalletController, 'read', [])).resolves.toEqual({
      code: ErrorCode.FEATURE_DISABLED,
    });
  });

  it('lets them through once the flag is on', async () => {
    await expect(run(WalletController, 'read', ['wallet'])).resolves.toEqual({
      allowed: true,
    });
  });

  it('uses the route’s own flag over its controller’s', async () => {
    await expect(run(WalletController, 'points', ['wallet'])).resolves.toEqual({
      code: ErrorCode.FEATURE_DISABLED,
    });
    await expect(run(WalletController, 'points', ['loyalty'])).resolves.toEqual(
      { allowed: true },
    );
  });

  it('ignores routes with no flag', async () => {
    await expect(run(ProfileController, 'read', [])).resolves.toEqual({
      allowed: true,
    });
  });
});
