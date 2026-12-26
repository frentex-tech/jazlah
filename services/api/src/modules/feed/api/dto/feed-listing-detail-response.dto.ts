import { ApiProperty, OmitType } from '@nestjs/swagger';
import { FeedListingResponseDto } from './feed-listing-response.dto';
import { FeedListingSellerDetailResponseDto } from './feed-listing-seller-detail-response.dto';

/** A listing for a signed-in viewer (feed.md §3.3). */
export class FeedListingDetailResponseDto extends OmitType(
  FeedListingResponseDto,
  ['seller'] as const,
) {
  @ApiProperty({
    type: FeedListingSellerDetailResponseDto,
    description: 'The seller, with the phone.',
  })
  seller!: FeedListingSellerDetailResponseDto;

  @ApiProperty({ example: false, description: 'The caller is the seller.' })
  isMine!: boolean;

  @ApiProperty({
    example: true,
    description:
      'Show «ابدأ محادثة»: not mine, `active`, and no block either way.',
  })
  canChat!: boolean;

  @ApiProperty({
    example: false,
    description:
      'The caller blocked the seller (chat): show the blocked state with «إلغاء الحظر».',
  })
  blockedByMe!: boolean;

  @ApiProperty({
    example: false,
    description: 'The seller blocked the caller (chat).',
  })
  blockedMe!: boolean;
}
