import { ApiProperty } from '@nestjs/swagger';
import { CAMPAIGN_STATUSES } from '../domain/campaign-statuses.constants';
import { CampaignSegmentResponseDto } from './campaign-segment-response.dto';

/** A marketing push campaign. */
export class CampaignResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '8c9d0e1f-0000-4000-8000-000000000001',
    description: 'The campaign (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'عرض نهاية الأسبوع',
    description: 'The title in Arabic.',
  })
  titleAr!: string;

  @ApiProperty({
    example: 'Weekend offer',
    description: 'The title in English.',
  })
  titleEn!: string;

  @ApiProperty({
    example: 'خصم ١٥٪ على الذبائح لين الأحد',
    description: 'The text in Arabic.',
  })
  bodyAr!: string;

  @ApiProperty({
    example: '15% off whole animals until Sunday',
    description: 'The text in English.',
  })
  bodyEn!: string;

  @ApiProperty({
    type: CampaignSegmentResponseDto,
    description: 'Who it goes to.',
  })
  segment!: CampaignSegmentResponseDto;

  @ApiProperty({
    enum: CAMPAIGN_STATUSES,
    example: 'scheduled',
    description: 'Where it stands.',
  })
  status!: (typeof CAMPAIGN_STATUSES)[number];

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-19T15:00:00.000Z',
    description: 'When it is (or was) sent (UTC).',
  })
  scheduledAt!: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-19T15:02:00.000Z',
    description: 'When sending finished (UTC); null until then.',
  })
  sentAt!: Date | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 1240,
    description: 'Customers it was sent to; null until sent.',
  })
  recipients!: number | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: Date;
}
