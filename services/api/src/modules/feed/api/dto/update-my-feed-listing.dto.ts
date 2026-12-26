import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { trimText } from '@common/dto/trim-text';
import { FEED_UNITS } from '../../domain/feed-units.constants';
import type { FeedUnit } from '../../domain/feed-unit.type';
import { FeedLocationDto } from './feed-location.dto';

const SENT = (_dto: object, value: unknown): boolean => value !== undefined;

/**
 * Changes to a listing (feed.md §4.4): any subset of the POST fields; a field left out
 * keeps its value. Fields the POST requires refuse null; the optional ones take null to
 * clear. `imageMediaIds` replaces the gallery.
 */
export class UpdateMyFeedListingDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
    description: 'A visible feed type; keeping a now hidden type is allowed.',
  })
  @ValidateIf(SENT)
  @IsUUID()
  typeId?: string;

  @ApiPropertyOptional({
    minLength: 3,
    maxLength: 80,
    example: 'برسيم حجازي درجة أولى',
    description: '3 to 80 characters.',
  })
  @ValidateIf(SENT)
  @Transform(trimText)
  @IsString()
  @CharLength(3, 80)
  title?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 1000,
    example: 'برسيم نظيف محصود هذا الأسبوع.',
    description: 'Up to 1000 characters; null clears it.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(1, 1000)
  description?: string | null;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 1_000_000,
    example: 120,
    description: 'How many units are for sale.',
  })
  @ValidateIf(SENT)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  quantity?: number;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    minimum: 1,
    example: 10,
    description: 'The smallest order, 1 to `quantity`; null clears it.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  minOrderQuantity?: number | null;

  @ApiPropertyOptional({
    enum: FEED_UNITS,
    example: 'bale',
    description:
      'The unit (D-2); moving to ton or kg drops the weight unless it is sent.',
  })
  @ValidateIf(SENT)
  @IsIn(FEED_UNITS)
  unit?: FeedUnit;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: 2000,
    example: 20,
    description: 'The weight of one bale or bag in kg (D-2); null clears it.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2000)
  unitWeightKg?: number | null;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100_000_000,
    example: 3800,
    description: 'The price of one unit in halalas.',
  })
  @ValidateIf(SENT)
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  priceHalalasPerUnit?: number;

  @ApiPropertyOptional({
    minLength: 2,
    maxLength: 50,
    example: 'الخرج',
    description: 'The city, 2 to 50 characters.',
  })
  @ValidateIf(SENT)
  @Transform(trimText)
  @IsString()
  @CharLength(2, 50)
  city?: string;

  @ApiPropertyOptional({
    type: FeedLocationDto,
    description: 'Where the feed is, inside Saudi Arabia.',
  })
  @ValidateIf(SENT)
  @ValidateNested()
  @Type(() => FeedLocationDto)
  location?: FeedLocationDto;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: 5,
    example: ['9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51'],
    description:
      'The new gallery, 1 to 5 ready `feed.listing-image` uploads of the caller, in order.',
  })
  @ValidateIf(SENT)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  imageMediaIds?: string[];

  @ApiPropertyOptional({
    example: true,
    description:
      'Whether the seller delivers; turning it off drops the notes unless they are sent.',
  })
  @ValidateIf(SENT)
  @IsBoolean()
  deliveryAvailable?: boolean;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 200,
    example: 'داخل الخرج والرياض',
    description: 'Up to 200 characters, only with delivery; null clears them.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(1, 200)
  deliveryNotes?: string | null;
}
