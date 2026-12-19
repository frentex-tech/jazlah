import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { CampaignSegment } from '../domain/campaign-segment.type';
import {
  CAMPAIGN_AUDIENCE,
  type CampaignAudience,
} from '../domain/ports/campaign-audience.port';
import { resolveCampaignAudience } from '../domain/resolve-campaign-audience';

/** How many customers a segment reaches now (before the one-a-day cap, applied when sending). */
@Injectable()
export class PreviewCampaignAudienceUseCase {
  constructor(
    @Inject(CAMPAIGN_AUDIENCE) private readonly audience: CampaignAudience,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(segment: CampaignSegment): Promise<number> {
    return (
      await resolveCampaignAudience(this.audience, segment, this.clock.now())
    ).length;
  }
}
