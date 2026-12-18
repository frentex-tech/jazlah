import type { FEATURE_FLAGS } from './feature-flags.constants';

/** One feature flag name. */
export type FeatureFlag = (typeof FEATURE_FLAGS)[number];
