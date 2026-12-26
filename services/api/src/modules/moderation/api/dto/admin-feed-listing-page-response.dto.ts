import { ApiProperty } from '@nestjs/swagger';
import { AdminFeedListingResponseDto } from './admin-feed-listing-response.dto';

/** One page of admin listings. */
export class AdminFeedListingPageResponseDto {
  @ApiProperty({
    type: [AdminFeedListingResponseDto],
    description: 'The listings on this page.',
  })
  items!: AdminFeedListingResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJrIjoiMDAxIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
