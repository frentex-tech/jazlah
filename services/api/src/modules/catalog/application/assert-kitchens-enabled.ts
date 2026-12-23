import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';

/**
 * FEATURE_DISABLED (`details.feature` `kitchens`) while the kitchens flag is off: the
 * catalog's dish and cooking routes (contract §1), as `@RequireFeature` answers (the
 * catalog cannot import the settings module).
 */
export async function assertKitchensEnabled(
  flags: FeatureFlagReader,
): Promise<void> {
  if (!(await flags.isEnabled('kitchens'))) {
    throw new AppError(ErrorCode.FEATURE_DISABLED, {
      details: { feature: 'kitchens' },
    });
  }
}
