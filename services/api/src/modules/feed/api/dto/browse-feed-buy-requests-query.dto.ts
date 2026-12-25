import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { toCompactText } from '@common/dto/to-compact-text';
import { PAGE_SIZE } from '@common/pagination/page-size.constants';
import { FEED_BUY_REQUEST_FIELD_LIMITS } from '../../domain/feed-buy-request-field-limits.constants';
import type { FeedBuyRequestSort } from '../../domain/feed-buy-request-sort.type';
import { FeedNearQueryDto } from './feed-near-query.dto';

const SORTS: readonly FeedBuyRequestSort[] = ['newest', 'nearest'];
const { city } = FEED_BUY_REQUEST_FIELD_LIMITS;

/** The public buy-request board's query (feed.md §4.1); `near` gives `distanceKm`, and `sort=nearest` needs it. */
export class BrowseFeedBuyRequestsQueryDto extends FeedNearQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Only this feed type.',
    example: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
  })
  @IsOptional()
  @IsUUID()
  typeId?: string;

  @ApiPropertyOptional({
    minLength: city.min,
    maxLength: city.max,
    description: 'Only this city, exactly as written.',
    example: 'الرياض',
  })
  @IsOptional()
  @Transform(toCompactText)
  @IsString()
  @Length(city.min, city.max)
  city?: string;

  @ApiPropertyOptional({
    enum: SORTS,
    enumName: 'FeedBuyRequestSort',
    default: 'newest',
    description:
      '`newest` (default) by `createdAt`, or `nearest` to `near` (VALIDATION_FAILED on `near` without it); requests without a location sort last. Ties by id.',
    example: 'newest',
  })
  @IsOptional()
  @IsIn(SORTS)
  sort?: FeedBuyRequestSort;

  @ApiPropertyOptional({
    description:
      'The `nextCursor` of the previous page, with the same filters and sort (another query’s cursor is VALIDATION_FAILED on `cursor`). Opaque.',
    example: 'WyIyMDI2LTEyLTI1VDA5OjAwOjAwLjAwMFoiLCI2YzFlMmY0MCJd',
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  cursor?: string;

  @ApiPropertyOptional({
    description: `How many items to return, 1 to ${PAGE_SIZE.max}.`,
    minimum: 1,
    maximum: PAGE_SIZE.max,
    default: PAGE_SIZE.default,
    example: PAGE_SIZE.default,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGE_SIZE.max)
  limit?: number;
}
