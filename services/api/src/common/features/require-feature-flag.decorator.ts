import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { FeatureGuard } from './feature.guard';
import { FEATURE_METADATA_KEY } from './feature-metadata-key.constants';

/**
 * Puts a route (or every route of a controller) behind a feature flag, checked before the
 * body: FEATURE_DISABLED (404) while it is off. For a module that cannot import the settings
 * module (catalog, vendors); others use its typed `@RequireFeature`. `flag` is one of
 * FEATURE_FLAGS. List ErrorCode.FEATURE_DISABLED in the route's @ApiErrorResponses.
 */
export function RequireFeatureFlag(
  flag: string,
): MethodDecorator & ClassDecorator {
  return applyDecorators(
    SetMetadata(FEATURE_METADATA_KEY, flag),
    UseGuards(FeatureGuard),
  );
}
