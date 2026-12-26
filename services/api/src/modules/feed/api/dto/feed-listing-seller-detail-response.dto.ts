import { ApiProperty } from '@nestjs/swagger';
import { FeedListingSellerResponseDto } from './feed-listing-seller-response.dto';

/** The seller for a signed-in viewer (feed.md §3.3): with the phone behind «اتصال». */
export class FeedListingSellerDetailResponseDto extends FeedListingSellerResponseDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966501234567',
    description:
      "The seller's account phone (E.164); null when the account was deleted.",
  })
  phone!: string | null;
}
