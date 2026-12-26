import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { trimText } from '@common/dto/trim-text';
import { FEED_UNITS } from '../../domain/feed-units.constants';
import type { FeedUnit } from '../../domain/feed-unit.type';
import { FeedLocationDto } from './feed-location.dto';

/** A new listing (feed.md §4.4). The rules across fields (D-2 weight, minimum order, delivery notes) are checked after the DTO. */
export class CreateMyFeedListingDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
    description: 'A visible feed type (GET /v1/public/feed/types).',
  })
  @IsUUID()
  typeId!: string;

  @ApiProperty({
    minLength: 3,
    maxLength: 80,
    example: 'برسيم حجازي درجة أولى',
    description: 'The title, 3 to 80 characters.',
  })
  @Transform(trimText)
  @IsString()
  @CharLength(3, 80)
  title!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 1000,
    example: 'برسيم نظيف محصود هذا الأسبوع.',
    description: 'Up to 1000 characters.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(1, 1000)
  description?: string | null;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 1_000_000,
    example: 120,
    description: 'How many units are for sale.',
  })
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  quantity!: number;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    minimum: 1,
    example: 10,
    description: 'The smallest order, 1 to `quantity`.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  minOrderQuantity?: number | null;

  @ApiProperty({
    enum: FEED_UNITS,
    example: 'bale',
    description: 'The unit (D-2).',
  })
  @IsIn(FEED_UNITS)
  unit!: FeedUnit;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: 2000,
    example: 20,
    description:
      'The weight of one bale or bag in kg (D-2), 1 to 2000; null (or left out) for ton and kg.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2000)
  unitWeightKg?: number | null;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100_000_000,
    example: 3800,
    description:
      'The price of one unit in halalas, as the seller sets it (no VAT math).',
  })
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  priceHalalasPerUnit!: number;

  @ApiProperty({
    minLength: 2,
    maxLength: 50,
    example: 'الخرج',
    description: 'The city, free text (D-3), 2 to 50 characters.',
  })
  @Transform(trimText)
  @IsString()
  @CharLength(2, 50)
  city!: string;

  @ApiProperty({
    type: FeedLocationDto,
    description:
      'Where the feed is, inside Saudi Arabia. Only the owner sees it exactly (D-5).',
  })
  @IsDefined()
  @ValidateNested()
  @Type(() => FeedLocationDto)
  location!: FeedLocationDto;

  @ApiProperty({
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: 5,
    example: ['9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51'],
    description:
      '1 to 5 different ready `feed.listing-image` uploads of the caller, in display order; the first is the cover.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  imageMediaIds!: string[];

  @ApiProperty({ example: true, description: 'Whether the seller delivers.' })
  @IsBoolean()
  deliveryAvailable!: boolean;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 200,
    example: 'داخل الخرج والرياض',
    description: 'Up to 200 characters, only with `deliveryAvailable`.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(1, 200)
  deliveryNotes?: string | null;
}
