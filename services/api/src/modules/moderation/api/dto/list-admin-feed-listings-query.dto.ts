import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { trimText } from '@common/dto/trim-text';
import { ADMIN_FEED_LISTING_STATUSES } from '../admin-feed-listing-statuses.constants';
import { toQueryBoolean } from '../to-query-boolean';
import { toQueryList } from '../to-query-list';

/** The admin listings («إشراف الإعلانات»), filtered (contract §5.3). */
export class ListAdminFeedListingsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    type: String,
    example: 'active,paused,expired',
    description: `Comma-separated statuses (any of: ${ADMIN_FEED_LISTING_STATUSES.join(', ')}). \`deleted\` listings are never listed.`,
  })
  @IsOptional()
  @Transform(toQueryList)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(ADMIN_FEED_LISTING_STATUSES.length)
  @IsIn(ADMIN_FEED_LISTING_STATUSES, { each: true })
  status?: (typeof ADMIN_FEED_LISTING_STATUSES)[number][];

  @ApiPropertyOptional({
    enum: ['removed_or_banned'],
    enumName: 'AdminFeedListingGroup',
    example: 'removed_or_banned',
    description: 'Removed listings or a banned seller’s (the third tab).',
  })
  @IsOptional()
  @IsIn(['removed_or_banned'])
  group?: 'removed_or_banned';

  @ApiPropertyOptional({
    format: 'uuid',
    example: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
    description: 'Only this feed type.',
  })
  @IsOptional()
  @IsUUID()
  typeId?: string;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: 'الخرج',
    description: 'Only this city, exact free text; trimmed.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 100,
    example: 'برسيم',
    description: 'Part of the title or the seller’s name; trimmed.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-01',
    description: 'Posted on this Riyadh day or later, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsCalendarDate()
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-31',
    description: 'Posted on this Riyadh day or earlier, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsCalendarDate()
  to?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Only listings with an open or in-review report.',
  })
  @IsOptional()
  @Transform(toQueryBoolean)
  @IsBoolean()
  reported?: boolean;

  @ApiPropertyOptional({
    example: false,
    description:
      'Only listings whose seller is banned (`true`) or not (`false`).',
  })
  @IsOptional()
  @Transform(toQueryBoolean)
  @IsBoolean()
  sellerBanned?: boolean;
}
