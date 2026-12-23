import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';

/** Feature flags as a test sets them in `on`; unit tests only. */
export class FixedFeatureFlags implements FeatureFlagReader {
  on = new Set<string>();

  isEnabled(flag: string): Promise<boolean> {
    return Promise.resolve(this.on.has(flag));
  }
}
