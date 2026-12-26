import { ApiProperty } from '@nestjs/swagger';
import { AdminFeedListingSellerResponseDto } from './admin-feed-listing-seller-response.dto';

/** A listing's seller on the admin detail: the list's, with the phone (contract §5.3). */
export class AdminFeedListingSellerDetailResponseDto extends AdminFeedListingSellerResponseDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966501234567',
    description:
      'The seller’s mobile number, E.164. Null when the account has none (deleted).',
  })
  phone!: string | null;
}
