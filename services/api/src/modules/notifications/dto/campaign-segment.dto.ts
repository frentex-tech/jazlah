import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsString,
  Length,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { CAMPAIGN_SEGMENT_KINDS } from '../domain/campaign-segment-kinds.constants';
import { CAMPAIGN_TIERS } from '../domain/campaign-tiers.constants';
import { trimText } from '@common/dto/trim-text';

/** Who a campaign goes to: always only customers who accept marketing and have a device, never App Review accounts. */
export class CampaignSegmentDto {
  @ApiProperty({
    enum: CAMPAIGN_SEGMENT_KINDS,
    example: 'city',
    description:
      '`all`, `ordered_within_days` (with `days`), `never_ordered`, `loyalty_tier` (with `tier`) or `city` (with `city`).',
  })
  @IsIn(CAMPAIGN_SEGMENT_KINDS)
  kind!: (typeof CAMPAIGN_SEGMENT_KINDS)[number];

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 365,
    example: 30,
    description:
      'With `ordered_within_days` (required then): customers with an order in the last 1 to 365 days.',
  })
  @ValidateIf((dto: CampaignSegmentDto) => dto.kind === 'ordered_within_days')
  @IsInt()
  @Min(1)
  @Max(365)
  days?: number;

  @ApiPropertyOptional({
    enum: CAMPAIGN_TIERS,
    example: 'gold',
    description: 'With `loyalty_tier` (required then): the tier now.',
  })
  @ValidateIf((dto: CampaignSegmentDto) => dto.kind === 'loyalty_tier')
  @IsIn(CAMPAIGN_TIERS)
  tier?: (typeof CAMPAIGN_TIERS)[number];

  @ApiPropertyOptional({
    minLength: 2,
    maxLength: 60,
    example: 'الرياض',
    description:
      'With `city` (required then): the city of a saved address, 2 to 60 characters; trimmed, compared without case.',
  })
  @ValidateIf((dto: CampaignSegmentDto) => dto.kind === 'city')
  @Transform(trimText)
  @IsString()
  @Length(2, 60)
  city?: string;
}
