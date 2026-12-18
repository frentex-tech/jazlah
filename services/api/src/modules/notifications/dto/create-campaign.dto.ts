import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsISO8601,
  IsOptional,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';
import { CampaignSegmentDto } from './campaign-segment.dto';
import { trimText } from '@common/dto/trim-text';

/** A marketing push campaign, sent now or at a time. */
export class CreateCampaignDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 60,
    example: 'عرض نهاية الأسبوع',
    description: 'The title in Arabic, 1 to 60 characters.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 60)
  titleAr!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 60,
    example: 'Weekend offer',
    description: 'The title in English, 1 to 60 characters.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 60)
  titleEn!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 200,
    example: 'خصم ١٥٪ على الذبائح لين الأحد',
    description: 'The text in Arabic, 1 to 200 characters.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 200)
  bodyAr!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 200,
    example: '15% off whole animals until Sunday',
    description: 'The text in English, 1 to 200 characters.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 200)
  bodyEn!: string;

  @ApiProperty({ type: CampaignSegmentDto, description: 'Who gets it.' })
  @Type(() => CampaignSegmentDto)
  @IsDefined()
  @ValidateNested()
  segment!: CampaignSegmentDto;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    example: '2026-12-19T15:00:00.000Z',
    description: 'When to send it (UTC), in the future; left out: now.',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  scheduledAt?: string;
}
