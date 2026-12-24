import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import type { ProductContent } from '../domain/product-content.type';

/**
 * FEATURE_DISABLED (`details.feature` `adha`) for a product of order type `adha` (sent,
 * or kept by an edit) while the adha flag is off (#131, adha contract §1).
 */
export async function assertAdhaEnabled(
  orderType: ProductContent['orderType'],
  flags: FeatureFlagReader,
): Promise<void> {
  if (orderType === 'adha' && !(await flags.isEnabled('adha'))) {
    throw new AppError(ErrorCode.FEATURE_DISABLED, {
      details: { feature: 'adha' },
    });
  }
}
