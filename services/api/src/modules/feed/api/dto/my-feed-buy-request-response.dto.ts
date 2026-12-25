import { ApiProperty } from '@nestjs/swagger';
import type { FeedBuyRequestAction } from '../../domain/feed-buy-request-action.type';
import { FEED_BUY_REQUEST_ACTIONS } from '../../domain/feed-buy-request-actions.constants';
import { FeedBuyRequestResponseDto } from './feed-buy-request-response.dto';

/** The owner's buy request (feed.md §3.7): the exact `location` and `distanceKm` null. */
export class MyFeedBuyRequestResponseDto extends FeedBuyRequestResponseDto {
  @ApiProperty({
    enum: FEED_BUY_REQUEST_ACTIONS,
    enumName: 'FeedBuyRequestAction',
    isArray: true,
    description:
      'The buttons to show, in this order: `edit`, `close` while open; none after.',
    example: ['edit', 'close'],
  })
  allowedActions!: FeedBuyRequestAction[];

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Why an admin removed it while `removed` (moderation.md §3.5: `prohibited_item`, `misleading`, `offensive_content`, `fraud`, `duplicate`, `other`); null otherwise.',
    example: null,
  })
  removedReasonCode!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The admin’s note while `removed`; null otherwise.',
    example: null,
  })
  removedNote!: string | null;
}
