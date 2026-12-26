import { ApiProperty } from '@nestjs/swagger';
import { FeedListingCountsResponseDto } from './feed-listing-counts-response.dto';
import { FeedSellerApplicationResponseDto } from './feed-seller-application-response.dto';

/** The caller's feed seller state (feed.md §4.3). */
export class FeedMeResponseDto {
  @ApiProperty({
    enum: ['none', 'pending', 'rejected', 'approved'],
    example: 'approved',
    description:
      '`none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools.',
  })
  sellerStatus!: 'none' | 'pending' | 'rejected' | 'approved';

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
