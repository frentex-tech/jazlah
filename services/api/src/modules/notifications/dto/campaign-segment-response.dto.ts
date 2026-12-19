import { ApiProperty } from '@nestjs/swagger';
import { CAMPAIGN_SEGMENT_KINDS } from '../domain/campaign-segment-kinds.constants';
import { CAMPAIGN_TIERS } from '../domain/campaign-tiers.constants';

/** Who a campaign goes to. */
export class CampaignSegmentResponseDto {
  @ApiProperty({
    enum: CAMPAIGN_SEGMENT_KINDS,
    example: 'city',
    description: 'The kind of segment.',
  })
  kind!: (typeof CAMPAIGN_SEGMENT_KINDS)[number];

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: null,
    description: 'The days, with `ordered_within_days`; null otherwise.',
  })
  days!: number | null;

  @ApiProperty({
    enum: CAMPAIGN_TIERS,
    nullable: true,
    example: null,
    description: 'The tier, with `loyalty_tier`; null otherwise.',
  })
  tier!: (typeof CAMPAIGN_TIERS)[number] | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'الرياض',
    description: 'The city, with `city`; null otherwise.',
  })
  city!: string | null;
}
