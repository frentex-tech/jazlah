import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  ValidateNested,
} from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { POPUP_AUDIENCES } from '../popup-audiences.constants';
import { POPUP_FREQUENCIES } from '../popup-frequencies.constants';
import { CmsLinkDto } from './cms-link.dto';

/** A new pop-up. */
export class CreatePopupDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 80,
    example: 'عرض العيد',
    description: 'Arabic title, 1 to 80 characters after trimming.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 80)
  titleAr!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 80,
    example: 'Eid offer',
    description: 'English title, 1 to 80 characters after trimming.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 80)
  titleEn!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 500,
    example: 'خصم ١٠٪ على الذبائح حتى نهاية الأسبوع',
    description: 'Arabic text, 1 to 500 characters after trimming.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 500)
  bodyAr!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 500,
    example: '10% off whole animals until the weekend',
    description: 'English text, 1 to 500 characters after trimming.',
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 500)
  bodyEn!: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '0b9e6a1d-0000-4000-8000-000000000003',
    description:
      'An image: a confirmed `cms.image` upload. Null or left out: text only.',
  })
  @IsOptional()
  @IsUUID()
  imageId?: string | null;

  @ApiPropertyOptional({
    type: CmsLinkDto,
    nullable: true,
    description: 'What its button opens; left out or null: it only closes.',
  })
  @Type(() => CmsLinkDto)
  @IsOptional()
  @ValidateNested()
  link?: CmsLinkDto | null;

  @ApiPropertyOptional({
    enum: POPUP_FREQUENCIES,
    default: 'once',
    example: 'once',
    description:
      'once: one time per customer; daily: once a Riyadh day; every_open: each time the app opens.',
  })
  @IsOptional()
  @IsIn(POPUP_FREQUENCIES)
  frequency?: (typeof POPUP_FREQUENCIES)[number];

  @ApiPropertyOptional({
    enum: POPUP_AUDIENCES,
    default: 'all',
    example: 'all',
    description:
      'all, or new: customers who have not placed an order yet (and guests).',
  })
  @IsOptional()
  @IsIn(POPUP_AUDIENCES)
  audience?: (typeof POPUP_AUDIENCES)[number];

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-20T06:00:00.000Z',
    description: 'When it starts showing (UTC). Null or left out: now.',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  startsAt?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-27T21:00:00.000Z',
    description:
      'When it stops showing (UTC), after `startsAt`. Null or left out: until switched off.',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  endsAt?: string | null;

  @ApiPropertyOptional({
    default: true,
    example: true,
    description: 'Switched on; off hides it whatever the dates.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
