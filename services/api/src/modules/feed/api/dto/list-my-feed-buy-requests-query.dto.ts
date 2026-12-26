import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import type { FeedBuyRequestStatus } from '../../domain/feed-buy-request-status.type';
import { FEED_BUY_REQUEST_STATUSES } from '../../domain/feed-buy-request-statuses.constants';

/** «طلباتي» (feed.md §4.5): one status as of now, or all. */
export class ListMyFeedBuyRequestsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: FEED_BUY_REQUEST_STATUSES,
    enumName: 'FeedBuyRequestStatus',
    description:
      'Only this status, as of now (an open request past `expiresAt` is `expired`). Without it, all.',
    example: 'open',
  })
  @IsOptional()
  @IsIn(FEED_BUY_REQUEST_STATUSES)
  status?: FeedBuyRequestStatus;
}
