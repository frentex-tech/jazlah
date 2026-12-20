import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { CampaignView } from '../domain/campaign-view.type';
import {
  CAMPAIGNS,
  type CampaignRepository,
} from '../domain/ports/campaign.repository.port';

/** The campaigns, newest first, each with its reach so far. */
@Injectable()
export class ListCampaignsUseCase {
  constructor(
    @Inject(CAMPAIGNS) private readonly campaigns: CampaignRepository,
  ) {}

  async execute(page: PageRequest): Promise<Page<CampaignView>> {
    const result = await this.campaigns.list(page);
    const stats = await this.campaigns.statsOf(
      result.items.map((campaign) => campaign.id),
    );
    return {
      nextCursor: result.nextCursor,
      items: result.items.map((campaign) => ({
        campaign,
        stats: stats.get(campaign.id) ?? {
          targeted: 0,
          sent: 0,
          failed: 0,
          readCount: 0,
          skipped: { dailyCap: 0, noConsent: 0, unreachable: 0 },
        },
      })),
    };
  }
}
