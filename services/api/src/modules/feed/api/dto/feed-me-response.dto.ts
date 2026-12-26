import { ApiProperty } from '@nestjs/swagger';
import { FeedListingCountsResponseDto } from './feed-listing-counts-response.dto';
import { FeedSellerApplicationResponseDto } from './feed-seller-application-response.dto';

/** The caller's feed seller state (feed.md §4.3). */
export class FeedMeResponseDto {
  @ApiProperty({
    enum: ['none', 'pending', 'rejected', 'approved', 'banned'],
    example: 'approved',
    description:
      '`none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools; `banned`: «طلب التسجيل كبائع · محظور», no post or respond buttons (wins over the others).',
  })
  sellerStatus!: 'none' | 'pending' | 'rejected' | 'approved' | 'banned';

  @ApiProperty({
    example: false,
    description:
      'Moderation banned the caller from the feed: they can browse and read chats, but posting, responding and sending answer 403 FEED_BANNED.',
  })
  feedBanned!: boolean;

  @ApiProperty({
    example: true,
    description:
      'An approved seller, banned or not. With `feedBanned` the app keeps «إعلاناتي» and «طلباتي» readable (list, detail, the removal reason, pause, delete, close) without the post and respond buttons; `sellerStatus` alone says `banned` for a seller and a non-seller alike.',
  })
  isSeller!: boolean;

  @ApiProperty({
    type: FeedSellerApplicationResponseDto,
    nullable: true,
    description: 'The latest application; null when none.',
  })
  application!: FeedSellerApplicationResponseDto | null;

  @ApiProperty({
    type: FeedListingCountsResponseDto,
    description:
      'The «إعلاناتي» tab counts; all zeros for a user who isn’t a seller.',
  })
  listingCounts!: FeedListingCountsResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description: 'How many listings may be active or paused at once.',
  })
  maxActiveListings!: number;
}
