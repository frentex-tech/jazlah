import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsISO8601,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { CmsLinkDto } from './cms-link.dto';

/** A new home banner. */
export class CreateBannerDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b9e6a1d-0000-4000-8000-000000000001',
    description:
      'The Arabic image: a confirmed `cms.image` upload (`POST /v1/admin/media/uploads`, upload, confirm).',
  })
  @IsUUID()
  imageArId!: string;

  @ApiProperty({
    format: 'uuid',
    example: '0b9e6a1d-0000-4000-8000-000000000002',
    description: 'The English image: a confirmed `cms.image` upload.',
  })
  @IsUUID()
  imageEnId!: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '0b9e6a1d-0000-4000-8000-000000000003',
    description:
      'The Arabic image for phones, 1080×810 (4:3): a confirmed `cms.image` upload. Null or left out: phones show `imageArId`.',
  })
  @IsOptional()
  @IsUUID()
  phoneImageArId?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '0b9e6a1d-0000-4000-8000-000000000004',
    description:
      'The English image for phones, 1080×810 (4:3): a confirmed `cms.image` upload. Null or left out: phones show `imageEnId`.',
  })
  @IsOptional()
  @IsUUID()
  phoneImageEnId?: string | null;

  @ApiPropertyOptional({
    type: CmsLinkDto,
    nullable: true,
    description: 'What it opens; left out or null: nothing.',
  })
  @Type(() => CmsLinkDto)
  @IsOptional()
  @ValidateNested()
  link?: CmsLinkDto | null;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-20T06:00:00.000Z',
    description:
      'When it starts showing (UTC; the dashboard enters Riyadh time). Null or left out: now.',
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
    type: 'integer',
    minimum: 0,
    maximum: 1000,
    default: 0,
    example: 1,
    description: 'Position among the banners, lowest first.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  sortOrder?: number;

  @ApiPropertyOptional({
    default: true,
    example: true,
    description: 'Switched on; off hides it whatever the dates.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
