import { ApiProperty } from '@nestjs/swagger';
import { FEED_LISTING_ACTIONS } from '../../domain/feed-listing-actions.constants';
import type { FeedListingAction } from '../../domain/feed-listing-action.type';
import { FeedListingResponseDto } from './feed-listing-response.dto';

/** The owner's listing (feed.md §3.4): the exact location, no distance, and the owner's fields. */
export class MyFeedListingResponseDto extends FeedListingResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 42,
    description:
      'Reads of the public and signed-in detail by others; approximate.',
  })
  viewsCount!: number;

  @ApiProperty({
    type: 'integer',
    example: 6,
    description:
      'Conversations on the listing with at least one message («6 محادثات»).',
  })
  conversationsCount!: number;

  @ApiProperty({
    enum: FEED_LISTING_ACTIONS,
    enumName: 'FeedListingAction',
    isArray: true,
    example: ['edit', 'pause', 'renew', 'delete'],
    description: 'The buttons to show, in this order; no-ops are left out.',
  })
  allowedActions!: FeedListingAction[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'Why an admin removed it (moderation.md §3.5), while `removed`.',
  })
  removedReasonCode!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: "The admin's note, while `removed`.",
  })
  removedNote!: string | null;
}
