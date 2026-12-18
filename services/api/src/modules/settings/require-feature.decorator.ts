import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { FeatureGuard } from './feature.guard';
import { FEATURE_METADATA_KEY } from './feature-metadata-key.constants';
import type { FeatureFlag } from './feature-flag.type';

/**
 * Puts a route (or every route of a controller) behind a feature flag: FEATURE_DISABLED
 * (404, `details.feature`) while it is off. The module must import SettingsModule.
 * List ErrorCode.FEATURE_DISABLED in the route's @ApiErrorResponses.
 */
export function RequireFeature(
  flag: FeatureFlag,
): MethodDecorator & ClassDecorator {
  return applyDecorators(
    SetMetadata(FEATURE_METADATA_KEY, flag),
    UseGuards(FeatureGuard),
  );
}
