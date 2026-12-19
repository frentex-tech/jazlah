import { PartialType } from '@nestjs/swagger';
import { CreateCampaignDto } from './create-campaign.dto';

/** Changes to a draft: only the fields sent; `link: null` removes the link. */
export class UpdateCampaignDto extends PartialType(CreateCampaignDto) {}
