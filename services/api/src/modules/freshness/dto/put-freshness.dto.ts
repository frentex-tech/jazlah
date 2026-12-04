import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsISO8601,
  IsString,
  IsUUID,
  Length,
  Matches,
  ValidateIf,
} from 'class-validator';
import { trimText } from '@common/dto/trim-text';
export class PutFreshnessDto {
  @ApiProperty({
    format: 'date-time',
    description:
      'Actual slaughter time with timezone, not in the future. Must match the time saved when preparation started.',
    example: '2026-12-03T08:00:00.000Z',
  })
  @IsString()
  @IsISO8601({ strict: true })
  @Matches(/(?:Z|[+-]\d{2}:\d{2})$/)
  slaughteredAt!: string;
  @ApiProperty({
    type: [String],
    format: 'uuid',
    uniqueItems: true,
    maxItems: 10,
    description:
      '0–10 confirmed private freshness.media files owned by this uploader. Photos or video up to 30 seconds and 30 MiB.',
    example: [],
  })
  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  mediaIds!: string[];
  @ApiPropertyOptional({
    description: 'Veterinarian name; omit to clear.',
    maxLength: 120,
    example: 'Dr Abdullah',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @Transform(trimText)
  @IsString()
  @Length(1, 120)
  vetName?: string;
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Confirmed private freshness.vet-stamp image owned by this uploader; omit to clear.',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsUUID()
  vetStampMediaId?: string;
}
