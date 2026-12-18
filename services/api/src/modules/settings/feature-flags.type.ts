import type { FeatureFlag } from './feature-flag.type';

/** Every flag with whether it is on. */
export type FeatureFlags = Readonly<Record<FeatureFlag, boolean>>;
