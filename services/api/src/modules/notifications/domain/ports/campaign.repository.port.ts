import type { CampaignScreen } from '../campaign-screen.type';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { Campaign } from '../campaign.type';
import type { CampaignContent } from '../campaign-content.type';
import type { CampaignStats } from '../campaign-stats.type';
export const CAMPAIGNS = Symbol('CAMPAIGNS');
export interface CampaignRepository {
  create(content: CampaignContent): Promise<Campaign>;
  find(id: string): Promise<Campaign | null>;
  /** The campaign under a row lock (`SELECT … FOR UPDATE`), inside the caller's transaction. */
  lockForWrite(id: string): Promise<Campaign | null>;
  /** Writes the content, status and times. */
  save(campaign: Campaign): Promise<Campaign>;
  delete(id: string): Promise<void>;
  list(page: PageRequest): Promise<Page<Campaign>>;
  statsOf(ids: readonly string[]): Promise<ReadonlyMap<string, CampaignStats>>;
  /** Campaigns to work on now: scheduled and due, or sending. */
  due(now: Date): Promise<readonly string[]>;
  /** Stores the audience snapshot (idempotent per customer). */
  addRecipients(id: string, userIds: readonly string[]): Promise<void>;
  /**
   * Takes up to `size` pending recipients: each one gets the campaign's notification and a
   * pending push delivery per device, unless `screen` leaves them out (skipped,
   * unreachable or no_consent) or they already had a campaign on `riyadhDay` (skipped,
   * daily_cap).
   * Returns the new delivery ids and whether any recipient is still pending.
   */
  deliverBatch(
    campaign: Campaign,
    riyadhDay: string,
    size: number,
    screen: (userIds: readonly string[]) => Promise<CampaignScreen>,
  ): Promise<Readonly<{ deliveryIds: readonly string[]; more: boolean }>>;
}
