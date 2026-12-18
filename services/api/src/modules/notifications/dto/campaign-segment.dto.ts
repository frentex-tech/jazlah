import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsISO8601,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { CAMPAIGN_SEGMENT_KINDS } from '../domain/campaign-segment-kinds.constants';
import { trimText } from '@common/dto/trim-text';

/** Who a campaign goes to. */
export class CampaignSegmentDto {
  @ApiProperty({
    enum: CAMPAIGN_SEGMENT_KINDS,
    example: 'city',
    description:
      '`all`, `city` (with `city`), `has_ordered`, `never_ordered`, or `last_order_before` (with `lastOrderBefore`).',
  })
  @IsIn(CAMPAIGN_SEGMENT_KINDS)
  kind!: (typeof CAMPAIGN_SEGMENT_KINDS)[number];

  @ApiPropertyOptional({
    minLength: 2,
    maxLength: 60,
    example: 'الرياض',
    description:
      'With `city`: the city of a saved address, 2 to 60 characters; trimmed.',
  })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @Length(2, 60)
  city?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-11-01',
    description:
      'With `last_order_before`: customers whose last order was before this Riyadh day.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  lastOrderBefore?: string;
}
