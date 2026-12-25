import { ApiProperty } from '@nestjs/swagger';
import { AdminFeedListingSellerResponseDto } from './admin-feed-listing-seller-response.dto';

/** A listing's seller on the admin detail: the list's, with the phone (contract §5.3). */
export class AdminFeedListingSellerDetailResponseDto extends AdminFeedListingSellerResponseDto {
  @ApiProperty({
    example: '+966501234567',
    description: 'The seller’s mobile number, E.164.',
  })
  phone!: string;
}
