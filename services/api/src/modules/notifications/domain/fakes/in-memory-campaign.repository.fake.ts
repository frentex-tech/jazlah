import type { CampaignScreen } from '../campaign-screen.type';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Campaign } from '../campaign.type';
import type { CampaignContent } from '../campaign-content.type';
import type { CampaignStats } from '../campaign-stats.type';
import type { CampaignRepository } from '../ports/campaign.repository.port';

type Recipient = {
  campaignId: string;
  userId: string;
  status: 'pending' | 'notified' | 'skipped';
  notifiedOn: string | null;
  skipReason: 'daily_cap' | 'no_consent' | 'unreachable' | null;
};

/** In memory; a notified recipient's delivery id is `<campaign>:<user>`. */
export class InMemoryCampaignRepository implements CampaignRepository {
  campaigns = new Map<string, Campaign>();
  recipients: Recipient[] = [];
  private next = 1;

  constructor(private readonly now: () => Date = () => new Date(0)) {}

  create(content: CampaignContent): Promise<Campaign> {
    const campaign: Campaign = {
      ...content,
      id: `campaign-${this.next++}`,
      status: 'draft',
      scheduledAt: null,
      sentAt: null,
      createdAt: this.now(),
    };
    this.campaigns.set(campaign.id, campaign);
    return Promise.resolve(campaign);
  }

  find(id: string): Promise<Campaign | null> {
    return Promise.resolve(this.campaigns.get(id) ?? null);
  }

  lockForWrite(id: string): Promise<Campaign | null> {
    return this.find(id);
  }

  save(campaign: Campaign): Promise<Campaign> {
    this.campaigns.set(campaign.id, campaign);
    return Promise.resolve(campaign);
  }

  delete(id: string): Promise<void> {
    this.campaigns.delete(id);
    return Promise.resolve();
  }

  list(page: PageRequest): Promise<Page<Campaign>> {
    return Promise.resolve(keysetPage([...this.campaigns.values()], page));
  }

  statsOf(ids: readonly string[]): Promise<ReadonlyMap<string, CampaignStats>> {
    return Promise.resolve(
      new Map(
        ids.map((id) => {
          const mine = this.recipients.filter((row) => row.campaignId === id);
          return [
            id,
            {
              targeted: mine.length,
              sent: mine.filter((row) => row.status === 'notified').length,
              failed: 0,
              readCount: 0,
              skipped: {
                dailyCap: mine.filter((row) => row.skipReason === 'daily_cap')
                  .length,
                noConsent: mine.filter((row) => row.skipReason === 'no_consent')
                  .length,
                unreachable: mine.filter(
                  (row) => row.skipReason === 'unreachable',
                ).length,
              },
            },
          ];
        }),
      ),
    );
  }

  due(now: Date): Promise<readonly string[]> {
    return Promise.resolve(
      [...this.campaigns.values()]
        .filter(
          (campaign) =>
            campaign.status === 'sending' ||
            (campaign.status === 'scheduled' &&
              campaign.scheduledAt !== null &&
              campaign.scheduledAt <= now),
        )
        .map((campaign) => campaign.id),
    );
  }

  addRecipients(id: string, userIds: readonly string[]): Promise<void> {
    for (const userId of userIds) {
      if (
        !this.recipients.some(
          (row) => row.campaignId === id && row.userId === userId,
        )
      )
        this.recipients.push({
          campaignId: id,
          userId,
          status: 'pending',
          notifiedOn: null,
          skipReason: null,
        });
    }
    return Promise.resolve();
  }

  async deliverBatch(
    campaign: Campaign,
    riyadhDay: string,
    size: number,
    screen: (userIds: readonly string[]) => Promise<CampaignScreen>,
  ): Promise<Readonly<{ deliveryIds: readonly string[]; more: boolean }>> {
    const batch = this.recipients
      .filter(
        (row) => row.campaignId === campaign.id && row.status === 'pending',
      )
      .slice(0, size);
    const screened = await screen(batch.map((row) => row.userId));
    const reachable = new Set(screened.reachable);
    const allowed = new Set(screened.consenting);
    const deliveryIds: string[] = [];
    for (const row of batch) {
      if (!reachable.has(row.userId)) {
        row.status = 'skipped';
        row.skipReason = 'unreachable';
      } else if (!allowed.has(row.userId)) {
        row.status = 'skipped';
        row.skipReason = 'no_consent';
      } else if (
        this.recipients.some(
          (other) =>
            other.userId === row.userId && other.notifiedOn === riyadhDay,
        )
      ) {
        row.status = 'skipped';
        row.skipReason = 'daily_cap';
      } else {
        row.status = 'notified';
        row.notifiedOn = riyadhDay;
        deliveryIds.push(`${campaign.id}:${row.userId}`);
      }
    }
    return { deliveryIds, more: batch.length === size };
  }
}
