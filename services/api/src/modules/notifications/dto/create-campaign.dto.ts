import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsOptional,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';
import { CampaignLinkDto } from './campaign-link.dto';
import { CampaignSegmentDto } from './campaign-segment.dto';
import { trimText } from '@common/dto/trim-text';

/** A marketing push campaign draft. */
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
    type: CampaignLinkDto,
    nullable: true,
    description: 'What it opens; left out or null: the inbox only.',
  })
  @Type(() => CampaignLinkDto)
  @IsOptional()
  @ValidateNested()
  link?: CampaignLinkDto | null;
}
