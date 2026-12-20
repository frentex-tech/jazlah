/**
 * Whether a feature flag is on, for a module the settings module cannot be imported into
 * without a load cycle (settings loads orders, which loads catalog and vendors). Bound
 * by the settings module to `FeatureFlagsService`; `flag` is one of its FEATURE_FLAGS.
 */
export interface FeatureFlagReader {
  isEnabled(flag: string): Promise<boolean>;
}
