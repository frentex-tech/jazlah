import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsUUID } from 'class-validator';
import { CAMPAIGN_LINK_KINDS } from '../domain/campaign-link-kinds.constants';

/** What a campaign opens in the app. */
export class CampaignLinkDto {
  @ApiProperty({
    enum: CAMPAIGN_LINK_KINDS,
    example: 'product',
    description: 'A product page or a category.',
  })
  @IsIn(CAMPAIGN_LINK_KINDS)
  kind!: (typeof CAMPAIGN_LINK_KINDS)[number];

  @ApiProperty({
    format: 'uuid',
    example: '3f2a1b4c-0000-4000-8000-000000000001',
    description: 'The product or category (UUID).',
  })
  @IsUUID()
  id!: string;
}
