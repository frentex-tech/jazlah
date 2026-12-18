import { ApiProperty } from '@nestjs/swagger';
import { CAMPAIGN_SEGMENT_KINDS } from '../domain/campaign-segment-kinds.constants';

/** Who a campaign goes to. */
export class CampaignSegmentResponseDto {
  @ApiProperty({
    enum: CAMPAIGN_SEGMENT_KINDS,
    example: 'city',
    description: 'The kind of segment.',
  })
  kind!: (typeof CAMPAIGN_SEGMENT_KINDS)[number];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'الرياض',
    description: 'The city, with `city`; null otherwise.',
  })
  city!: string | null;

  @ApiProperty({
    format: 'date',
    type: String,
    nullable: true,
    example: '2026-11-01',
    description: 'The day, with `last_order_before`; null otherwise.',
  })
  lastOrderBefore!: string | null;
}
