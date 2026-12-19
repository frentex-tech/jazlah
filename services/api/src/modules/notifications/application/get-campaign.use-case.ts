import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CampaignView } from '../domain/campaign-view.type';
import {
  CAMPAIGNS,
  type CampaignRepository,
} from '../domain/ports/campaign.repository.port';

/** One campaign with its reach so far; NOT_FOUND. */
@Injectable()
export class GetCampaignUseCase {
  constructor(
    @Inject(CAMPAIGNS) private readonly campaigns: CampaignRepository,
  ) {}

  async execute(id: string): Promise<CampaignView> {
    const campaign = await this.campaigns.find(id);
    if (campaign === null) throw new AppError(ErrorCode.NOT_FOUND);
    const stats = (await this.campaigns.statsOf([id])).get(id);
    if (stats === undefined) throw new AppError(ErrorCode.INTERNAL_ERROR);
    return { campaign, stats };
  }
}
