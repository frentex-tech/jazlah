import { RequireFeatureFlag } from '@common/features/require-feature-flag.decorator';
import type { FeatureFlag } from './feature-flag.type';

/**
 * Puts a route (or every route of a controller) behind a feature flag: FEATURE_DISABLED
 * (404, `details.feature`) while it is off, before the body is validated. The typed
 * `RequireFeatureFlag` (common). List ErrorCode.FEATURE_DISABLED in the route's
 * @ApiErrorResponses.
 */
export function RequireFeature(
  flag: FeatureFlag,
): MethodDecorator & ClassDecorator {
  return RequireFeatureFlag(flag);
}
