import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import type { FeedListingStatus } from '../../domain/feed-listing-status.type';

const LISTED = ['active', 'paused', 'expired', 'removed'] as const;

/** The owner's listings (feed.md §4.4): one tab of «إعلاناتي», or every listing but deleted ones. */
export class ListMyFeedListingsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: LISTED,
    example: 'active',
    description:
      'Only this status as of now (an `active` or `paused` listing past `expiresAt` is `expired`); every status but `deleted` without it.',
  })
  @IsOptional()
  @IsIn(LISTED)
  status?: Exclude<FeedListingStatus, 'deleted'>;
}
