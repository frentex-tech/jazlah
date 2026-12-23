import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';

/** FeatureFlagReader for unit tests: the flags in `on` are on, every other is off. */
export class FixedFeatureFlags implements FeatureFlagReader {
  readonly on = new Set<string>();

  isEnabled(flag: string): Promise<boolean> {
    return Promise.resolve(this.on.has(flag));
  }
}
