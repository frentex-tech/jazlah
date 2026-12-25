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
import { ADMIN_FEED_BUY_REQUEST_STATUSES } from '../admin-feed-buy-request-statuses.constants';
import { toQueryBoolean } from '../to-query-boolean';
import { toQueryList } from '../to-query-list';

/** The admin buy requests, filtered (contract §5.3). */
export class ListAdminFeedBuyRequestsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    type: String,
    example: 'open,closed',
    description: `Comma-separated statuses (any of: ${ADMIN_FEED_BUY_REQUEST_STATUSES.join(', ')}).`,
  })
  @IsOptional()
  @Transform(toQueryList)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(ADMIN_FEED_BUY_REQUEST_STATUSES.length)
  @IsIn(ADMIN_FEED_BUY_REQUEST_STATUSES, { each: true })
  status?: (typeof ADMIN_FEED_BUY_REQUEST_STATUSES)[number][];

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
    description: 'Part of the notes or the owner’s name; trimmed.',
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
    description: 'Only requests with an open or in-review report.',
  })
  @IsOptional()
  @Transform(toQueryBoolean)
  @IsBoolean()
  reported?: boolean;

  @ApiPropertyOptional({
    example: false,
    description:
      'Only requests whose owner is banned (`true`) or not (`false`).',
  })
  @IsOptional()
  @Transform(toQueryBoolean)
  @IsBoolean()
  ownerBanned?: boolean;
}
