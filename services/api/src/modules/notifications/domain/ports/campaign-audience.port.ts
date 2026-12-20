import type { CampaignScreen } from '../campaign-screen.type';
import type { CampaignSegment } from '../campaign-segment.type';
export const CAMPAIGN_AUDIENCE = Symbol('CAMPAIGN_AUDIENCE');
/** Sets of customer ids, read through the owning modules' exports; order carries no meaning. */
export interface CampaignAudience {
  /** Customers whose current marketing consent is granted, who are neither disabled, deleted, staff nor an App Review account. */
  reachable(): Promise<readonly string[]>;
  /**
   * Re-checked for each batch at send time, by the snapshot's rule: those of `userIds`
   * still reachable customers (not deleted, disabled, staff or an App Review account), and
   * those whose marketing consent is granted.
   */
  screen(userIds: readonly string[]): Promise<CampaignScreen>;
  /** Those of `userIds` with at least one registered device. */
  withDevices(userIds: readonly string[]): Promise<readonly string[]>;
  /** Those of `userIds` with a saved address in `city`. */
  inCity(userIds: readonly string[], city: string): Promise<readonly string[]>;
  /** Those of `userIds` with a placed order at or after `since`; with `since` null, with any placed order. */
  ordered(
    userIds: readonly string[],
    since: Date | null,
  ): Promise<readonly string[]>;
  /** Those of `userIds` in this loyalty tier now. */
  inTier(
    userIds: readonly string[],
    tier: Extract<CampaignSegment, { kind: 'loyalty_tier' }>['tier'],
  ): Promise<readonly string[]>;
}
