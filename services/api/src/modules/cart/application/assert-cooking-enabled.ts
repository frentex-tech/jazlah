import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';

/**
 * FEATURE_DISABLED (`details.feature` `kitchens`) for a cook dish while the kitchens flag
 * is off (kitchens contract §1); no cook dish asks nothing.
 */
export async function assertCookingEnabled(
  flags: FeatureFlagReader,
  cookDishId: string | null | undefined,
): Promise<void> {
  if (
    cookDishId !== null &&
    cookDishId !== undefined &&
    !(await flags.isEnabled('kitchens'))
  ) {
    throw new AppError(ErrorCode.FEATURE_DISABLED, {
      details: { feature: 'kitchens' },
    });
  }
}
