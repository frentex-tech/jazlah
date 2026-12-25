import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { PAGE_SIZE } from '@common/pagination/page-size.constants';
import { trimText } from '@common/dto/trim-text';
import { FEED_LISTING_SORTS } from '../../domain/feed-listing-sorts.constants';
import type { FeedListingSort } from '../../domain/feed-listing-sort.type';
import { FeedNearQueryDto } from './feed-near-query.dto';

/** The public listings' query (feed.md §4.1). */
export class BrowseFeedListingsQueryDto extends FeedNearQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
    description: 'Only this type.',
  })
  @IsOptional()
  @IsUUID()
  typeId?: string;

  @ApiPropertyOptional({
    example: 'الخرج',
    description: 'Only this city, exactly.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(2, 50)
  city?: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    example: 1000,
    description: 'The lowest unit price in halalas, inclusive.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  priceMin?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    example: 5000,
    description:
      'The highest unit price in halalas, inclusive; not below `priceMin`.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  priceMax?: number;

  @ApiPropertyOptional({
    enum: ['true'],
    example: 'true',
    description: '`true`: only listings with delivery.',
  })
  @IsOptional()
  @Matches(/^true$/)
  deliveryAvailable?: string;

  @ApiPropertyOptional({
    minLength: 2,
    maxLength: 50,
    example: 'برسيم',
    description:
      'Words in the title, description, seller name or type name (AR or EN), any case.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @CharLength(2, 50)
  q?: string;

  @ApiPropertyOptional({
    enum: FEED_LISTING_SORTS,
    default: 'newest',
    example: 'nearest',
    description:
      '`newest` (default), `nearest` (needs `near`), `price_asc` or `price_desc`; ties by id.',
  })
  @IsOptional()
  @IsIn(FEED_LISTING_SORTS)
  sort?: FeedListingSort;

  @ApiPropertyOptional({
    example: 'WyIyMDI2LTEyLTI1VDA5OjAwOjAwLjAwMFoiLCI2YzFlMmY0MCJd',
    description:
      'The `nextCursor` of the previous page, with the same filters and sort; VALIDATION_FAILED on `cursor` otherwise.',
  })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: PAGE_SIZE.max,
    default: PAGE_SIZE.default,
    example: PAGE_SIZE.default,
    description: `How many items to return, 1 to ${PAGE_SIZE.max}.`,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGE_SIZE.max)
  limit?: number;
}
